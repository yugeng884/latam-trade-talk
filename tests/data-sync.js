// 校验 data/industries.json 与 public/industries.json 是否一致，避免两处漂移
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const a = JSON.parse(fs.readFileSync(path.join(root, 'data', 'industries.json'), 'utf8'));
const b = JSON.parse(fs.readFileSync(path.join(root, 'public', 'industries.json'), 'utf8'));

if (JSON.stringify(a) !== JSON.stringify(b)) {
  const za = a.industries.map(x => x.zh);
  const zb = b.industries.map(x => x.zh);
  console.error('✗ data/industries.json 与 public/industries.json 不一致');
  console.error('  data 独有：', za.filter(x => !zb.includes(x)).join('、') || '无');
  console.error('  public 独有：', zb.filter(x => !za.includes(x)).join('、') || '无');
  console.error('  修复：cp data/industries.json public/industries.json');
  process.exit(1);
}

// HTML 下拉框也应对得上
const html = fs.readFileSync(path.join(root, 'public', 'index.html'), 'utf8');
const m = html.match(/<select id='ind'>([\s\S]*?)<\/select>/);
const opts = m ? [...m[1].matchAll(/value="([^"]+)"/g)].map(x => x[1]) : [];
const names = a.industries.map(x => x.zh);
const missInHtml = names.filter(x => !opts.includes(x));
const extraInHtml = opts.filter(x => !names.includes(x));

if (missInHtml.length || extraInHtml.length) {
  console.error('✗ public/index.html 的下拉框与语料库不一致');
  if (missInHtml.length) console.error('  HTML 缺少：', missInHtml.join('、'));
  if (extraInHtml.length) console.error('  HTML 多出：', extraInHtml.join('、'));
  process.exit(1);
}

console.log('✓ 行业数据一致：data / public / index.html 三处对齐，共 ' + names.length + ' 个行业');
