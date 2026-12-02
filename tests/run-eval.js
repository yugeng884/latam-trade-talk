// 批量评测：读取 docs/评测集/cases-*.json，逐条调用 /api/analyze，保存结果与汇总
// 用法：node tests/run-eval.js [起始序号] [结束序号]   需要先 node server.js
const fs = require('fs');
const path = require('path');
const http = require('http');

const root = path.join(__dirname, '..');
const dir = path.join(root, 'docs', '评测集');
const files = fs.readdirSync(dir).filter(f => /^cases-.*\.json$/.test(f)).sort();
let cases = [];
for (const f of files) cases = cases.concat(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));

const from = parseInt(process.argv[2] || '0', 10);
const to = parseInt(process.argv[3] || String(cases.length), 10);
const GAP_MS = 3300; // 限流每 IP 每分钟 20 次

function post(body) {
  return new Promise((resolve, reject) => {
    const data = Buffer.from(JSON.stringify(body));
    const req = http.request({ host: '127.0.0.1', port: 3000, path: '/api/analyze', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': data.length }, timeout: 120000 }, res => {
      let s = '';
      res.on('data', d => s += d);
      res.on('end', () => { try { resolve({ status: res.statusCode, json: JSON.parse(s) }); } catch (e) { reject(new Error('非 JSON 响应：' + s.slice(0, 120))); } });
    });
    req.on('timeout', () => req.destroy(new Error('超时')));
    req.on('error', reject);
    req.end(data);
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const outFile = path.join(dir, 'results.json');
const results = fs.existsSync(outFile) && from > 0 ? JSON.parse(fs.readFileSync(outFile, 'utf8')) : [];

(async () => {
  console.log('用例总数', cases.length, '| 本次范围', from, '-', to);
  for (let i = from; i < Math.min(to, cases.length); i++) {
    const c = cases[i];
    const t0 = Date.now();
    let rec = { id: c.id, set: c.set, country: c.country, lang: c.lang, scene: c.scene || '', industry: c.industry, text: c.text, ref_zh: c.zh };
    try {
      const { status, json } = await post({ text: c.text, industry: c.industry });
      rec.status = status;
      rec.ms = Date.now() - t0;
      if (status !== 200) { rec.error = json.error + '：' + (json.detail || '').slice(0, 160); }
      else {
        rec.mock = !!json.mock;
        rec.pred_lang = json.language || (json.detect && json.detect.language);
        rec.pred_region = json.detect && json.detect.region ? json.detect.region.name : '';
        rec.region_conf = json.detect && json.detect.region ? json.detect.region.confidence : '';
        rec.terms = (json.detect && json.detect.terms || []).map(t => t.zh);
        rec.summary = json.summary;
        rec.risks = json.risks;
        rec.segs = (json.segs || []).map(s => ({ es: s.es, zh: s.zh, tag: s.tag, note: s.note }));
        rec.model_zh = rec.segs.map(s => s.zh).join('');
      }
    } catch (e) { rec.error = e.message; rec.ms = Date.now() - t0; }
    results[i] = rec;
    fs.writeFileSync(outFile, JSON.stringify(results, null, 1));
    console.log((i + 1) + '/' + cases.length, c.id, rec.error ? '✗ ' + rec.error.slice(0, 80) : '✓ ' + rec.pred_lang + '/' + rec.pred_region + ' ' + rec.ms + 'ms');
    await sleep(GAP_MS);
  }
  const done = results.filter(Boolean);
  const ok = done.filter(r => !r.error && !r.mock);
  const langOk = ok.filter(r => r.pred_lang === r.lang).length;
  const countryOk = ok.filter(r => (r.pred_region || '').indexOf(r.country) >= 0).length;
  console.log('=== 汇总');
  console.log('成功', ok.length, '/', done.length, '| 失败', done.filter(r => r.error).length, '| 演示模式', done.filter(r => r.mock).length);
  console.log('语种判断正确', langOk, '/', ok.length);
  console.log('国别判断命中', countryOk, '/', ok.length, '（西语国家常判为泛拉美，命中率偏低属预期）');
})();
