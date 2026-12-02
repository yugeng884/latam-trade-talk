// POST /api/reply  { intent, lang: "es"|"pt", context? } → 三种语气的回复（不含回译）
const { handler, bad } = require('../lib/http');
const { chatJSON, hasKey } = require('../lib/llm');
const { REPLY_SYSTEM, CHAT_REPLY_SYSTEM, replyUser } = require('../lib/prompts');
const { shapeReplies } = require('../lib/shape');
const mock = require('../lib/mock');

module.exports = handler(async ({ intent, lang, context, industry, history, pins, mode }) => {
  if (!intent || !String(intent).trim()) throw bad('intent 不能为空');
  const l = lang === 'pt' ? 'pt' : 'es';
  if (!hasKey()) return { mock: true, ...shapeReplies(mock.replies(l)) };
  const m = await chatJSON(mode === 'chat' ? CHAT_REPLY_SYSTEM : REPLY_SYSTEM, replyUser(intent, l, context, industry, history, pins), { temperature: 0.5 });
  return { mock: false, ...shapeReplies(m) };
});
