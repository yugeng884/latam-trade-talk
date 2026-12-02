// 把模型输出整理成前端现有的数据结构，并兜底缺失字段
const LABEL_CLASS = {
  '积极接受': 't-ok', '初步认可': 't-la', '保留或犹豫': 't-warn', '委婉反对': 't-warn',
  '明确拒绝': 't-risk', '议价': 't-la', '催办': 't-ok', '道歉或缓和': 't-cn',
  '礼貌寒暄': 't-ok', '信息陈述': 't-cn', '施压或最后通牒': 't-risk', '有条件接受': 't-la'
};
const LIGHT_COLOR = { red: 'var(--risk)', yellow: 'var(--warn)', green: 'var(--ok)' };
const FIELD_NAMES = [['product', '产品'], ['quantity', '采购数量'], ['target_price', '目标单价'],
  ['lead_time', '期望交期'], ['payment', '付款方式'], ['special', '特殊要求']];
const arr = v => (Array.isArray(v) ? v : []);
const str = v => (v == null ? '' : String(v));

function shapeAnalysis(m, hits) {
  const segs = arr(m.segments).map(s => {
    const src = str(s.src);
    const cue = str(s.cue);
    const label = str(s.label) || '信息陈述';
    return {
      es: src,
      zh: str(s.zh),
      tag: [LABEL_CLASS[label] || 't-cn', label + (s.short ? ' · ' + s.short : '')],
      mark: cue && src.includes(cue) ? cue : null,   // 关键词必须真的出现在原文里才高亮
      key: s.key && s.key.type ? { type: str(s.key.type), point: str(s.key.point) } : null,
      note: s.note ? str(s.note) + (s.confidence ? ' 置信度：' + s.confidence + '。' : '') : null
    };
  });
  const sm = m.summary || {};
  const f = m.fields || {};
  return {
    language: m.language || 'other',
    region_guess: str(m.region_guess),
    segs,
    summary: [['阶段', str(sm.stage)], ['角色', str(sm.role)], ['最需关注', str(sm.focus)]],
    risks: arr(m.risks).slice(0, 3).map(str),
    kv: FIELD_NAMES.map(([k, name]) => (f[k] == null || f[k] === '' ? [name, '邮件未提及', 1] : [name, str(f[k]), 0])),
    lights: arr(m.lights).map(l => [LIGHT_COLOR[l.level] || 'var(--warn)', str(l.text)]),
    cons: {
      confirmed: arr(m.consensus?.confirmed).map(str),
      pending: arr(m.consensus?.pending).map(str),
      diverge: arr(m.consensus?.diverge).map(str)
    },
    lexicon_hits: hits
  };
}

function shapeReplies(m) {
  return {
    parsed: arr(m.parsed_conditions).map(str),
    pressure: Boolean(m.pressure_detected),
    replies: arr(m.replies).slice(0, 3).map(r => {
      const dp = arr(r.decision_points).map(str);
      return {
        name: str(r.name),
        es: str(r.text),          // 前端沿用 es 字段名，内容可能是西语或葡语
        bk: '',                   // 回译由 /api/backtranslate 单独填充
        react: str(r.react),
        ok: dp.length > 0,
        what: dp.length ? '包含 ' + dp.join('、') + '，有推进决策的内容。' : '没有价格、数量、交期或付款条件，可能在几轮之后失联。'
      };
    })
  };
}

module.exports = { shapeAnalysis, shapeReplies };
