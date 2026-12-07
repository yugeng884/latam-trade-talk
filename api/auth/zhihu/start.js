// GET /api/auth/zhihu/start —— 跳转知乎授权页
// 没配 app_key 时不跳外部站点，直接回首页并带上失败原因，前端好提示
const oauth = require('../../../lib/zhihuOAuth');

module.exports = async (req, res) => {
  const missing = oauth.configError();
  if (missing) {
    res.statusCode = 302;
    res.setHeader('Location', '/?login=fail&reason=' + missing);
    return res.end();
  }
  const state = oauth.randomState();
  oauth.appendCookies(res, [oauth.cookie(oauth.COOKIE_STATE, state, req, 600)]);
  res.statusCode = 302;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Location', oauth.authorizeUrl(req, state));
  res.end();
};
