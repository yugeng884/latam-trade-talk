// 调用兼容 OpenAI Chat Completions 格式的模型（DeepSeek、通义、Kimi、OpenAI 等均可）
// 只从服务器环境变量读取 Key，前端永远拿不到
const BASE = process.env.LLM_BASE_URL || 'https://api.deepseek.com';
const MODEL = process.env.LLM_MODEL || 'deepseek-chat';
const KEY = process.env.LLM_API_KEY || '';
const TIMEOUT = Number(process.env.LLM_TIMEOUT_MS || 45000);

function hasKey() { return Boolean(KEY); }

async function once(messages, temperature) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    const r = await fetch(BASE.replace(/\/$/, '') + '/chat/completions', {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + KEY },
      body: JSON.stringify({
        model: MODEL,
        messages,
        temperature,
        response_format: { type: 'json_object' }
      })
    });
    if (!r.ok) throw new Error('模型接口返回 ' + r.status + '：' + (await r.text()).slice(0, 300));
    const data = await r.json();
    const content = data.choices?.[0]?.message?.content || '';
    // 个别模型会包一层 ```json，这里剥掉
    return JSON.parse(content.replace(/^```(?:json)?\s*|\s*```$/g, ''));
  } finally {
    clearTimeout(timer);
  }
}

// 失败（超时、JSON 解析错误、5xx）自动重试一次
async function chatJSON(system, user, { temperature = 0.3 } = {}) {
  const messages = [{ role: 'system', content: system }, { role: 'user', content: user }];
  try {
    return await once(messages, temperature);
  } catch (e) {
    return await once(messages, temperature);
  }
}

module.exports = { chatJSON, hasKey, MODEL };
