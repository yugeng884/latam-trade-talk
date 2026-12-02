// 聊天文本清洗（WhatsApp / 社交软件写法），只用于规则识别，不改动给模型和用户看的原文。
// 思路参考 pysentimiento 的 preprocessing.py（笑声归一、重复字母截断、表情转写、网址与 @ 账号替换），
// 用 JS 重写；缩写表为本项目自行整理。pysentimiento 许可：仅限非商业与科研用途，本文件未复制其代码。
// 参考：Pérez et al. (2021) pysentimiento: A Python Toolkit for Opinion Mining and Social NLP tasks.

// 笑声：西语 jajaja / jejeje / jsjs，葡语 kkkk / rsrs / hahaha
const LAUGH = [
  { lang: 'es', re: /\b(?:j[aeiou]){2,}j?\b|\bjsjs(?:js)*\b/gi, to: ' jaja ' },
  { lang: 'pt', re: /\bk{3,}\b|\b(?:rs){2,}\b|\b(?:h[ae]){2,}h?\b/gi, to: ' kk ' },
];

// 常见聊天缩写 → 完整写法（只收语义明确、不会和正常单词撞车的）
const ABBR = {
  es: { q: 'que', k: 'que', xq: 'porque', pq: 'porque', porq: 'porque', tb: 'también', tmb: 'también', tmbn: 'también',
        xfa: 'por favor', porfa: 'por favor', pls: 'por favor', bn: 'bien', msj: 'mensaje', dnd: 'donde',
        cdo: 'cuando', ntp: 'no te preocupes', tqm: 'te quiero mucho', ok: 'ok', sds: 'saludos', slds: 'saludos' },
  pt: { vc: 'você', vcs: 'vocês', tb: 'também', tbm: 'também', pq: 'porque', hj: 'hoje', obg: 'obrigado', obgd: 'obrigado',
        blz: 'beleza', td: 'tudo', dps: 'depois', mt: 'muito', mto: 'muito', msg: 'mensagem', qdo: 'quando',
        cmg: 'comigo', ngm: 'ninguém', fds: 'fim de semana', abs: 'abraços', att: 'atenciosamente' },
};
// 两种语言都通用的缩写，按语种选不出来时用这一组
const ABBR_BOTH = new Set(['q', 'tb', 'pq', 'pls', 'ok']);

// 带语气暗示的表情（只做提示，不直接决定标签）
const EMOJI_HINT = [
  { re: /[🙏]/u, hint: '请求或感谢' },
  { re: /[😡😠🤬💢]/u, hint: '不满或生气' },
  { re: /[😂🤣😅😆]/u, hint: '玩笑或缓和' },
  { re: /[👍👌✅🤝]/u, hint: '认可' },
  { re: /[😢😞😔🥺]/u, hint: '失望或恳求' },
  { re: /[⏰⌛⏳❗‼]/u, hint: '催促' },
];

function normalizeChat(input, lang) {
  let text = String(input || '');
  const notes = { laughs: 0, emojis: [], hints: [], abbr: [], stretched: [], urls: 0, users: 0 };

  // 网址、@账号：替换成空格，避免干扰词表匹配
  text = text.replace(/https?:\/\/\S+|www\.\S+/gi, () => { notes.urls++; return ' '; });
  text = text.replace(/(^|\s)@[\w.]{1,30}/g, (m, p) => { notes.users++; return p + ' '; });

  // 表情：记录并给出语气提示，然后从文本中去掉
  const emo = text.match(/\p{Extended_Pictographic}/gu) || [];
  notes.emojis = emo;
  for (const e of EMOJI_HINT) if (emo.some(x => e.re.test(x))) notes.hints.push(e.hint);
  text = text.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}]/gu, ' ');

  // 笑声归一（先于重复字母处理，否则 kkkk 会被截成 k）
  for (const l of LAUGH) text = text.replace(l.re, () => { notes.laughs++; return l.to; });

  // 拉长的字母：graciasss / siiii / holaaa → 截到 1 个，方便词表匹配
  // （pysentimiento 截到 3 个，供模型使用；我们要查字典，所以截到 1 个；ll、rr、ee 等两个字母不受影响）
  text = text.replace(/\p{L}*(\p{L})\1{2,}\p{L}*/gu, w => {
    const fixed = w.replace(/(\p{L})\1{2,}/gu, '$1');
    notes.stretched.push(w + '→' + fixed);
    return fixed;
  });
  // 重复标点：!!!! ???? → 一个
  text = text.replace(/([!?¡¿.])\1{1,}/g, '$1');

  // 缩写展开（按语种；语种未知时只展开两种语言通用的）
  const table = lang === 'pt' ? ABBR.pt : lang === 'es' ? ABBR.es : null;
  text = text.replace(/(^|[\s,.;:!?¡¿])([A-Za-z]{1,5})(?=$|[\s,.;:!?])/g, (m, pre, w) => {
    const key = w.toLowerCase();
    let full = table ? table[key] : null;
    if (!table && ABBR_BOTH.has(key)) full = ABBR.es[key];
    if (!full || full === key) return m;
    notes.abbr.push(w + '→' + full);
    return pre + full;
  });

  text = text.replace(/\s+/g, ' ').trim();
  return { text, notes };
}

// 粗判语种，供缩写选表使用（正式判断仍由 detect.js 完成）
function guessLang(s) {
  const t = String(s || '').toLowerCase();
  const pt = (t.match(/ção|ões|[ãõ]|\b(vc|obg|blz|hj|kkk+|você|não|obrigad[oa])\b/g) || []).length;
  const es = (t.match(/ción|[ñ¿¡]|\b(xq|porfa|jaja\w*|usted|gracias|necesito)\b/g) || []).length;
  return pt > es ? 'pt' : es > pt ? 'es' : null;
}

module.exports = { normalizeChat, guessLang };
