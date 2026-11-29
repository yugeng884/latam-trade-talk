// 词库匹配：先用团队整理的语气表做规则命中，结果作为“依据”交给模型参考
const LEX = require('../data/lexicon.json');

// 统一小写、去掉重音和西语标点，方便匹配 está / esta、¿Podría? / podria
function norm(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[¿?¡!.,;:"'()]/g, ' ').replace(/\s+/g, ' ').trim();
}

// 词库里 boludo/a 这类写法会被拆成 boludo + a：单字母片段要还原成“前一个词换掉最后一个字母”，否则会误匹配介词 a
function fixVariants(vs) {
  const out = [];
  for (const v of vs) {
    if (v.length <= 1 && out.length) {
      const prev = out[out.length - 1];
      out.push(prev.slice(0, -1) + v);
    } else {
      out.push(v);
    }
  }
  return out;
}

const COMPILED = LEX.entries.map(e => ({
  e,
  res: fixVariants(e.variants).map(v => new RegExp('(^| )' + norm(v).replace(/[.*+^${}()|[\]\\]/g, '\\$&') + '( |$)'))
}));

function matchLexicon(text) {
  const t = ' ' + norm(text) + ' ';
  const hits = [];
  for (const { e, res } of COMPILED) {
    if (res.some(r => r.test(t))) {
      hits.push({ phrase: e.phrase, region: e.region, zh: e.zh, function: e.function, hint: e.hint });
    }
  }
  return hits;
}

module.exports = { matchLexicon, LABELS: LEX.labels };
