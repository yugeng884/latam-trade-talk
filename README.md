# 拉美贸易沟通助手（知乎黑客松 S3 · 出海新航路）

帮中国外贸业务员读懂拉美客户的西语/葡语邮件和 WhatsApp 消息：逐句翻译、语气与言外之意解读、地区口语与行业术语识别、利润与风险提示，并给出三种策略的回复建议，附带回译校验。

## 目录结构

```
api/        后端接口：analyze（解读）、reply（生成回复）、backtranslate（回译校验）
lib/        模型调用、提示词、地域/术语识别、行业语料加载、限流、演示模式
data/       词库：lexicon.json（商务表达与语气标签）、terms.json（通用术语）、industries.json（11 个行业语料）、regions.json（地域标记词）、术语表补充-国别变体.json
public/     网页前端 index.html + industries.json（浏览器补读的行业列表副本）
tests/      detect-cases.js（地域与术语识别）、data-sync.js（三处行业数据一致性校验）
docs/       计划书骨架、痛点分析、研究资料、历史原型；先看 docs/index.md
```

## 行业语料库

新增行业要改**两个地方**，缺一不可：

1. `data/industries.json` 的 `industries` 数组里加一项（`id`、`zh`、`es`、`pt`、`terms`），这是识别和提示词用的语料。
2. `public/index.html` 里搜 `id='ind'`，在 `<select>` 中加一个 `<option value="行业名">行业名</option>`，两处行业名必须完全一致——后端靠中文名匹配。

然后执行 `cp data/industries.json public/industries.json`（浏览器里补读用）。只改第 1 处时，本地双击打开页面看不到新行业；只改第 2 处时，识别不到该行业术语。

当前 11 个行业：工业配件、消费电子、汽车与摩托车配件、新能源（光伏与储能）、家居与家具、纺织服装与鞋、食品与农产品、医疗器械与耗材、安防与监控、五金建材、玩具与礼品。

行业语料同时用于两处：解读时识别客户消息里的专业术语，生成回复时约束模型必须使用给定译法。

## 本地运行

需要 Node.js 18 及以上版本。

```bash
cp .env.example .env      # 填入自己的 API Key；不填则进入演示模式
npm run dev               # 打开 http://localhost:3000
npm test                  # 识别测试 + 行业数据一致性校验
```

`.env` 里放的是私人 Key，已在 `.gitignore` 中排除，**不要提交**。

## 分工（建议）

| 成员 | 负责 | 主要目录 |
|---|---|---|
| 计软 | 前后端代码、部署 | `api/` `lib/` `public/` |
| 工商 | 产品说明计划书、用户访谈、PPT | `docs/` |
| 英语 | 术语表、地区口语、语气标签核对 | `data/` |

## 协作约定

- 改之前先同步最新版本；两人不要同时改同一个文件。
- 提交说明写清改了什么，例如“terms.json 补充 20 个机械术语”。
- 词库新增条目注明来源（如 ASALE《美洲词典》），未经母语者核实的标“待复核”。
