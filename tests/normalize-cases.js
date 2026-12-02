// 聊天文本清洗测试：node tests/normalize-cases.js
const { normalizeChat, guessLang } = require('../lib/normalize');
const { detect } = require('../lib/detect');
let fail = 0;
const ok = (name, cond, got) => { console.log((cond ? '✓ ' : '✗ ') + name + (cond ? '' : '  实际：' + JSON.stringify(got))); if (!cond) fail++; };

let r = normalizeChat('Holaaaa amigo jajaja, graciasss!!! xq el precio subió?? 😡', 'es');
ok('西语拉长字母', /Hola amigo/.test(r.text) && /gracias/.test(r.text), r.text);
ok('西语笑声归一', r.notes.laughs === 1 && /jaja/.test(r.text), r);
ok('西语缩写 xq', /porque el precio/.test(r.text), r.text);
ok('表情提示：不满', r.notes.hints.includes('不满或生气'), r.notes);
ok('重复标点', !/!!|\?\?/.test(r.text), r.text);

r = normalizeChat('Oi, vc pode mandar hj? kkkkk obg 🙏', 'pt');
ok('葡语缩写 vc/hj/obg', /você pode mandar hoje/.test(r.text) && /obrigado/.test(r.text), r.text);
ok('葡语笑声 kk', r.notes.laughs === 1 && /\bkk\b/.test(r.text), r.text);
ok('表情提示：请求或感谢', r.notes.hints.includes('请求或感谢'), r.notes);

ok('不破坏 ll / rr', normalizeChat('llamar al carro', 'es').text === 'llamar al carro', normalizeChat('llamar al carro', 'es').text);
ok('网址去掉', normalizeChat('ver https://abc.com/x ficha', 'es').notes.urls === 1);
ok('数字不变', /100 x 200/.test(normalizeChat('precio 100 x 200 mm', 'es').text), normalizeChat('precio 100 x 200 mm', 'es').text);
ok('语种粗判 pt', guessLang('vc tem obg') === 'pt');
ok('语种粗判 es', guessLang('porfa necesito') === 'es');

// 接入 detect 后的效果：纯聊天缩写的葡语也能判出来
const d = detect('vc tem preco melhor? kkkk blz', '');
ok('detect 判葡语（缩写写法）', d.language === 'pt', d.language);
ok('detect 带回清洗信息', d.chat && d.chat.laughs === 1, d.chat);
console.log(fail ? `\n${fail} 项失败` : '\n全部通过');
process.exit(fail ? 1 : 0);
