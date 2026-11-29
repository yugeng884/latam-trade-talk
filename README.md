# 拉美贸易沟通助手（知乎黑客松 S3 · 出海新航路）

帮中国外贸业务员读懂拉美客户的西语/葡语邮件和 WhatsApp 消息：逐句翻译、语气与言外之意解读、地区口语与行业术语识别、利润与风险提示，并给出三种策略的回复建议，附带回译校验。

## 目录结构

```
api/        后端接口：analyze（解读）、reply（生成回复）、backtranslate（回译校验）
lib/        模型调用、提示词、地域/术语识别、行业语料加载、限流、演示模式
data/       词库：lexicon.json（商务表达与语气标签）、terms.json（术语）、regions.json（地域标记词）、术语表补充-国别变体.json
public/     网页前端 index.html
tests/      detect-cases.js 地域与术语识别测试用例
docs/       计划书骨架、痛点分析、研究资料、早期纯前端 demo（latam-demo.html）
```

## 行业语料库

首页下拉框里的行业来自 `data/industries.json`，每个行业带一份中西/中葡术语对照。新增行业只需在 `industries.json` 的 `industries` 数组里加一项（`id`、`zh`、`es`、`pt`、`terms`），然后执行 `cp data/industries.json public/industries.json`，前端下拉框会自动出现新选项。

当前 11 个行业：工业配件、消费电子、汽车与摩托车配件、新能源（光伏与储能）、家居与家具、纺织服装与鞋、食品与农产品、医疗器械与耗材、安防与监控、五金建材、玩具与礼品。

行业语料同时用于两处：解读时识别客户消息里的专业术语，生成回复时约束模型必须使用给定译法。

## 本地运行

需要 Node.js 18 及以上版本。

```bash
cp .env.example .env      # 填入自己的 API Key；不填则进入演示模式
node server.js            # 打开 http://localhost:3000
node tests/detect-cases.js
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
