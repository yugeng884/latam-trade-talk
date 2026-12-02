// 规则识别：语种（西语 / 巴西葡语）、地域口语线索、专业术语
// 不依赖大模型，演示模式下也是对用户输入的真实识别
const TERMS = require('../data/terms.json').terms;
const industry = require('./industry');
const REG = require('../data/regions.json');
const { normalizeChat, guessLang } = require('./normalize');

function norm(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[¿?¡!.,;:"'()\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
}
const escRe = s => s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');
const wordRe = w => new RegExp('(^| )' + escRe(norm(w)) + '( |$)');
// 术语匹配容许复数：末词后可有 s / es，避免 neumático 匹配不到 neumáticos
const wordReAny = w => {
  const parts = norm(w).split(' ');
  const last = parts.pop();
  const head = parts.length ? parts.join(' ') + ' ' : '';
  return new RegExp('(^| )' + escRe(head + last) + '(s|es)?( |$)');
};
// 没有重音符号的纯 ASCII 文本用这些常用词兜底判语种
const ES_HINTS = ['necesitamos', 'precio', 'gracias', 'hola', 'cuanto', 'tiene', 'tienen', 'podemos', 'quiero', 'favor', 'saludos', 'adjunto', 'muestra', 'cotizacion', 'buenos', 'dias', 'años', 'tambien', 'estamos'];
const PT_HINTS = ['precisamos', 'preco', 'obrigado', 'obrigada', 'ola', 'quanto', 'temos', 'gostaria', 'anexo', 'amostra', 'cotacao', 'bom', 'saudacoes', 'tambem', 'estamos', 'voce', 'nao'];
function countHits(t, words) {
  return words.filter(w => wordRe(w).test(t));
}

function detectLanguage(t) {
  const pt = countHits(t, REG.lang.pt);
  const es = countHits(t, REG.lang.es);
  // 葡语特有字形：ção / ões / ã / õ（在去重音前判断）
  return { pt, es };
}

function detect(text, industryName) {
  const raw = String(text || '');
  // 先清洗聊天写法（笑声、拉长字母、缩写、表情），再做词表匹配
  const chat = normalizeChat(raw, guessLang(raw));
  const t = ' ' + norm(chat.text) + ' ';

  // 专业术语：先查通用词库，再查所选行业语料库
  const pool = TERMS.concat(industry.termsOf(industryName));

  // 语种
  const { pt, es } = detectLanguage(t);
  let ptScore = pt.length + (/[ãõ]|ção|ções|ões/i.test(raw) ? 2 : 0);
  let esScore = es.length + (/[ñ¿¡]|ción|ciones/i.test(raw) ? 2 : 0);
  // 无重音文本：常用词兜底（权重低，不覆盖重音与地区标记的证据）
  const esHint = countHits(t, ES_HINTS);
  const ptHint = countHits(t, PT_HINTS);
  esScore += esHint.length * 0.5;
  ptScore += ptHint.length * 0.5;
  // 词库兜底：命中的是西语写法还是葡语写法，算语种证据
  let esWordHit = 0, ptWordHit = 0;
  for (const term of pool) {
    if ((term.es || []).some(w => wordReAny(w).test(t))) esWordHit++;
    if ((term.pt || []).some(w => wordReAny(w).test(t))) ptWordHit++;
  }
  esScore += esWordHit * 0.3;
  ptScore += ptWordHit * 0.3;
  let language = 'unknown';
  if (ptScore !== esScore) language = ptScore > esScore ? 'pt' : 'es';
  const langName = { pt: '巴西葡萄牙语', es: '西班牙语', unknown: '无法判断' }[language];
  const langEvidence = (language === 'pt' ? pt : language === 'es' ? es : []).slice(0, 6);

  // 地域（只在西语下判断；葡语统一视为巴西）
  let regions = [];
  if (language === 'es') {
    for (const r of REG.regions) {
      // 例外：de una vez / de una parte 等是普通短语，不是哥伦比亚口语 de una
      const hits = r.markers.filter(m => wordRe(m.w).test(t) && !(m.w === 'de una' && /(^| )de una (vez|parte|manera|forma|sola)( |$)/.test(t)));
      if (hits.length) {
        regions.push({
          id: r.id, name: r.name,
          score: hits.reduce((a, m) => a + m.weight, 0),
          evidence: hits.map(m => ({ word: m.w, note: m.note }))
        });
      }
    }
    // 城市/港口名是弱线索：每个地名 1 分，同一国家最多累计 2 分，口语词（2-3 分）仍然优先
    for (const [pid, list] of Object.entries(REG.places || {})) {
      const found = list.filter(p => wordRe(p).test(t));
      if (!found.length) continue;
      let pr = regions.find(x => x.id === pid);
      if (!pr) {
        const meta = REG.regions.find(x => x.id === pid);
        if (!meta) continue;
        pr = { id: pid, name: meta.name, score: 0, evidence: [] };
        regions.push(pr);
      }
      pr.score += Math.min(found.length, 2);
      found.forEach(p => pr.evidence.push({ word: p, note: '城市/港口名，弱线索' }));
    }
    regions.sort((a, b) => b.score - a.score);
  }
  const top = regions.find(r => r.id !== 'multi');
  let regionGuess;
  if (language === 'pt') regionGuess = { name: '巴西', confidence: '高', reason: '葡萄牙语在南美主要用于巴西' };
  else if (!top) regionGuess = { name: '拉美通用表达', confidence: '低', reason: '没有发现明显的地区口语线索' };
  else regionGuess = {
    name: top.name,
    confidence: top.score >= 5 ? '高' : top.score >= 3 ? '中' : '低',
    reason: '依据：' + top.evidence.map(e => e.word).join('、')
  };

  // 专业术语
  const terms = [];
  for (const term of pool) {
    const found = [];
    for (const c of term.codes) {
      // 缩写区分大小写、按词边界匹配，避免 “ce”“lc” 之类误命中普通单词
      if (new RegExp('(^|[^A-Za-z])' + escRe(c) + '([^A-Za-z]|$)').test(raw)) found.push(c);
    }
    const words = language === 'pt' ? term.pt.concat(term.es) : term.es.concat(term.pt);
    for (const w of words) if (wordReAny(w).test(t) && !found.includes(w)) found.push(w);
    if (found.length) terms.push({ zh: term.zh, cat: term.cat, found: [...new Set(found)], note: term.note });
  }

  return {
    language, langName, langEvidence,
    region: regionGuess,
    regions: regions.slice(0, 4),
    terms,
    chat: chat.notes,
    disclaimer: '地域判断只是概率线索，不能据此评价对方是否专业或礼貌；词表待母语者复核。'
  };
}

module.exports = { detect };
