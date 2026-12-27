# 奶蛙酷跑 · 雪山大冒险（小游戏精简版）

基于 2D 网页版 [naiwa-snow-rush](https://github.com/shawnkentt/naiwa-snow-rush) 改造的小游戏工程。
精简版改动：去掉「进入 3D」切换；首页一键开始（默认雪崩追逐 + 标准难度 + 混合赛道，
玩法/难度只留两个小切换，不再手动选赛道）；砍掉英文版和音效试听设置页，只留静音开关。
游戏本体、玩法和存档逻辑与 2D 版一致；小游戏环境没有 DOM，
所以首页、HUD、衣橱、结算、回放等界面全部改用 Canvas 重画（`src/ui.js`），
平台能力通过适配层映射到 `tt.*` API（`src/adapter.js`）。

## 上传到小游戏

1. 在[开放平台](https://developer.open-douyin.com/)注册并申请小游戏，拿到 **AppID**。
2. 把 `project.config.json` 里的 `appid` 换成你的 AppID。
3. 确认 `assets/` 里有素材（仓库里不存二进制素材，见下「构建」；现成的 zip 包里已经带好）。
4. 用**开发者工具**导入本目录（选「小游戏」），先在模拟器和真机预览里跑一遍：
   首页开始、滑动换道/跳跃/下蹲、暂停、结算、复活、回放、衣橱购买、切后台自动暂停、声音。
5. 在开发者工具里上传代码包，再到开放平台提交审核、发布。

包体：整包约 **3.3 MB**（普通包上限 20 MB，未分包）。`src/`、`tools/`、`README.md`
已在 `project.config.json` 的 packOptions 里排除打包。

## 网页版（GitHub Pages）

仓库根目录的 `index.html` 是网页版入口，素材从原 2D 仓库的 CDN 加载，代码与小游戏版同一份 `game.js`。
在仓库 Settings → Pages 里选 main 分支根目录即可发布（私密仓库需要 GitHub Pro，免费账号请先把仓库设为公开）。

《奶蛙进化论》网页版：https://shawnkentt.github.io/naiwa-snow-rush-simple/evolution/ （代码在 `evolution/`）

## 构建

```bash
pip install Pillow
python3 tools/build.py
```

- 把 `src/` 按原网页版顺序拼接成入口 `game.js`（改代码改 `src/`，不要直接改 `game.js`）。
- 从原 2D 仓库下载素材到 `assets/`，并把 `.webp` 转成 `.jpg`
  （小游戏不收 webp；`family.png` 带透明通道，原样保留）。
  同级目录有 `../naiwa-snow-rush` 检出时优先用本地文件，不联网。

本地预览：`python3 -m http.server 8000` 后用浏览器打开一个加载 `game.js` 的页面，
适配层会自动用 DOM 模拟 `tt`（仅供调试，真机走真实 API）。

## 目录

| 路径 | 说明 |
| --- | --- |
| `game.js` | 小游戏入口（构建生成） |
| `game.json` | 小游戏配置（竖屏） |
| `project.config.json` | 开发者工具工程配置（填 AppID） |
| `src/adapter.js` | tt 适配层：Canvas、触摸、存档、音频、假 DOM |
| `src/ui.js` | Canvas 界面：首页 / HUD / 结算 / 衣橱 / 说明 / 设置 / 回放 |
| `src/language.js`（中文直通桩）`scene.js` `expedition.js` `summit.js` `main.js` `club.js` `festival.js` | 原 2D 版游戏逻辑（仅去掉 3D 入口、音频容错两处小改） |
| `tools/build.py` | 拼接 + 素材准备 |
| `assets/` | 构建生成的素材（不进仓库） |

## 已知事项

- **真机未验证**：本工程只做过逻辑模拟测试（首页→衣橱→开始→滑动→暂停→结算→回放→返回，
  以及有/无 WebAudio 两种情况）。开发者工具模拟器和真机预览请务必先跑一遍再上传。
- **音频**：优先 `tt.createWebAudioContext`，其次 `tt.getAudioContext`；都没有时静音运行不崩溃。
  不同机型表现可能不同，真机重点听 BGM、语音和出场曲。
- **素材权利**：角色图、语音等第三方素材权利归原权利人，音频许可为
  PolyForm Noncommercial 1.0.0（见 `LICENCE-audio.txt`），原项目定位非商业体验。
  如果要开广告/内购变现，先确认素材授权，否则审核和版权都有风险。
- 存档用 `tt` 本地存储，与网页版不互通；换设备不同步。
- 还没接平台登录、分享、广告、排行榜（开放数据域）和侧边栏复访等平台能力，
  需要时再按开放平台文档逐个接入。
