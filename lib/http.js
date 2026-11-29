// 读请求体、返回 JSON、限制长度、简单限流
const MAX_CHARS = 4000;
const hits = new Map(); // 内存限流：无服务器环境下只在单个实例内有效，够挡住手滑连点

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;          // Vercel 已解析
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(obj));
}

function rateLimited(req, perMinute = 20) {
  const ip = (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim();
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < 60000);
  list.push(now);
  hits.set(ip, list);
  return list.length > perMinute;
}

// 统一包装：只收 POST、限流、校验长度、捕获异常
function handler(fn) {
  return async (req, res) => {
    if (req.method !== 'POST') return send(res, 405, { error: '只支持 POST' });
    if (rateLimited(req)) return send(res, 429, { error: '请求太频繁，请一分钟后再试' });
    let body;
    try { body = await readBody(req); } catch { return send(res, 400, { error: '请求体不是合法 JSON' }); }
    for (const [k, v] of Object.entries(body)) {
      if (typeof v === 'string' && v.length > MAX_CHARS) return send(res, 413, { error: k + ' 超过 ' + MAX_CHARS + ' 字' });
    }
    try {
      send(res, 200, await fn(body));
    } catch (e) {
      if (e.status === 400) return send(res, 400, { error: e.message });
      console.error(e);
      send(res, 502, { error: '分析服务暂时不可用', detail: String(e.message || e).slice(0, 200) });
    }
  };
}

module.exports = { handler, bad: msg => Object.assign(new Error(msg), { status: 400 }) };
