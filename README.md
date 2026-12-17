# BUCEA-经纬 · 测绘仪器虚拟仿真实训平台

> 第十四届“鲁班杯”大学生创新竞赛 · 测绘学院院赛 · 主体赛 — 科技发明制作 — 数理组
> 北京建筑大学 测绘与城市空间信息学院

**足不出户，练会全站仪。** 把北京建筑大学大兴校区和一台标准全站仪装进浏览器，解决雨雪雾霾天气测绘外业实习无法开展的问题。

---

## 一、四大模块

| 模块 | 路由 | 说明 |
| --- | --- | --- |
| 三维校园 · 全景 | `#/campus` | Three.js 还原大兴校区（21 栋建筑、明湖、鲁班广场、操场等）；10 个控制点 K1–K10；测站视角架站、照准、测量，误差模拟与坐标检核，导出 CSV 观测手簿；另设 4 处 360° 全景与可点热点 |
| 全站仪认知 | `#/instrument` | 程序化三维全站仪模型，22 个部件热点，五大系统分组目录，点击高亮 + 功能/用法/易错文字 + 克隆音色语音讲解，5 个预设视角，已认知进度 |
| 实操训练 | `#/steps` | 10 步标准使用流程：安置三脚架 → … → 测量记录；每一步配 SVG 示意图、操作要点、易错提示与语音；内置“激光对中”（2 mm 限差圈）与“脚螺旋整平”（左手拇指法则、两阶段）两个互动小游戏 |
| 知识自测 | `#/quiz` | 7 道实训要点单选题，即时判分、解析、错题回顾，记录最佳成绩 |
| 关于项目 | `#/about` | 背景痛点、核心功能、技术架构、讲解员音色、声明致谢 |

首页 `#/home` 汇总学习进度（部件认知、步骤完成、全景浏览、自测成绩）。

## 二、快速开始

### 在线访问
GitHub Pages：<https://gloglogaga.github.io/bucea-jingwei/>

### 本地运行（网页）
```powershell
cd web
python -m http.server 8123 --bind 127.0.0.1
# 浏览器打开 http://127.0.0.1:8123
```
> 因为使用原生 ES 模块与 fetch 加载资源，直接双击 `index.html`（file://）可能受限，请用任意静态服务器或离线端启动。

### 离线桌面端（Electron）
```powershell
cd desktop
npm install      # 已安装 node_modules 时跳过
npm start        # 开发运行
```
或直接双击 `desktop\dist\BUCEA-经纬-win32-x64\BUCEA-经纬.exe`（若已打包）。

## 三、工程结构（小功能分块，便于维护与二次开发）

```
LUBANBEI_Project/
├─ web/                        # 纯静态网站，在线与离线双端共用
│  ├─ index.html
│  ├─ css/style.css
│  ├─ js/
│  │  ├─ data/                # 数据层：改内容只改这里
│  │  │  ├─ appData.js        #   站点信息、音色配置、提示语
│  │  │  ├─ campusData.js     #   校园模型、控制点、全景、语音文案
│  │  │  ├─ instrumentData.js #   22 个部件文案与语音
│  │  │  ├─ stepsData.js      #   10 步流程与语音
│  │  │  └─ panoramaData.js   #   4 处全景热点
│  │  ├─ core/                # 核心层
│  │  │  ├─ utils.js          #   通用工具、轻提示、CSV 导出
│  │  │  ├─ geo.js            #   测量几何与误差仿真（极坐标法 + 三角高程）
│  │  │  ├─ store.js          #   localStorage 学习进度
│  │  │  └─ audio.js          #   全局语音讲解条
│  │  ├─ modules/             # 视图层：一页一文件
│  │  │  ├─ home.js  panorama.js  campus3d.js
│  │  │  ├─ instrument.js  steps.js  quiz.js  about.js
│  │  ├─ main.js              # hash 路由、导航、静音、错误兜底
│  │  └─ vendor/              # three.min.js r147 / OrbitControls / GLTFLoader
│  └─ assets/
│     ├─ panorama/            # 4 张 360° 全景
│     ├─ audio/               # 56 条本地 MP3 讲解（intro / parts / steps / pano / tips）
│     └─ img/refs/            # 实景参考图
├─ desktop/                   # Electron 离线封装（main.js 加载 ../web/index.html）
├─ ppt/                       # 路演 PPT（BUCEA-经纬_路演PPT.pptx）
├─ docs/                      # 研究报告、界面截图
├─ references/                # 校园公开资料参考图
└─ tools/                     # 维护脚本
   ├─ gen_audio.mjs           #   批量生成克隆语音（调用本地 VoiceStudio）
   ├─ cdp_probe.mjs           #   Edge 无头 + CDP 页面验证与截图
   └─ build_ppt.py            #   由截图自动生成路演 PPT
```

### 二次开发指引
- **改文案 / 加测试点 / 加部件 / 加步骤 / 加题**：只改 `web/js/data/*.js`，视图自动适配。
- **改配色**：`web/css/style.css` 顶部 CSS 变量。
- **换语音音色或重生成音频**：启动本地 VoiceStudio（默认 `http://127.0.0.1:3900`），执行 `node tools/gen_audio.mjs --only=parts|steps|pano|tips|intro [--force]`。
- **新增一个页面**：在 `js/modules/` 新建模块（导出 `mount/unmount`），在 `main.js` 路由表登记，并在 `index.html` 引入脚本。

## 四、测量原理（`web/js/core/geo.js`）

- 后视方位角：\(\alpha_{BS}=\operatorname{atan2}(\Delta E_{BS},\Delta N_{BS})\)
- 水平角：\(\beta=(\alpha_T-\alpha_{BS})+\varepsilon_\beta\)，\(\varepsilon_\beta\sim N(0,2'')\)
- 斜距：\(D=\sqrt{S^2+\Delta h^2}+N(0,2\,\text{mm})+1\,\text{ppm}\cdot D\)
- 平距与坐标：\(S=D\cos V\)，\(E=E_0+S\sin\alpha\)，\(N=N_0+S\cos\alpha\)
- 三角高程：\(\Delta h=D\sin V+i-v\)，\(H_T=H_{站}+\Delta h\)
- 较差检核：\(\delta=\sqrt{\Delta E^2+\Delta N^2}\)，\(\Delta H=H_{实测}-H_{真值}\)

## 五、语音讲解（4 种克隆音色）

| 音色 | 角色 | 使用位置 |
| --- | --- | --- |
| 大黑塔 | 校园导览 | 首页欢迎、全景讲解 |
| 阮·梅 | 实操教练 | 10 步实操流程 |
| 真理医生 | 仪器讲师 | 22 个部件讲解 |
| 银狼 | 测量助手 | 首页实用小贴士 |

全部 56 条语音由本地部署的 VoiceStudio（OmniVoice）生成，作为静态 MP3 随项目分发，运行时零外部请求、可离线播放。

## 六、声明

- 校园三维场景与全景图为依据公开地图、公开实景照片进行的艺术化仿真重建，仅用于教学演示；校园建筑与地名版权归北京建筑大学所有。
- Three.js（MIT License）已本地化于 `web/js/vendor/`。
- 讲解音色为 AI 语音克隆生成，角色名称仅作趣味化教学人设。