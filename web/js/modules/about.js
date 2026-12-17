/* ============================================================
 * 模块：关于项目
 * ============================================================ */
YZ.views = YZ.views || {};

YZ.views.about = (function () {
  function mount(view) {
    const voices = YZ.data.voices;
    const vkeys = Object.keys(voices);
    view.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">ABOUT · 关于项目</div>
          <h1>BUCEA-经纬 <small>测绘仪器虚拟仿真实训平台 · v1.0.0</small></h1>
          <p>第十四届“鲁班杯”大学生创新竞赛 · 主体赛 · 科技发明制作 · 数理组　|　北京建筑大学 测绘与城市空间信息学院</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <span class="chip green">纯软件仿真</span>
          <span class="chip blue">在线 + 离线双端</span>
          <span class="chip amber">开源可二次开发</span>
        </div>
      </div>

      <div class="about-grid">
        <div class="panel about-card">
          <h2>🧭 项目背景与痛点</h2>
          <p>测绘工程、导航工程等专业的《测量学》课程离不开外业实习：全站仪的对中、整平、瞄准、定向和测量都需要学生亲手反复练习。但北京秋季多雨、冬季寒冷，光学仪器又怕雨怕尘，外业实习常因天气或场地限制被迫中断；同时实训仪器数量有限，“排队等仪器”让每位学生的有效上手时间被大幅压缩。</p>
          <p>“BUCEA-经纬”用<strong>纯软件仿真</strong>给出了一条低成本解决路径：把北京建筑大学大兴校区的三维场景搬进浏览器，把标准全站仪做成可 360° 近看、可点击讲解的交互模型，把标准操作流程拆成 10 步实操训练，并基于真实的测量学公式（极坐标法 + 三角高程）实现带误差模拟的动态测量。</p>

          <h2>✨ 核心功能</h2>
          <ul>
            <li><b>三维校园 · 全景漫游</b>：依据公开校园地图与实景资料艺术化重建大兴校区三维场景（图书馆、明湖、基础楼·小鸟巢、体育馆、学院楼 F 座等），另有 4 处 360° 全景视角可自由环视。</li>
            <li><b>10 个测试点动态测量</b>：任选测站点与后视点架站，进入测站视角拖动环视，点击棱镜自动照准并“测量”，获得水平角、竖直角、斜距、平距、高差与坐标，自动与真值比对并导出 CSV 观测手簿。</li>
            <li><b>全站仪认知</b>：程序化三维全站仪模型，22 个部件热点逐一讲解（望远镜、照准部、显示操作、安平基座、电源附件五大系统）。</li>
            <li><b>实操训练</b>：10 步标准流程讲解，并内置“激光对中”“脚螺旋整平（左手拇指法则）”两个互动小游戏。</li>
            <li><b>知识自测</b>：7 道紧贴实训要点的单选题，即时判分、解析与错题回顾。</li>
          </ul>

          <h2>🏗 技术架构</h2>
          <p>整体采用“<b>无构建工具的原生多文件静态工程</b>”：数据层（<code>js/data</code>）、核心层（<code>js/core</code>：几何计算、本地存储、语音播放）、视图层（<code>js/modules</code>）三层解耦，每个功能一个独立文件，便于后续维护与二次开发。</p>
          <div class="tech-tags">
            <span class="chip blue">HTML5 / CSS3</span>
            <span class="chip blue">原生 JavaScript（无框架）</span>
            <span class="chip blue">Three.js r147</span>
            <span class="chip blue">Canvas 2D</span>
            <span class="chip blue">Web Audio / HTMLAudio</span>
            <span class="chip green">Electron 离线桌面端</span>
            <span class="chip amber">GitHub Pages 在线发布</span>
            <span class="chip pink">VoiceStudio 语音克隆</span>
          </div>
          <ul style="margin-top:12px">
            <li><b>测量模型</b>：由测站—后视方位角与水平角推算目标方位，水平角加 ±σ（2″）正交方向噪声，斜距加固定误差 ±2 mm 与比例误差 1 ppm，再由三角高程公式计算高差。</li>
            <li><b>坐标系统</b>：局部独立平面坐标系（N 向北、E 向东，单位 m），高程基准 45 m 左右，全部为教学仿真数据。</li>
            <li><b>语音讲解</b>：全部讲解音频在本地用开源 VoiceStudio（OmniVoice 引擎）基于参考音频克隆生成，以 MP3 静态文件随项目分发，运行时不依赖任何在线服务。</li>
          </ul>
        </div>

        <div style="display:flex;flex-direction:column;gap:16px">
          <div class="panel about-card">
            <h2>🎙 讲解员音色（本地克隆）</h2>
            <p style="font-size:13px;color:var(--muted)">四种音色分别承担不同讲解任务，由 VoiceStudio 本地推理生成。</p>
            ${vkeys.map(function (k) {
              const v = voices[k];
              return `<div class="credit-voice">
                <div class="avatar" style="background:linear-gradient(135deg, ${v.color}, #0f172a)">${v.name.slice(0, 1)}</div>
                <div><b>${v.name} · ${v.role}</b><span>${v.desc}</span></div>
              </div>`;
            }).join('')}
          </div>

          <div class="panel about-card">
            <h2>📦 工程结构</h2>
            <pre style="margin:0;font-family:var(--mono);font-size:12px;line-height:1.7;color:var(--text-2);white-space:pre-wrap">LUBANBEI_Project/
├─ web/                在线网页（GitHub Pages 根目录）
│  ├─ index.html
│  ├─ css/style.css
│  ├─ js/
│  │  ├─ data/         数据层：部件、步骤、全景、校园、音色
│  │  ├─ core/         核心层：几何测量、存储、语音
│  │  ├─ modules/      视图层：home / campus / instrument / steps / quiz / about ...
│  │  ├─ vendor/       Three.js r147 等本地依赖
│  │  └─ main.js       路由与全局交互
│  └─ assets/          全景图、参考实景图、讲解音频
├─ desktop/            离线桌面封装（Electron）
├─ docs/               研究报告、路演稿
├─ ppt/                路演 PPT
├─ references/         校园公开实景资料
└─ tools/              音频批量生成、资源处理脚本</pre>
          </div>

          <div class="panel about-card">
            <h2>⚠️ 声明与致谢</h2>
            <ul>
              <li>三维校园与 360° 全景依据公开校园地图、实景照片进行艺术化重建，仅用于教学仿真演示，不代表实测精度，不作为实景测量依据。</li>
              <li>校园建筑布局与参数为教学简化值，控制点坐标与高程为仿真数据。</li>
              <li>讲解音色基于本地 VoiceStudio（OmniVoice）克隆生成，仅供本项目教学演示使用。</li>
              <li>Three.js 遵循 MIT 许可；图标采用系统 Emoji 与内联 SVG，无外部字体依赖。</li>
            </ul>
          </div>
        </div>
      </div>
    `;
  }
  function unmount() { YZ.audio.stop(true); }
  return { mount: mount, unmount: unmount };
})();