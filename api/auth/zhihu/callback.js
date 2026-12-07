// GET /api/auth/zhihu/callback —— 知乎回调：校验 state → 换 token → 写 Cookie → 回首页
const oauth = require('../../../lib/zhihuOAuth');

function back(res, query) {
  res.statusCode = 302;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Location', '/?' + query);
  res.end();
}

module.exports = async (req, res) => {
  const url = new URL(req.url, 'http://placeholder');
  const code = url.searchParams.get('authorization_code') || url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookies = oauth.parseCookies(req);

  if (url.searchParams.get('error')) return back(res, 'login=fail&reason=DENIED');
  if (!code) return back(res, 'login=fail&reason=NO_CODE');
  if (!state || state !== cookies[oauth.COOKIE_STATE]) return back(res, 'login=fail&reason=STATE');

  const missing = oauth.configError();
  if (missing) return back(res, 'login=fail&reason=' + missing);

  let token;
  let ttl = 0;
  try {
    const r = await oauth.exchangeCode(req, code);
    token = r.token;
    ttl = r.expiresIn;
  } catch (err) {
    console.error('[zhihu-oauth] exchange failed:', err.message);
    return back(res, 'login=fail&reason=EXCHANGE');
  }

  const user = await oauth.fetchUser(token);
  const maxAge = ttl > 0 ? ttl : 7 * 24 * 3600;
  const jar = [
    oauth.clearCookie(oauth.COOKIE_STATE, req),
    oauth.cookie(oauth.COOKIE_TOKEN, token, req, maxAge)
  ];
  if (user) jar.push(oauth.cookie(oauth.COOKIE_USER, JSON.stringify(user), req, maxAge));
  oauth.appendCookies(res, jar);
  return back(res, 'login=ok');
};
