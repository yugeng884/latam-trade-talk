// 本地开发服务器：不装 Vercel 也能跑。用法：node server.js，然后打开 http://localhost:3000
// 会读取同目录下的 .env（如果有），静态文件来自 public/，接口来自 api/
const http = require('http');
const fs = require('fs');
const path = require('path');

const envFile = path.join(__dirname, '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const routes = {
  '/api/analyze': require('./api/analyze'),
  '/api/reply': require('./api/reply'),
  '/api/backtranslate': require('./api/backtranslate'),
  '/api/auth/zhihu/start': require('./api/auth/zhihu/start'),
  '/api/auth/zhihu/callback': require('./api/auth/zhihu/callback'),
  '/api/auth/zhihu/me': require('./api/auth/zhihu/me'),
  '/api/auth/zhihu/logout': require('./api/auth/zhihu/logout')
};
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
const PUB = path.join(__dirname, 'public');

http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (routes[url]) return routes[url](req, res);
  const file = path.normalize(path.join(PUB, url === '/' ? 'index.html' : url));
  if (!file.startsWith(PUB) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.statusCode = 404; return res.end('Not found');
  }
  res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
}).listen(process.env.PORT || 3000, () => {
  console.log('http://localhost:' + (process.env.PORT || 3000), process.env.LLM_API_KEY ? '（已配置模型）' : '（未配置 LLM_API_KEY，演示模式）');
});
