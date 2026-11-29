// POST /api/backtranslate  { texts: [...] } → 每条外文的中文回译
// 独立调用：只给模型看外文，不给它看用户原本的中文想法
const { handler, bad } = require('../lib/http');
const { chatJSON, hasKey } = require('../lib/llm');
const { BACK_SYSTEM, backUser } = require('../lib/prompts');
const mock = require('../lib/mock');

module.exports = handler(async ({ texts }) => {
  const list = Array.isArray(texts) ? texts.map(String).filter(t => t.trim()).slice(0, 5) : [];
  if (!list.length) throw bad('texts 不能为空');
  if (!hasKey()) return { mock: true, ...mock.back(list) };
  const m = await chatJSON(BACK_SYSTEM, backUser(list), { temperature: 0 });
  const items = Array.isArray(m.items) ? m.items : [];
  return { mock: false, items: list.map((_, i) => ({ zh: String(items[i]?.zh || ''), tone_note: String(items[i]?.tone_note || '') })) };
});
