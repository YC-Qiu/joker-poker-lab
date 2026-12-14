# Joker Lab

手机优先的像素风视频扑克留牌计算器。输入玩法、赔率和 5 张手牌，比较全部 32 种留牌方案，默认推荐**期望净收益最高**的方案。

原生 HTML、CSS 和 JavaScript，无第三方前端依赖，无需构建、数据库、API 密钥或付费服务。支持 Windows、macOS 和 Linux。

## 界面预览

截图使用示例牌，手机界面由浏览器视口模拟。

| 选牌 | 结果 | 赔率 |
| --- | --- | --- |
| ![选牌页](docs/screenshots/mobile-hand.jpg) | ![结果页](docs/screenshots/mobile-results.jpg) | ![赔率页](docs/screenshots/mobile-settings.jpg) |

<details>
<summary>桌面界面</summary>

![桌面结果页](docs/screenshots/desktop-results.jpg)

</details>

## 快速开始

1. 安装 Node.js 20 或更高版本。
2. 克隆本仓库，或下载 ZIP 并解压。
3. 在项目根目录打开终端，执行：

```sh
npm start
```

打开 <http://127.0.0.1:4173/>。按 `Ctrl+C` 停止服务。没有需要安装的 npm 依赖，可直接启动。

不要直接双击 `dist/index.html`：浏览器模块和 Web Worker 需要通过 HTTP 服务加载。

默认端口为 `4173`，可通过 `PORT` 修改：

```powershell
# Windows PowerShell
$env:PORT = '4174'
npm start
```

```sh
# macOS / Linux
PORT=4174 npm start
```

自带开发服务器仅监听本机。手机访问可使用下面的静态部署方式。

## 部署到自己的服务器

这是纯静态网页。**将 `dist/` 目录中的全部文件作为网站根目录发布即可**，服务器不需要运行 Node.js。

可部署到支持静态文件的托管服务、Nginx、Apache 等：

| 配置 | 值 |
| --- | --- |
| 构建命令 | 留空，无需构建 |
| 发布目录 / 网站根目录 | `dist` |
| 首页 | `index.html` |
| 服务端环境变量 | 无 |
| 数据库 / 后端 API | 无 |

保留所有文件及相对路径，确保 `.js` 文件以 JavaScript MIME 类型返回。部署到子路径时也应保持目录结构。正式部署建议使用 HTTPS，更新后刷新页面核对版本。

`.openai/hosting.json` 是现有 Sites 网站的托管配置，**运行本项目或使用其他静态托管服务不需要它**。创建自己的 Sites 网站时应使用自己的项目 ID，不要复用仓库中的现有项目 ID。

## 使用方法

1. 选择玩法。
2. 在“赔率”页填写赔率和本局下注，保存并应用。赔率表示总返还金额除以下注金额，包含本金。
3. 点“语音报牌”一次说出 5 张牌，或手动选牌后点“计算最佳留牌”。
4. 查看保留/换掉标记及期望净收益；可切换中奖概率、净盈利概率，或展开全部 32 种方案。

玩法说明默认折叠。赔率和下注按玩法分别保存在当前浏览器中，不跨设备同步。全部手牌计算在浏览器 Web Worker 内完成。

### 语音报牌

用普通话按“花色＋点数”报牌，例如“黑桃 A，红桃十，梅花三，方块 K，黑桃五”。也支持红心、草花、方片、尖、勾、圈等叫法。Joker Poker 可说“鬼牌”。说出五张有效牌后自动计算，点结果中的任意一张牌即可修改并重算。少报或重复时可点空位补齐。

点击“语音报牌”才会请求麦克风。请通过 HTTPS 或本机回环地址访问。浏览器的 [SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) 服务可能联网处理语音。网页不保存录音或识别文本。如果服务不可用，请用“文字录入”配合手机键盘的语音输入，再点“填入并计算”。

## 支持玩法

| 玩法 | 规则 | 默认赔率示例 |
| --- | --- | --- |
| Joker Poker | 53 张牌，1 张万能鬼牌；默认 K 对起付，可调门槛 | K 对起付牌表 |
| Jacks or Better | 无鬼牌，J 对起付 | 9/6 |
| Bonus Poker | 四条 A、2～4、5～K 分档 | 8/5 |
| Double Bonus | 四条按点数分档，第五张牌不影响赔付 | 10/7 |
| Double Double Bonus | 四条按点数和第五张踢脚牌分档 | 10/6 |
| Deuces Wild | 四张 2 均为万能牌，三条起付，四张 2 单独计奖 | Full-pay 示例 |

默认赔率用于演示，不能代替实际机器的赔率。完整牌型和示例数值见 [dist/games.js](dist/games.js)。

## 计算方式

对每种留牌方案，从排除初始 5 张牌的剩余牌组枚举所有无序补牌组合；弃牌不放回。

- Joker Poker 每手合计枚举 C(53, 5) = 2,869,685 个结果。
- 其他玩法每手合计枚举 C(52, 5) = 2,598,960 个结果。
- 平均返还倍数 = Σ（牌型频数 × 返还倍数）÷ 补牌结果总数。
- **期望净收益 =（平均返还倍数 − 1）× 本局下注。**
- 中奖概率统计所有非零赔付；净盈利概率统计返还超过下注的结果。

排序使用未舍入数值，页面只对显示值舍入。结果对应当前已知手牌，并非整台机器的长期返还率。每手按规则计一个牌型，不含翻倍、连局倍率、累积奖池和隐藏机器机制。

## 开发与测试

编辑 `dist/` 内的文件，启动 `npm start` 后刷新浏览器即可查看修改。`dist/` 在本项目中是需要提交的网页源码，不是可删除的构建缓存。

```sh
npm test
```

算法测试覆盖鬼牌替换、完整五张牌组合计数、四条和踢脚牌奖励、留牌排序、重复牌和赔率校验。验证记录见 [VALIDATION.md](VALIDATION.md)。

```text
dist/                      可直接部署的网页源码
  index.html               页面结构
  style.css                像素风与响应式样式
  app.js                   页面交互与本地设置
  voice.js                 中文牌名解析及语音识别
  games.js                 玩法、牌型和示例赔率
  engine.js                牌型判断、枚举和排序
  worker.js                后台计算入口
docs/screenshots/          当前界面截图
tests/engine.test.mjs       算法测试
tests/voice.test.mjs        语音录牌测试
server.mjs                 本地静态服务器
package.json               启动和测试命令
.openai/hosting.json        现有 Sites 托管配置（可选）
```

## 规则参考

- [Video Poker analysis methodology](https://wizardofodds.com/games/video-poker/methodology/)
- [Joker Poker — Kings or Better](https://wizardofodds.com/games/video-poker/tables/joker-poker-kings-or-better/)
- [Bonus Poker](https://wizardofodds.com/games/video-poker/tables/bonus-poker/)
- [Double Bonus](https://wizardofodds.com/games/video-poker/tables/double-bonus/)
- [Double Double Bonus](https://wizardofodds.com/games/video-poker/tables/double-double-bonus/)
- [Deuces Wild](https://wizardofodds.com/games/video-poker/tables/deuces-wild/)
