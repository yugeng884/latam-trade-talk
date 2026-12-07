// 知乎 OAuth 登录：配置读取、Cookie 读写、换 token、取用户信息
// 协议参考 hackathon Skill 的 assets/hello-world-oauth/lib/oauth.mjs（同一套线上接口）
const APP_ID = process.env.ZHIHU_APP_ID || '1563';
const APP_KEY = process.env.ZHIHU_APP_KEY || '';

const AUTHORIZE_URL = 'https://openapi.zhihu.com/authorize';
const TOKEN_URL = 'https://openapi.zhihu.com/access_token';
const USER_URL = 'https://openapi.zhihu.com/user';

const COOKIE_STATE = 'zh_state';
const COOKIE_TOKEN = 'zh_access';
const COOKIE_USER = 'zh_user';

function isHttps(req) {
  const proto = (req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  return proto === 'https' || Boolean(req.socket && req.socket.encrypted);
}

// 回调地址必须和开放平台里登记的完全一致；没配环境变量时按当前访问域名推导
function redirectUri(req) {
  if (process.env.ZHIHU_REDIRECT_URI) return process.env.ZHIHU_REDIRECT_URI;
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
  const proto = isHttps(req) ? 'https' : 'http';
  return proto + '://' + host + '/api/auth/zhihu/callback';
}

function configError() {
  if (!APP_KEY) return 'ZHIHU_APP_KEY_NOT_SET';
  return null;
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function cookie(name, value, req, maxAgeSeconds) {
  const bits = [
    name + '=' + encodeURIComponent(value),
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=' + maxAgeSeconds
  ];
  if (isHttps(req)) bits.push('Secure');
  return bits.join('; ');
}

function clearCookie(name, req) {
  return cookie(name, '', req, 0);
}

function appendCookies(res, list) {
  const prev = res.getHeader('Set-Cookie');
  const arr = prev ? (Array.isArray(prev) ? prev : [prev]) : [];
  res.setHeader('Set-Cookie', arr.concat(list));
}

function randomState() {
  return require('crypto').randomBytes(24).toString('base64url');
}

function authorizeUrl(req, state) {
  const url = new URL(AUTHORIZE_URL);
  url.searchParams.set('redirect_uri', redirectUri(req));
  url.searchParams.set('app_id', APP_ID);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('state', state);
  return url.toString();
}

async function fetchJson(url, init) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(url, Object.assign({ signal: ctrl.signal }, init));
    const text = await r.text();
    let data = null;
    try { data = JSON.parse(text); } catch { data = { raw: text.slice(0, 400) }; }
    return { ok: r.ok, status: r.status, data };
  } finally {
    clearTimeout(timer);
  }
}

// 用 code 换 access_token（只需要 app_id + app_key，不需要 access_secret）
async function exchangeCode(req, code) {
  const form = new URLSearchParams({
    app_id: APP_ID,
    app_key: APP_KEY,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri(req),
    code: String(code)
  });
  const { ok, status, data } = await fetchJson(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString()
  });
  const pack = data || {};
  const token = pack.access_token || (pack.data && pack.data.access_token) || (pack.Data && pack.Data.access_token);
  if (!token) {
    const msg = pack.error_description || pack.error || pack.raw || ('HTTP ' + status);
    throw Object.assign(new Error('未获得 access_token：' + msg), { status: ok ? 502 : status });
  }
  const expiresIn = Number(pack.expires_in || (pack.data && pack.data.expires_in) || 0);
  return { token, expiresIn: Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : 0 };
}

// 取当前用户（公开资料）。没有 access_secret 时尽力而为，失败就只保留登录态
async function fetchUser(token) {
  const headers = {
    Authorization: 'Bearer ' + (process.env.ZHIHU_ACCESS_SECRET || APP_KEY),
    'X-OAuth-Token': token,
    'X-Request-Timestamp': String(Math.floor(Date.now() / 1000)),
    'Content-Type': 'application/json'
  };
  try {
    const { ok, data } = await fetchJson(USER_URL, { headers });
    if (!ok) return null;
    const src = (data && (data.data || data.Data || data.user)) || null;
    if (!src || typeof src !== 'object') return null;
    return {
      name: src.name || src.Fullname || src.fullname || null,
      avatar: src.avatar_url || src.AvatarUrl || null,
      headline: src.headline || src.Headline || null,
      url: src.url || src.Url || null
    };
  } catch {
    return null;
  }
}

module.exports = {
  APP_ID,
  AUTHORIZE_URL,
  TOKEN_URL,
  USER_URL,
  COOKIE_STATE,
  COOKIE_TOKEN,
  COOKIE_USER,
  isHttps,
  redirectUri,
  configError,
  parseCookies,
  cookie,
  clearCookie,
  appendCookies,
  randomState,
  authorizeUrl,
  exchangeCode,
  fetchUser
};
