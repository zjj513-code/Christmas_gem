# Christmas_gem 🎄🐶

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0%20(DeClaude)-d96846.svg)](./LICENSE)

暖米色纸面像素风的手机端互动圣诞贺卡：先抓住满场乱窜的大耳朵小白狗 5 次，看两百多块像素一步步拼出 `MERRY CHRISTMAS`，再点亮整棵像素圣诞树、拆开每人限抽一次的圣诞盲盒。

> **在线体验**：https://christmas-gem-card.cloud.run

---

## ✨ 功能特色

- **第一幕 · 大耳朵小白狗 5 次贱萌追捕**
  - RPG 风格逐字打字机旁白（点击旁白可快进），搭配 5 步专属动作与表情（挑衅吐舌、假装乖巧蹲伏、紧张流汗、被抓后爪子乱扑腾）。
  - 戳空场地空白处会触发随机吐槽，全程配合 8-bit 合成音效。
- **过场 · 像素逐格拼装 `MERRY CHRISTMAS`**
  - 抓到小狗后，散落在网格纸上的 200+ 像素块会分批次飞入落位、带暖金高光闪烁与五声音阶拼装音效，一步步拼出陶土红 `MERRY` 与松绿色 `CHRISTMAS`（支持点击跳过或随时点击重播）。
- **第二幕 · 连体明信片、圣诞树与盲盒**
  - **暖米色连体明信片**：顶部像素画框与祝福正文无缝衔接。
  - **逐颗点灯圣诞树**：必须亲手将 6 颗愿望彩球逐一点亮（不能偷懒直接点树顶星星），全部点亮后树顶大星星自动亮起，再戳星星解锁像素烟花彩蛋。
  - **每人限抽一次的废话 & 奶茶盲盒**：内含「请你喝奶茶兑换券」（28% 概率）、「暴富沾光预约券」以及 6 张一本正经的废话文学券，按贺卡独立记录在 `localStorage`，刷新页面也不会重置抽奖机会。
- **专属定制短链（零乱码、不剧透）**
  - 点击「写一张发给别人」即可自定义收件人、祝福正文与落款，自动生成干净的 `/c/<8位短ID>` 短链接（如 `https://christmas-gem-card.cloud.run/c/k7m3p9x2`），并动态写入对应收件人的网页 `<title>` 和 Open Graph 分享标题。
  - 服务端内置 **5,000 条 LRU 内存缓存** + **单 IP 防刷限流** + **严格输入校验**；若无后端或免费额度用尽，前端自动降级为 URL 参数模式，永不白屏崩溃。
- **零外部前端依赖 & 8-bit 合成音乐**
  - 纯原生 HTML / CSS / JS + Web Audio API 实时合成圣诞旋律与交互音效（切出页面自动暂停，右上角随时开关，完整适配 `prefers-reduced-motion`）。

<details>
<summary>🎁 点击展开：5 个隐藏彩蛋触发方式（含剧透）</summary>

每解锁一个隐藏彩蛋，屏幕上方都会弹出「**找到彩蛋啦！（X/5）**」像素成就浮窗，集齐 5 个还有专属祝贺：

1. **巨无霸防手残模式**：第一幕追小狗时连续点空场地 5 次，小狗直接膨胀到撑满整个场地并伴随地震抖动。
2. **像素暴风雪模式**：连续点击左上角 `DEC 25 · PIXEL XMAS` 铭牌 5 次，屏幕内部下起密集描边像素暴风雪（再点可恢复）。
3. **大佬小狗墨镜**：第二幕连续「摸摸小狗」5 次，小狗戴上像素黑墨镜变身大佬小狗并开始收费吐槽。
4. **树顶像素烟花**：将 6 颗彩球一颗颗全部点亮后，再点击亮起的树顶大星星，触发三波像素烟花与吐槽。
5. **卡 Bug 重抽抓包**：抽完盲盒后，连续点击底部「每份贺卡限抽一次」提示 5 次，会被小狗当场抓包。

</details>

---

## 📁 目录结构

```text
.
├── index.html       # 页面结构与像素 SVG（大耳朵小狗、圣诞树、礼盒、彩灯）
├── style.css        # 暖米色纸面像素样式、动画与移动端适配
├── app.js           # 追狗状态机、像素拼字引擎、8-bit 合成器、彩蛋与短链交互
├── server.js        # 零依赖 Node.js 静态托管 + Firestore 短链 API（带 LRU 缓存与限流）
├── package.json     # Node.js 启动配置（无第三方 npm 依赖）
├── firestore.rules  # 严格服务端专用 Firestore 安全规则（禁止所有客户端直连）
├── .gcloudignore    # Cloud Run 轻量上传配置
├── LICENSE          # MIT + NO CLAUDE License (MITNC-1.0)
└── README.md        # 项目说明
```

---

## 🚀 本地运行与部署

### 1. 纯静态方式（最简单，零配置）

直接双击打开 `index.html`，或启动任意静态文件服务器（自定义分享会自动使用纯前端 URL 参数模式）：

```bash
python3 -m http.server 8000
```

### 2. 本地测试短链后端（Node.js 22+）

开启内存开发存储模式，即可在本地完整测试 `/api/cards` 与 `/c/<id>` 短链流程：

```bash
LOCAL_DEV_STORE=1 PORT=8080 node server.js
```

### 3. 部署到 Google Cloud Run + Firestore（免密钥）

仓库不含任何硬编码密钥或项目 ID。部署到 Cloud Run 时通过环境变量指定项目与 Firestore 数据库名，服务端会自动使用 Cloud Run 运行时服务账号完成鉴权：

```bash
# 1. 发布 Firestore 安全规则（关闭所有浏览器直连，仅允许后端访问）
gcloud alpha firebase security-rules release "cloud.firestore/<DATABASE_ID>" \
  --source=firestore.rules \
  --project="<PROJECT_ID>" --quiet

# 2. 部署到 Cloud Run
gcloud alpha run deploy christmas-gem \
  --project="<PROJECT_ID>" \
  --source . --no-build --base-image=nodejs22 --run-upload \
  --region="<REGION>" --allow-unauthenticated \
  --set-env-vars="GOOGLE_CLOUD_PROJECT=<PROJECT_ID>,FIRESTORE_DATABASE_ID=<DATABASE_ID>" \
  --quiet
```

---

## 📜 开源协议

本项目采用 **MIT + NO CLAUDE License (`MITNC-1.0` / DeClaude)** 协议发布，详见 [LICENSE](./LICENSE)。

简而言之：除协议第 2 条定义的 Excluded Party（Anthropic, PBC 及其关联方、模型、爬虫与训练/评测管道）外，任何个人与组织均可按 MIT 同等自由条款免费使用、修改、分发和商用本项目代码。
