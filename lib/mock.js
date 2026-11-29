// 没有配置 LLM_API_KEY 时的演示数据，保证页面不白屏
const analysis = {
  language: 'es',
  region_guess: '墨西哥（依据 ahorita）',
  segments: [
    { src: 'Hola, gracias por su cotización.', zh: '您好，谢谢您的报价。', label: '礼貌寒暄', short: '', cue: '', note: '', confidence: '高' },
    { src: 'Muy caro, tenemos otras opciones.', zh: '太贵了，我们还有别的选择。', label: '议价', short: '疑似施压', cue: 'Muy caro', note: '常见的压价起手式，不等于放弃；“还有别的选择”可能是真的，也可能只是谈判筹码。', confidence: '中' },
    { src: 'Nuestro objetivo es 10 USD por pieza.', zh: '我们的目标价是每件 10 美元。', label: '议价', short: '目标价非底线', cue: 'objetivo', note: '目标不是底线，对方在等你给出交换条件。', confidence: '中' },
    { src: 'Ahorita lo vemos con el jefe y le avisamos.', zh: '我们待会儿跟老板看看，再通知您。', label: '保留或犹豫', short: '需审批', cue: 'Ahorita lo vemos', note: '暂缓决定，不是时间承诺；也可能确实需要内部核实。建议追问负责人和回复时间。', confidence: '中' },
    { src: 'Necesitamos la mercancía antes de fin de mes.', zh: '我们需要在月底前收到货。', label: '催办', short: '真实时间压力', cue: 'antes de fin de mes', note: '明确交期，可用交期和付款方式做交换。', confidence: '高' }
  ],
  summary: { stage: '价格谈判中，对方开始压价。', role: '疑似需上报：提到“跟老板看看”。', focus: '月底前交期是真实压力，可以拿来做置换。' },
  risks: ['“Ahorita lo vemos”是暂缓决定，不要当成确认信号。', '“还有别的选择”是常见施压说法，先别急着让价。', '对方没有给出数量。'],
  fields: { product: null, quantity: null, target_price: '10 USD / 件', lead_time: '月底前到货', payment: null, special: '需对方老板审批' },
  lights: [{ level: 'yellow', text: '付款方式未提及，建议写明定金比例；具体风险因国家而异。' }, { level: 'yellow', text: '月底到货较紧，先确认产能和船期。' }],
  consensus: { confirmed: ['报价已送达'], pending: ['数量', '付款方式', '最终决策人'], diverge: ['价格：对方目标 10 美元'] }
};

function replies(lang) {
  const pt = lang === 'pt';
  return {
    parsed_conditions: ['演示模式：未调用模型'],
    pressure_detected: false,
    replies: [
      { name: '稳妥正式', text: pt ? 'Prezado(a) cliente,\nNosso preço de 12 USD por peça já é o mais ajustado. Qual quantidade vocês têm em mente?\nAtenciosamente.' : 'Estimado/a cliente:\nNuestro precio de 12 USD por pieza ya es el más ajustado. ¿Qué cantidad tienen contemplada?\nSaludos cordiales.', react: '对方会开始谈数量。', decision_points: ['价格'] },
      { name: '热情关系型', text: pt ? 'Olá, tudo bem? Valorizamos muito a parceria. Para 1.000 peças podemos rever o preço.' : 'Hola, ¡espero que esté muy bien! Valoramos mucho la relación. Para 1,000 piezas podemos revisar el precio.', react: '关系型开场更易被接受。', decision_points: ['数量'] },
      { name: '简洁推进', text: pt ? '12 USD por peça; com 1.000 peças revisamos. Pode ser?' : '12 USD por pieza; con 1,000 piezas lo revisamos. ¿Le parece?', react: '适合熟客的即时聊天。', decision_points: ['价格', '数量'] }
    ]
  };
}

function back(texts) {
  return { items: texts.map(() => ({ zh: '（演示模式：配置 LLM_API_KEY 后显示真实回译）', tone_note: '' })) };
}

module.exports = { analysis, replies, back };
