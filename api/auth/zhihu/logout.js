// POST|GET /api/auth/zhihu/logout —— 退出登录，清掉三个 Cookie
const oauth = require('../../../lib/zhihuOAuth');

module.exports = async (req, res) => {
  oauth.appendCookies(res, [
    oauth.clearCookie(oauth.COOKIE_TOKEN, req),
    oauth.clearCookie(oauth.COOKIE_USER, req),
    oauth.clearCookie(oauth.COOKIE_STATE, req)
  ]);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify({ ok: true }));
};
