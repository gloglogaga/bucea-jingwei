/* ============================================================
 * 模块：首页
 * ============================================================ */
YZ.views = YZ.views || {};

YZ.views.home = (function () {
  const util = YZ.util;

  function progress() {
    const parts = (YZ.store.get('partsViewed', []) || []).length;
    const steps = (YZ.store.get('stepsDone', []) || []).length;
    const panos = (YZ.store.get('panoVisited', []) || []).length;
    const quiz = YZ.store.get('quizBest', null);
    return { parts: parts, steps: steps, panos: panos, quiz: quiz };
  }

  function mount(view) {
    const p = progress();
    view.innerHTML = `
      <section class="hero">
        <div class="hero-bg" style="background-image:url('assets/img/refs/campus_aerial.jpg')"></div>
        <div class="hero-shade"></div>
        <div class="hero-content">
          <div class="hero-tags">
            <span class="chip amber">第十四届“鲁班杯” · 科技发明制作 · 数理组</span>
            <span class="chip blue">纯软件仿真</span>
            <span class="chip green">在线 + 离线双端</span>
          </div>
          <h1>BUCEA-经纬<br/><em>测绘仪器虚拟仿真实训平台</em></h1>
          <p class="hero-lead">下雨、雾霾、场地受限，外业实习就练不了？我们把北京建筑大学大兴校区搬进浏览器：三维全景校园、可点击的全站仪、分步实操讲解与动态测量仿真，让学生不出门也能把仪器“摸熟、练会”。</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#/campus">进入三维校园测绘 →</a>
            <a class="btn btn-ghost" href="#/instrument">认识全站仪</a>
            <button class="btn btn-soft" id="btnIntroAudio">▶ 听讲解员欢迎词</button>
          </div>
        </div>
        <div class="hero-visual">
          <div class="hero-stat"><b>10</b><span>校园测试点</span></div>
          <div class="hero-stat"><b>22</b><span>可交互部件</span></div>
          <div class="hero-stat"><b>10</b><span>标准实操步骤</span></div>
          <div class="hero-stat"><b>4</b><span>360° 全景视角</span></div>
        </div>
      </section>

      <section class="home-section">
        <div class="section-title">
          <h2>四大实训模块</h2>
          <span>按“场景 → 仪器 → 操作 → 自测”的学习路径设计</span>
        </div>
        <div class="module-grid">
          <a class="module-card" href="#/campus" style="--glow:rgba(56,189,248,.30)">
            <div class="module-ico">🧭</div>
            <h3>校园测绘 · 三维全景</h3>
            <p>北建大大兴校区三维仿真场景 + 4 处 360° 全景漫游；10 个测试点支持架站、后视定向、照准棱镜、读数记录与坐标检核。</p>
            <span class="go">进入校园测绘 <span>→</span></span>
          </a>
          <a class="module-card" href="#/instrument" style="--glow:rgba(180,140,242,.30)">
            <div class="module-ico">🔭</div>
            <h3>全站仪认知 · 部件讲解</h3>
            <p>标准全站仪三维模型可 360° 近距离查看，22 个部件点击即讲，文字 + 克隆音色语音同步呈现，支持“找部件”自测。</p>
            <span class="go">探索全站仪 <span>→</span></span>
          </a>
          <a class="module-card" href="#/steps" style="--glow:rgba(45,212,191,.30)">
            <div class="module-ico">🎯</div>
            <h3>实操训练 · 对中整平</h3>
            <p>按 10 步标准流程学习安置、对中、粗平、精平、瞄准、定向与测量；内置“对中调整”和“脚螺旋整平”互动练习。</p>
            <span class="go">开始实操训练 <span>→</span></span>
          </a>
          <a class="module-card" href="#/quiz" style="--glow:rgba(251,191,36,.30)">
            <div class="module-ico">📝</div>
            <h3>知识自测 · 巩固检验</h3>
            <p>7 道紧贴实训要点的选择题，即时判分与解析，检验部件功能、整平口诀与操作流程是否真正掌握。</p>
            <span class="go">开始自测 <span>→</span></span>
          </a>
        </div>
      </section>

      <section class="home-section">
        <div class="section-title">
          <h2>设计思路与使用流程</h2>
          <span>面向测绘工程、导航工程等专业的外业实习前置训练</span>
        </div>
        <div class="value-grid">
          <div class="panel value-list">
            <div class="value-item">
              <h4>① 真实痛点</h4>
              <p>北京秋季多雨、冬季寒冷，传统光学仪器又怕雨怕尘，测绘外业实习常因天气中断，仪器数量有限也导致“上手时间短”。</p>
            </div>
            <div class="value-item">
              <h4>② 纯软件方案</h4>
              <p>无需真机与场地，浏览器即可完成“认仪器 — 学步骤 — 练操作 — 做测量”，支持离线本地运行，不依赖网络。</p>
            </div>
            <div class="value-item">
              <h4>③ 三维 + 全景</h4>
              <p>Three.js 实时三维场景与 360° 全景相结合，自由切换观察视角；校园地标与测试点一一对应，临场感强。</p>
            </div>
            <div class="value-item">
              <h4>④ 语音克隆讲解</h4>
              <p>基于本地 VoiceStudio（OmniVoice）克隆 4 种讲解音色，分别负责导览、部件、步骤与提示，讲解更生动。</p>
            </div>
          </div>
          <div class="panel flow-panel">
            <div class="flow-step"><span class="flow-num">1</span><div><b>选择测站点与后视点</b><span>在三维校园中选测试点架设仪器，并选定后视方向完成定向。</span></div></div>
            <div class="flow-step"><span class="flow-num">2</span><div><b>照准棱镜目标</b><span>进入测站视角，拖动环视校园，点击棱镜标记自动照准。</span></div></div>
            <div class="flow-step"><span class="flow-num">3</span><div><b>读取观测值</b><span>获取水平角、竖直角、斜距并换算平距、高差。</span></div></div>
            <div class="flow-step"><span class="flow-num">4</span><div><b>极坐标法坐标检核</b><span>自动反算目标坐标并与真值对比，显示毫米级差值与限差判断。</span></div></div>
            <div class="flow-step"><span class="flow-num">5</span><div><b>导出观测手簿</b><span>一键导出 CSV，可用于课堂作业与实训报告。</span></div></div>
          </div>
        </div>
      </section>

      <section class="home-section">
        <div class="panel" style="padding:16px 20px;display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;">
          <div>
            <div class="eyebrow">学习进度</div>
            <div style="margin-top:6px;font-size:14px;color:var(--text-2)">
              已认知部件 <b class="mono" style="color:#7dd3fc">${p.parts}/22</b>　·　
              已完成步骤 <b class="mono" style="color:#5eead4">${p.steps}/10</b>　·　
              已浏览全景 <b class="mono" style="color:#fcd34d">${p.panos}/4</b>　·　
              自测最佳 <b class="mono" style="color:#f9a8d4">${p.quiz === null ? '—' : p.quiz + '%'}</b>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <a class="btn btn-sm btn-ghost" href="#/instrument">继续认知</a>
            <a class="btn btn-sm btn-ghost" href="#/steps">继续实操</a>
            <a class="btn btn-sm btn-ghost" href="#/campus">继续测量</a>
          </div>
        </div>
      </section>
    `;
    const btn = view.querySelector('#btnIntroAudio');
    btn.addEventListener('click', function () {
      YZ.audio.speak({
        src: 'assets/audio/intro.mp3',
        voice: 'herta',
        text: '欢迎来到BUCEA-经纬，测绘仪器虚拟仿真实训平台。我是大黑塔，今天就由我带你逛逛咱们北建大的仿真校园，一起把全站仪练明白。'
      });
    });
  }

  function unmount() { YZ.audio.stop(true); }
  return { mount: mount, unmount: unmount };
})();