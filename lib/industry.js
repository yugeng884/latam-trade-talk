// 行业语料库：读取 data/industries.json，供识别规则、提示词、前端下拉框共用
const DATA = require('../data/industries.json');

const LIST = DATA.industries;

// 按中文名、id 或西语名找行业，找不到返回 null
function find(name) {
  if (!name) return null;
  const key = String(name).trim().toLowerCase();
  return LIST.find(x =>
    x.zh.toLowerCase() === key || x.id.toLowerCase() === key ||
    (x.es && x.es.toLowerCase() === key)
  ) || null;
}

// 转成 detect.js 认识的术语结构（codes 留空，cat 标成“行业名 · 分类”）
function termsOf(industry) {
  const ind = typeof industry === 'string' ? find(industry) : industry;
  if (!ind) return [];
  return ind.terms.map(t => ({
    zh: t.zh,
    cat: ind.zh,
    codes: [],
    es: t.es || [],
    pt: t.pt || [],
    note: t.note || ''
  }));
}

// 生成给模型看的术语对照表（只取该行业，按语种排序）
function glossary(industry, lang) {
  const ind = typeof industry === 'string' ? find(industry) : industry;
  if (!ind) return '';
  const first = lang === 'pt' ? 'pt' : 'es';
  const second = first === 'pt' ? 'es' : 'pt';
  return ind.terms
    .map(t => {
      const a = (t[first] || t[second] || [])[0] || '';
      const b = ((t[first] || t[second] || [])[1]) || '';
      const extra = b ? `／${b}` : '';
      return `- ${t.zh} → ${a}${extra}${t.note ? '（' + t.note + '）' : ''}`;
    })
    .join('\n');
}

module.exports = { LIST, find, termsOf, glossary };
