// POST /api/analyze  { text, industry, history? } → 解读结果 + 规则识别（语种、地域、专业术语）
const { handler, bad } = require('../lib/http');
const { chatJSON, hasKey } = require('../lib/llm');
const { matchLexicon } = require('../lib/lexicon');
const { detect } = require('../lib/detect');
const { ANALYZE_SYSTEM, analyzeUser } = require('../lib/prompts');
const { shapeAnalysis } = require('../lib/shape');
const mock = require('../lib/mock');

module.exports = handler(async ({ text, industry, history, pins }) => {
  if (!text || !String(text).trim()) throw bad('text 不能为空');
  const hits = matchLexicon(text);
  const det = detect(text, industry);   // 规则识别对真实输入生效，演示模式下也是真结果
  if (!hasKey()) return { mock: true, detect: det, ...shapeAnalysis(mock.analysis, hits) };
  const m = await chatJSON(ANALYZE_SYSTEM, analyzeUser(text, industry, hits, det, history, pins), { temperature: 0.2 });
  return { mock: false, detect: det, ...shapeAnalysis(m, hits) };
});
