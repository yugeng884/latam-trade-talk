const { detect } = require('../lib/detect');
const industry = require('../lib/industry');
const cases = {
  mx: 'Hola, gracias por su cotización. Muy caro. Ahorita lo vemos con el jefe, órale. Necesitamos válvula de retención con rosca macho, precio FOB y pago T/T. ¿Cuál es el pedido mínimo?',
  ar: 'Che, ¿vos tenés stock de rodamientos? Dale, mandame la factura proforma. Si querés hacemos CIF Buenos Aires.',
  cl: 'Sí po, cachai, lo necesitamos al tiro. El flete y la aduana los vemos nosotros. Envíenos el B/L y el certificado de origen.',
  br: 'Olá, tudo bem? Obrigado pela cotação. Vocês fazem DDP? Precisamos de amostra e prazo de entrega. Não podemos pagar a prazo de 60 dias.',
  es: 'Vale, vosotros podéis enviar el ordenador mañana.',
  po: 'Please confirm the PO number and the LC terms. Saludos.'
};
for (const [k, t] of Object.entries(cases)) {
  const d = detect(t);
  console.log('\n==', k, '|', d.langName, '| 地区:', d.region.name, d.region.confidence, d.region.reason);
  console.log('   术语:', d.terms.map(x => x.found.join('/') + '→' + x.zh).join('； '));
}

// 行业语料库测试：每个行业都应能被识别到该行业的术语
const IND_CASES = [
  ['汽车与摩托车配件', 'Necesitamos pastillas de freno y neumaticos, precio FOB', '刹车片'],
  ['医疗器械与耗材', 'Necesitamos jeringas y guantes desechables', '注射器'],
  ['新能源（光伏与储能）', 'Cotizacion de paneles solares e inversor', '逆变器'],
  ['食品与农产品', 'Precio de palta Hass congelada', '牛油果'],
  ['玩具与礼品', 'Brinquedo de montar, caixa de presente', '拼装玩具']
];
let bad = 0;
for (const [name, text, expect] of IND_CASES) {
  const d = detect(text, name);
  const zh = d.terms.map(x => x.zh);
  const ok = zh.includes(expect) && d.terms.every(x => x.cat);
  if (!ok) { bad++; console.log('✗', name, '期望命中', expect, '实际', zh.join(',') || '无'); }
  else console.log('✓', name, '→', zh.join('、'));
}
console.log('行业数', industry.LIST.length, '| 失败', bad);
process.exitCode = bad ? 1 : 0;
