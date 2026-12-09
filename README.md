# Joker Lab · 留牌实验室

手机优先的像素风视频扑克留牌计算器。全部运算在浏览器 Web Worker 中执行，无第三方前端依赖。

## 使用

选择玩法，在“赔率”页填写当前机器和下注档位对应的总返还倍数（含本金），保存后输入 5 张手牌并计算。默认按期望净收益最高推荐留牌，也可切换中奖概率、净盈利概率排序，也可仅显示当前指标。结果给出保留/换牌标记、全部 32 种方案、牌型概率与相对优势。

六个玩法分别保存赔率和下注到当前浏览器的 localStorage，数据不跨浏览器同步。隐私浏览或禁用存储时会提示无法保存。

| 玩法 | 牌组与规则 | 示例赔率 |
| --- | --- | --- |
| Joker Poker | 53 张，1 张完全万能鬼牌，默认 K 对起付，可调高对门槛 | 800/200/100/50/20/7/5/3/2/1/1 |
| Jacks or Better | 52 张，无万能牌，J 对起付 | 800/50/25/9/6/4/3/2/1 |
| Bonus Poker | 52 张，无万能牌，四条 A、2～4、5～K 分档；无踢脚牌奖励 | 800/50/80/40/25/8/5/4/3/2/1 |
| Double Bonus | 52 张，无万能牌，四条 A、2～4、5～K 分档；10/7 示例，两对 1 倍 | 800/50/160/80/50/10/7/5/3/1/1 |
| Double Double Bonus | 52 张，无万能牌，四条按点数及第五张踢脚牌分档；10/6 示例，两对 1 倍 | 800/50/400/160/160/80/50/10/6/4/3/1/1 |
| Deuces Wild | 52 张，所有 2 为完全万能牌；四张 2 单独计奖，三条起付 | 800/200/25/15/9/5/3/2/2/1 |

默认赔率只是示例，不代表实际机器。每局换牌一次，弃牌不放回；未知剩余牌均匀随机。按各玩法定义的最高牌型计单项赔付，不因自定义赔率大小重新定义牌型强弱。不含连局倍率、翻倍、累积奖池和隐藏机器机制。

## 本地运行

需要 Node.js 20 或更新版本，无需 npm install。

```powershell
cd 'C:\Users\18930\Documents\ChatGPT\游戏\PokerLens-Web'
npm start
```

打开 http://127.0.0.1:4173/ 。本地服务器只监听本机；手机使用已部署的私有 HTTPS 网址。不要直接双击 HTML，ES 模块与 Worker 需要 HTTP 服务。停止服务按 Ctrl+C。

```powershell
npm test
```

## 计算方式

逐个枚举 32 个留牌掩码。从排除初始 5 张牌的剩余牌组抽取无序补牌组合，形成各最终牌型的精确整数频数。

- Joker 单手合计枚举 C(53,5) = 2,869,685 个结果。
- 其他五个玩法单手合计枚举 C(52,5) = 2,598,960 个结果。
- 平均返还倍数 = Σ(牌型频数 × 返还倍数) / 总补牌数。
- 期望净收益 = (平均返还倍数 − 1) × 本局下注。
- 中奖概率 = 有非零赔付的结果占比，包含返还本金。
- 净盈利概率 = 返还倍数大于 1 的结果占比。

这些是当前已知手牌下的条件概率和期望，不是整台机器的长期返还率。算法不预测机器下一张牌。频数是精确枚举，展示的概率、期望值按小数位舍入；排序使用未格式化的双精度计算值。

`dist/games.js` 定义六种规则与示例赔率，`dist/engine.js` 实现枚举和评分，`dist/worker.js` 在后台计算，`dist/app.js` 管理 UI 和本地设置。部署配置见 `.openai/hosting.json`。

## 规则资料

- [Video Poker analysis methodology](https://wizardofodds.com/games/video-poker/methodology/)
- [Joker Poker — Kings or Better](https://wizardofodds.com/games/video-poker/tables/joker-poker-kings-or-better/)
- [8/5 Bonus Poker](https://wizardofodds.com/games/video-poker/strategy/bonus-poker/8-5/)
- [Double Bonus 10/7](https://wizardofodds.com/games/video-poker/tables/double-bonus/)
- [Double Double Bonus 10/6](https://wizardofodds.com/games/video-poker/tables/double-double-bonus/)
- [Full-pay Deuces Wild](https://wizardofodds.com/games/video-poker/strategy/deuces-wild/full-pay/optimal/)

## 已完成验证

见 [VALIDATION.md](VALIDATION.md)。没有用真实安卓或 iPhone 设备实测；手机检查使用桌面浏览器视口模拟。
