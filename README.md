# 拉美贸易沟通助手（知乎黑客松 S3 · 出海新航路）

帮中国外贸业务员读懂拉美客户的西语/葡语邮件和 WhatsApp 消息：逐句翻译、语气与言外之意解读、地区口语与行业术语识别、利润与风险提示，并给出三种策略的回复建议，附带回译校验。

## 线上入口

- 首页（落地页）：https://www.latamtalk.online/
- 工作台：https://www.latamtalk.online/app.html

页面结构： 是落地页， 是三屏工作台本身，两者共用同一个 。

## 目录结构

```
api/        后端接口：analyze（解读）、reply（生成回复）、backtranslate（回译校验）
lib/        模型调用、提示词、地域/术语识别、行业语料加载、限流、演示模式
data/       词库：lexicon.json（商务表达与语气标签）、terms.json（通用术语）、industries.json（11 个行业语料）、regions.json（地域标记词）、术语表补充-国别变体.json
public/     网页前端 index.html、买家分组 buyers.js / buyers.css、行业列表副本 industries.json
tests/      detect-cases.js（地域与术语识别）、data-sync.js（三处行业数据一致性校验）
docs/       计划书骨架、痛点分析、研究资料、历史原型；先看 docs/index.md
```

## 买家分组（本机演示）

首页同时展示 A 名单视图、B 分组看板、C 会话侧栏。点方案标题右侧的展开按钮可以专注于一个布局；再次点它即可返回对照。打开买家会话后，「输入 → 解读 → 回复」流程不变。数据**仅保存在当前浏览器**的 localStorage，不跨设备同步。

- 存储键：`latam_buyers_groups`（分组）、`latam_buyers`（买家）、`latam_buyer_sessions`（按 buyerId 的独立会话）、`latam_active_buyer`（当前关联买家）。没有历史买家数据时才写入四位演示买家；Santos Clima 附带一条葡语除湿机询盘。已有或主动清空的买家数据不会被覆盖。
- 分组规则：每位买家只属一个自定义分组，可有多个标签；「全部买家」是查看入口不是真实分组，未指定分组的买家进「未分组」。系统不按国籍、语言或一句询价判断价值并自动归类。
- 会话关联：会话页顶部显示「买家公司 · 当前分组」，点分组名可直接改组、不退出聊天。未关联时可「关联已有买家」（把当前会话**转入**该买家，不复制）或「新建买家」；已关联时用「切换买家」打开另一个买家的会话（当前会话先归档，不复制给对方）。「取消关联」会把当前消息另存为未关联独立会话（`latam_buyer_sessions.__loose__`），打开别的买家或刷新都不会覆盖它。每位买家靠独立 buyerId 关联会话，不按联系人姓名合并。移动分组只改归属，不改原消息、报价和跟进记录。
- 清空保护：「结束对话」「清空重点」「编辑重点备注」都会同步写入当前买家（或未关联会话）的归档，刷新后不会出现旧消息复活、备注丢失。
- A 名单支持公司/联系人搜索、国家/语言/标签筛选，以及多选后移动分组；B 看板可拖放卡片，也可点拖动手柄选择分组；C 会话侧栏可查看最近会话并改组。改组后三处同步，可撤销。三处均可添加买家、打开会话。

### 验收步骤（浏览器）

1. 在未保存买家的浏览器中打开首页，确认 A 正显示「重点跟进」的两位买家，B 有三列分组，C 显示 Santos Clima 的双面板除湿机询盘。
2. 在 A 勾选买家并选择目标组，确认 B 与 C 同步；点「撤销」，买家回到原组。也可在 B 拖卡片或在 C 更改「当前分组」。
3. 打开 Santos Clima 的会话，确认葡语原文与公司名。刷新后会话仍保留；点「买家分组」回工作区。
4. 删除有买家的自定义组，确认后买家回到「未分组」，原会话仍可打开且消息完整。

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

## 知乎登录（OAuth）

首页右上角有「用知乎登录」按钮，接的是知乎开放平台的 OAuth 2.0 授权码流程。
登录后按钮变成头像 + 昵称，点一下即退出。**不登录也能用全部功能**，登录只是身份标识。

### 需要配置的两个地方

1. **知乎开放平台**（一次性）：在应用里把「授权回调地址」填成
   `https://www.latamtalk.online/api/auth/zhihu/callback`
   必须一字不差，本地开发的地址无法完成登录（知乎要求公网 HTTPS 回调）。

2. **Vercel 环境变量**（Settings → Environment Variables）：

| 变量 | 值 | 说明 |
|---|---|---|
| `ZHIHU_APP_ID` | `1563` | 应用的 App ID |
| `ZHIHU_APP_KEY` | 应用的 Secret | 换 access_token 用；不给前端、不进仓库 |
| `ZHIHU_REDIRECT_URI` | 可选 | 不填则按当前域名 + `/api/auth/zhihu/callback` 推导 |

改完环境变量要在 Deployments 里 Redeploy 一次才生效。

### 接口

| 路由 | 作用 |
|---|---|
| `GET /api/auth/zhihu/start` | 生成 state 存进 HttpOnly Cookie，302 到知乎授权页 |
| `GET /api/auth/zhihu/callback` | 校验 state → 用 code 换 token → 写 Cookie → 回首页 |
| `GET /api/auth/zhihu/me` | 返回 `{loggedIn, user}`，前端据此决定显示按钮还是头像 |
| `GET /api/auth/zhihu/logout` | 清掉三个 Cookie |

实现见 `lib/zhihuOAuth.js` 与 `api/auth/zhihu/*`。

### 安全说明（如实写在这里）

- 没配 `ZHIHU_APP_KEY` 时点登录不会跳走，会回首页并提示"还没配置 ZHIHU_APP_KEY"，不会白屏。
- access_token 放在 HttpOnly + SameSite=Lax 的 Cookie 里，前端 JS 读不到，但**它明文存在浏览器 Cookie 中**。生产环境的正规做法是服务端会话存储；这里为了不改造成本用了 Cookie，属于可接受的折中。
- 只用了 `app_id` + `app_key` 做登录。读取用户创作、关注、收藏那五项接口还需要另一个 `access_secret`（不是同一个密钥），本项目没用到，因此没有申请更高权限。
- 登录失败的原因会以 `?login=fail&reason=CODE` 回到首页并提示，码表见 `public/index.html` 里的 `map`。
