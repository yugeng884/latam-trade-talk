// GET /api/auth/zhihu/me —— 当前登录状态（前端用来决定显示"用知乎登录"还是昵称头像）
const oauth = require('../../../lib/zhihuOAuth');

module.exports = async (req, res) => {
  const cookies = oauth.parseCookies(req);
  const token = cookies[oauth.COOKIE_TOKEN];
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (!token) return res.end(JSON.stringify({ loggedIn: false }));

  let user = null;
  try { user = JSON.parse(cookies[oauth.COOKIE_USER] || 'null'); } catch { user = null; }
  // Cookie 里没有资料时，带着 token 再问一次知乎；失败也不影响登录态
  if (!user) {
    user = await oauth.fetchUser(token);
    if (user) oauth.appendCookies(res, [oauth.cookie(oauth.COOKIE_USER, JSON.stringify(user), req, 7 * 24 * 3600)]);
  }
  return res.end(JSON.stringify({ loggedIn: true, user }));
};
