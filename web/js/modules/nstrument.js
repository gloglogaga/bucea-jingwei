/* ============================================================
 * 模块：全站仪认知（Three.js 程序化三维模型 + 22 个部件热点）
 * 讲解员：真理医生（克隆音色）
 * ============================================================ */
YZ.views = YZ.views || {};

YZ.views.instrument = (function () {
  const util = YZ.util;
  const parts = YZ.data.instrumentParts;
  const groups = YZ.data.instrumentGroups;
  let current = null;

  function mount(view) {
    current = mountInner(view);
    return current;
  }

  function mountInner(view) {
    let disposed = false, raf = null;
    let renderer, scene, camera, controls, container, wrap, pinLayer;
    let instrumentGroup, anchors = {}, partMeshes = {};
    let pins = [];
    let selectedId = null, viewed = YZ.store.get('partsViewed', []) || [];
    let camTween = null, flyTo = null;
    let clock;

    view.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">TOTAL STATION · 仪器认知</div>
          <h1>标准全站仪 · 近距离认知 <small>点击部件，听讲师讲解功能与正确用法</small></h1>
          <p>三维模型支持 360° 旋转、缩放与预设视角切换；22 个部件覆盖望远镜、照准部、显示操作、安平基座与电源附件五大系统。</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <span class="chip blue">22 个部件</span>
          <span class="chip pink">音色：真理医生</span>
          <span class="chip green" id="viewedChip">已认知 ${viewed.length}/22</span>
        </div>
      </div>
      <div class="workbench">
        <aside class="panel side-panel">
          <div class="panel-head"><h3>部件目录</h3><span class="chip blue">点击定位</span></div>
          <div class="side-scroll" id="partList"></div>
        </aside>
        <section class="stage-panel">
          <div class="stage-canvas-wrap studio-bg" id="insWrap" style="min-height:620px;background:radial-gradient(650px 420px at 50% 22%, rgba(56,120,190,.30), transparent 70%), linear-gradient(180deg,#071120,#050a13)">
            <div id="insCanvas" style="position:absolute;inset:0"></div>
            <div id="pinLayer" style="position:absolute;inset:0;overflow:hidden;pointer-events:none"></div>
            <div class="stage-overlay-top">
              <div class="hud-pill" id="insHint">🖱️ 左键拖动旋转 · 滚轮缩放 · 右键平移</div>
              <div class="tool-group">
                <button class="tool-btn" id="btnTurntable">自动旋转</button>
                <button class="tool-btn" id="btnHotToggle">隐藏编号</button>
              </div>
            </div>
            <div class="preset-bar" id="presetBar">
              <button data-preset="overview" class="active">全景</button>
              <button data-preset="telescope">望远镜</button>
              <button data-preset="panel">显示面板</button>
              <button data-preset="base">基座脚螺旋</button>
              <button data-preset="tripod">三脚架</button>
            </div>
            <div class="part-detail" id="partDetail"></div>
          </div>
        </section>
      </div>
    `;
    container = view.querySelector('#insCanvas');
    wrap = view.querySelector('#insWrap');
    pinLayer = view.querySelector('#pinLayer');

    initThree();
    renderList();
    bindUI();
    animate();

    /* ================= 场景 ================= */
    function initThree() {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputEncoding = THREE.sRGBEncoding;
      container.appendChild(renderer.domElement);
      container.style.cursor = 'grab';

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(38, 1, 0.05, 60);
      camera.position.set(1.15, 2.06, 2.5);
      clock = new THREE.Clock();

      scene.add(new THREE.HemisphereLight(0xe6f2ff, 0x18222f, 1.0));
      const key = new THREE.DirectionalLight(0xffffff, 1.55); key.position.set(2.2, 3.2, 2.6); scene.add(key);
      const rim = new THREE.DirectionalLight(0x4fc3ff, 1.1); rim.position.set(-2.4, 2.2, -2.2); scene.add(rim);
      const warm = new THREE.DirectionalLight(0xffc98a, 0.55); warm.position.set(-1.2, 1.0, 2.2); scene.add(warm);

      // 地面展台
      const floor = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.65, 0.05, 64), new THREE.MeshStandardMaterial({ color: 0x0c1a2b, roughness: 0.55, metalness: 0.45 }));
      floor.position.y = -0.035; scene.add(floor);
      for (let i = 1; i <= 3; i++) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(i * 0.42, i * 0.42 + 0.006, 72), new THREE.MeshBasicMaterial({ color: 0x2f7fb8, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
        ring.rotation.x = -Math.PI / 2; ring.position.y = -0.008; scene.add(ring);
      }
      const glowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.55, 48), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.09 }));
      glowDisc.rotation.x = -Math.PI / 2; glowDisc.position.y = -0.006; scene.add(glowDisc);

      buildModel();

      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 1.34, 0);
      controls.enableDamping = true; controls.dampingFactor = 0.08;
      controls.minDistance = 0.45; controls.maxDistance = 5.5;
      controls.maxPolarAngle = Math.PI * 0.62;
      controls.autoRotateSpeed = 1.2;
      controls.update();

      resize();
      window.addEventListener('resize', resize);
    }

    function resize() {
      const w = wrap.clientWidth || 800, h = wrap.clientHeight || 600;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
      camera.aspect = w / h; camera.updateProjectionMatrix();
    }

    function mat(color, opts) {
      opts = opts || {};
      return new THREE.MeshStandardMaterial({
        color: color, roughness: opts.rough === undefined ? 0.55 : opts.rough,
        metalness: opts.metal === undefined ? 0.25 : opts.metal,
        emissive: opts.emissive || 0x000000, emissiveIntensity: opts.ei || 1,
        transparent: !!opts.transparent, opacity: opts.opacity === undefined ? 1 : opts.opacity, side: opts.side || THREE.FrontSide
      });
    }

    function addPartMesh(id, mesh, parent) {
      (partMeshes[id] = partMeshes[id] || []).push(mesh);
      (parent || instrumentGroup).add(mesh);
      return mesh;
    }

    function addAnchor(id, x, y, z, parent) {
      const o = new THREE.Object3D(); o.position.set(x, y, z);
      (parent || instrumentGroup).add(o);
      anchors[id] = o; return o;
    }

    function cylinder(rTop, rBot, h, color, opts) {
      return new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, opts && opts.seg || 28), mat(color, opts));
    }

    function canvasTexture(w, h, draw) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h);
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
    }

    function buildModel() {
      const GREY_D = 0x2f353c, GREY_M = 0x6c757f, WHITE = 0xe9ecec, ACCENT = 0xf2a33c, DARK = 0x1d2228;
      instrumentGroup = new THREE.Group();
      scene.add(instrumentGroup);

      /* ---- 三脚架 ---- */
      const tripod = new THREE.Group();
      const hubY = 1.30;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.09, 0.055, 28), mat(0x40474f, { metal: 0.5, rough: 0.4 }));
      hub.position.y = hubY; tripod.add(hub);
      addPartMesh('tripod', hub, tripod);
      const legMat = mat(0xc79e68, { rough: 0.62, metal: 0.08 });
      const footMat = mat(0x8e97a2, { metal: 0.6, rough: 0.35 });
      for (let i = 0; i < 3; i++) {
        const a = i * Math.PI * 2 / 3 + Math.PI / 6;
        const top = new THREE.Vector3(Math.cos(a) * 0.06, hubY - 0.03, Math.sin(a) * 0.06);
        const foot = new THREE.Vector3(Math.cos(a) * 0.82, 0.03, Math.sin(a) * 0.82);
        const dir = foot.clone().sub(top), len = dir.length();
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.045, len, 0.032), legMat);
        leg.position.copy(top).add(foot).multiplyScalar(0.5);
        leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
        addPartMesh('tripod', leg, tripod);
        // 伸缩腿下节
        const lower = new THREE.Mesh(new THREE.BoxGeometry(0.036, len * 0.45, 0.026), mat(0xd9b27a, { rough: 0.6, metal: 0.1 }));
        const mid = top.clone().lerp(foot, 0.72);
        lower.position.copy(mid); lower.quaternion.copy(leg.quaternion);
        addPartMesh('tripod', lower, tripod);
        // 脚垫
        const f = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.06, 12), footMat);
        f.position.copy(foot).setY(0.03); tripod.add(f);
        // 锁紧扳扣
        const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.06), mat(ACCENT, { rough: 0.45 }));
        clamp.position.copy(top.clone().lerp(foot, 0.5)); clamp.quaternion.copy(leg.quaternion);
        tripod.add(clamp);
      }
      // 三脚架中心连接螺旋
      const cScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.09, 16), mat(0xaab2bb, { metal: 0.7, rough: 0.3 }));
      cScrew.position.y = hubY - 0.07; tripod.add(cScrew);
      scene.add(tripod);
      addAnchor('tripod', 0.52, 0.52, 0.30, tripod);

      /* ---- 基座 Tribrach ---- */
      instrumentGroup.position.set(0, hubY + 0.035, 0);
      const tribrach = cylinder(0.088, 0.092, 0.048, GREY_D, { metal: 0.45, rough: 0.42, seg: 36 });
      tribrach.position.y = 0.024;
      addPartMesh('tribrach', tribrach);
      // 脚螺旋 ×3
      for (let i = 0; i < 3; i++) {
        const a = i * Math.PI * 2 / 3 + Math.PI / 2;
        const fs = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.028, 16), mat(0xd7b25a, { metal: 0.5, rough: 0.35 }));
        fs.position.set(Math.cos(a) * 0.072, 0.002, Math.sin(a) * 0.072);
        addPartMesh('footscrew', fs);
      }
      addAnchor('footscrew', 0.075, 0.005, 0.06);
      // 基座锁紧钮
      const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.034, 12), mat(0xbf7f3a, { metal: 0.4, rough: 0.4 }));
      lock.rotation.z = Math.PI / 2; lock.position.set(0.098, 0.026, 0.02);
      addPartMesh('lock', lock);
      addAnchor('lock', 0.118, 0.03, 0.02);
      // 激光对点器（底部）
      const plum = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 16), mat(0x3a0d12, { emissive: 0xff2a3a, ei: 0.9, rough: 0.2 }));
      plum.position.set(0, -0.004, 0); addPartMesh('plummet', plum);
      const laserDot = new THREE.Mesh(new THREE.CircleGeometry(0.018, 16), new THREE.MeshBasicMaterial({ color: 0xff3344 }));
      laserDot.rotation.x = -Math.PI / 2; laserDot.position.set(0, -0.086, 0); addPartMesh('plummet', laserDot);
      const laserLine = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.08, 6), new THREE.MeshBasicMaterial({ color: 0xff4455, transparent: true, opacity: 0.55 }));
      laserLine.position.set(0, -0.045, 0); addPartMesh('plummet', laserLine);
      // 中心连接螺旋（下）
      const cs2 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 16), mat(0x9aa3ad, { metal: 0.6, rough: 0.3 }));
      cs2.position.y = -0.018; instrumentGroup.add(cs2);

      /* ---- 照准部底座 ---- */
      const alBase = cylinder(0.086, 0.09, 0.055, 0xdadfe2, { rough: 0.45, metal: 0.3, seg: 36 });
      alBase.position.y = 0.075;
      addPartMesh('alidade', alBase);
      addAnchor('alidade', 0.075, 0.075, 0.05);

      // 水平制动 / 微动螺旋（右侧）
      const hclamp = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.038, 16), mat(0x33393f, { rough: 0.45, metal: 0.4 }));
      hclamp.rotation.z = Math.PI / 2; hclamp.position.set(0.108, 0.07, 0.032);
      addPartMesh('hclamp', hclamp); addAnchor('hclamp', 0.132, 0.07, 0.032);
      const htang = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.032, 16), mat(0xb9c0c8, { rough: 0.35, metal: 0.6 }));
      htang.rotation.z = Math.PI / 2; htang.position.set(0.108, 0.07, -0.022);
      addPartMesh('htangent', htang); addAnchor('htangent', 0.13, 0.07, -0.022);

      /* ---- 仪器主体 ---- */
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.14, 0.115), mat(WHITE, { rough: 0.42, metal: 0.18 }));
      body.position.y = 0.175; body.geometry.translate(0, 0, 0);
      addPartMesh('alidade', body);
      // 主体上下装饰线
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.012, 0.118), mat(ACCENT, { rough: 0.4, metal: 0.2 }));
      trim.position.y = 0.108; instrumentGroup.add(trim);
      // 左右支架
      const stdMat = mat(0xe3e7e9, { rough: 0.4, metal: 0.22 });
      [-1, 1].forEach(function (s) {
        const std = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.19, 0.082), stdMat);
        std.position.set(s * 0.082, 0.3, 0); instrumentGroup.add(std);
      });

      // 提柄
      const handleGeo = new THREE.TorusGeometry(0.088, 0.013, 12, 36, Math.PI);
      const handle = new THREE.Mesh(handleGeo, mat(0x3a4047, { rough: 0.5, metal: 0.35 }));
      handle.rotation.y = Math.PI / 2; handle.position.set(0, 0.395, 0);
      addPartMesh('handle', handle);
      addAnchor('handle', 0, 0.49, 0);

      /* ---- 望远镜 ---- */
      const tAxisY = 0.315;
      const tGroupY = tAxisY;
      // 望远镜镜筒
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.30, 28), mat(0xeef1f2, { rough: 0.35, metal: 0.3 }));
      tube.rotation.x = Math.PI / 2; tube.position.set(0, tGroupY, -0.045);
      addPartMesh('telescope', tube);
      // 物镜前端环 + 镜片
      const objRing = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.03, 28), mat(GREY_D, { rough: 0.4, metal: 0.5 }));
      objRing.rotation.x = Math.PI / 2; objRing.position.set(0, tGroupY, -0.205); addPartMesh('objective', objRing);
      const objGlass = new THREE.Mesh(new THREE.CircleGeometry(0.035, 28), new THREE.MeshStandardMaterial({ color: 0x1b4d78, roughness: 0.08, metalness: 0.85, emissive: 0x0d2c4a, emissiveIntensity: 0.6 }));
      objGlass.position.set(0, tGroupY, -0.221); objGlass.rotation.y = Math.PI; addPartMesh('objective', objGlass);
      addAnchor('objective', 0, tGroupY, -0.24);
      // 目镜
      const eyeOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.03, 24), mat(0x2a2f34, { rough: 0.7, metal: 0.1 }));
      eyeOuter.rotation.x = Math.PI / 2; eyeOuter.position.set(0, tGroupY, 0.112); addPartMesh('eyepiece', eyeOuter);
      const diopter = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.04, 24), mat(0x40474e, { rough: 0.55, metal: 0.3 }));
      diopter.rotation.x = Math.PI / 2; diopter.position.set(0, tGroupY, 0.085); addPartMesh('eyepiece', diopter);
      const eyeRubber = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.007, 10, 24), mat(0x15181b, { rough: 0.9, metal: 0 }));
      eyeRubber.position.set(0, tGroupY, 0.128); addPartMesh('eyepiece', eyeRubber);
      addAnchor('eyepiece', 0, tGroupY, 0.15);
      // 调焦手轮
      const focus = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.03, 20), mat(0x343a41, { rough: 0.5, metal: 0.35 }));
      focus.rotation.z = Math.PI / 2; focus.position.set(0.104, tGroupY, -0.03); addPartMesh('focus', focus);
      addAnchor('focus', 0.13, tGroupY, -0.03);
      // 粗瞄准器
      const sight = new THREE.Group();
      const sBase = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.012, 0.07), mat(GREY_D, { rough: 0.5, metal: 0.4 }));
      sight.add(sBase);
      [-1, 1].forEach(function (s) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.028, 0.008), mat(GREY_D, { rough: 0.5, metal: 0.4 }));
        p.position.set(s * 0.008, 0.018, -0.02); sight.add(p);
      });
      sight.position.set(0, tGroupY + 0.048, -0.16);
      addPartMesh('sight', sight);
      addAnchor('sight', 0, tGroupY + 0.07, -0.18);
      addAnchor('telescope', 0.02, tGroupY + 0.02, -0.1);

      // 竖直制动 / 微动（左侧）
      const vclamp = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 18), mat(0x33393f, { rough: 0.45, metal: 0.4 }));
      vclamp.rotation.z = Math.PI / 2; vclamp.position.set(-0.11, tGroupY, 0.02); addPartMesh('vclamp', vclamp);
      addAnchor('vclamp', -0.14, tGroupY + 0.02, 0.02);
      const vtang = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.034, 18), mat(0xb9c0c8, { rough: 0.35, metal: 0.6 }));
      vtang.rotation.z = Math.PI / 2; vtang.position.set(-0.11, tGroupY, -0.028); addPartMesh('vtangent', vtang);
      addAnchor('vtangent', -0.14, tGroupY - 0.02, -0.028);

      /* ---- 显示面板与键盘（+z 面） ---- */
      const panelTex = canvasTexture(320, 400, function (g, w, h) {
        g.fillStyle = '#242a30'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#3a424b'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
        // 屏幕
        g.fillStyle = '#0a2231'; g.fillRect(18, 18, w - 36, 168);
        g.strokeStyle = '#1f6f96'; g.lineWidth = 3; g.strokeRect(18, 18, w - 36, 168);
        g.fillStyle = '#7ee7fb'; g.font = 'bold 26px Consolas, monospace';
        g.fillText('HR 125°42′18″', 30, 62);
        g.fillText('HD  86.352 m', 30, 100);
        g.fillText('VA  89°15′02″', 30, 138);
        g.fillStyle = '#fcd34d'; g.font = '16px Consolas, monospace';
        g.fillText('STN:K5  BS:K1   PRISM:0', 30, 168);
        // 按键区
        const rows = [
          ['F1', 'F2', 'F3', 'F4'],
          ['7', '8', '9', 'ESC'],
          ['4', '5', '6', '◀'],
          ['1', '2', '3', '▶'],
          ['0', '.', '±', 'ENT']
        ];
        const bx = 22, by = 204, bw = (w - 44) / 4 - 6, bh = 30;
        rows.forEach(function (row, r) {
          row.forEach(function (label, c) {
            const x = bx + c * (bw + 8), y = by + r * (bh + 8);
            g.fillStyle = (r === 0) ? '#3a6f8f' : (label === 'ENT' ? '#1f8a70' : '#3b434c');
            g.beginPath(); g.roundRect ? g.roundRect(x, y, bw, bh, 6) : g.rect(x, y, bw, bh); g.fill();
            g.fillStyle = '#e6eef6'; g.font = 'bold 16px Consolas, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillText(label, x + bw / 2, y + bh / 2 + 1);
          });
        });
        g.textAlign = 'left';
        g.fillStyle = '#8fa3b5'; g.font = '14px sans-serif';
        g.fillText('全站仪 · 中文显示', 22, 388);
      });
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.102, 0.127), new THREE.MeshBasicMaterial({ map: panelTex }));
      panel.position.set(0, 0.172, 0.0592); instrumentGroup.add(panel);
      addPartMesh('display', panel);
      addPartMesh('keypad', panel);
      addAnchor('display', 0.03, 0.205, 0.062);
      addAnchor('keypad', -0.03, 0.125, 0.062);

      // 圆水准器
      const bubbleTex = canvasTexture(64, 64, function (g, w, h) {
        g.fillStyle = '#d9e6e3'; g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#2f8f6a'; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = '#2f8f6a'; g.lineWidth = 2; g.beginPath(); g.arc(32, 32, 11, 0, Math.PI * 2); g.stroke();
        g.fillStyle = '#38c08b'; g.beginPath(); g.arc(38, 27, 7, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(36, 25, 2, 0, Math.PI * 2); g.fill();
      });
      const cBubble = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.012, 20), new THREE.MeshStandardMaterial({ map: bubbleTex, roughness: 0.25, metalness: 0.1 }));
      cBubble.position.set(-0.05, 0.252, 0.045); addPartMesh('circular', cBubble);
      addAnchor('circular', -0.05, 0.275, 0.045);
      // 管水准器
      const pBubble = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.055, 16), mat(0xbfe6d8, { rough: 0.15, metal: 0.15, emissive: 0x2a8a6a, ei: 0.35 }));
      pBubble.rotation.z = Math.PI / 2; pBubble.position.set(0.032, 0.252, 0.045); addPartMesh('plate', pBubble);
      addAnchor('plate', 0.032, 0.275, 0.045);

      /* ---- 电池 / 接口 ---- */
      const battery = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.075, 0.068), mat(0x2e343a, { rough: 0.6, metal: 0.25 }));
      battery.position.set(-0.098, 0.135, -0.02); instrumentGroup.add(battery);
      const batLatch = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.016, 0.03), mat(ACCENT, { rough: 0.4 }));
      batLatch.position.set(-0.115, 0.16, -0.02); instrumentGroup.add(batLatch);
      addPartMesh('battery', battery); addPartMesh('battery', batLatch);
      addAnchor('battery', -0.125, 0.15, -0.02);

      const ports = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.026, 0.008), mat(0x1b1f24, { rough: 0.7, metal: 0.1 }));
      ports.position.set(0.03, 0.14, -0.0605); instrumentGroup.add(ports);
      addPartMesh('ports', ports);
      addAnchor('ports', 0.03, 0.14, -0.075);
    }

    /* ================= 热点 & 列表 ================= */
    function renderList() {
      const list = view.querySelector('#partList');
      let html = '';
      groups.forEach(function (g) {
        html += `<div class="group-title"><i style="background:${g.color}"></i>${g.name}</div>`;
        parts.filter(function (p) { return p.group === g.id; }).forEach(function (p) {
          html += `<div class="part-item" data-id="${p.id}">
            <span class="part-no">${p.no}</span>
            <div><b>${p.name}</b><span>${p.en}</span></div>
            ${viewed.indexOf(p.id) !== -1 ? '<span class="viewed">✓</span>' : ''}
          </div>`;
        });
      });
      list.innerHTML = html;
      list.querySelectorAll('.part-item').forEach(function (el) {
        el.addEventListener('click', function () { selectPart(el.dataset.id); });
      });
    }

    function buildPins() {
      pinLayer.innerHTML = '';
      pins = parts.map(function (p) {
        const el = document.createElement('div');
        el.className = 'hotspot' + (viewed.indexOf(p.id) !== -1 ? ' viewed' : '') + (selectedId === p.id ? ' active' : '');
        el.textContent = p.no;
        el.title = p.name;
        el.addEventListener('click', function (e) { e.stopPropagation(); selectPart(p.id); });
        pinLayer.appendChild(el);
        return { el: el, part: p };
      });
    }

    function selectPart(id, opts) {
      opts = opts || {};
      selectedId = id;
      const p = parts.find(function (x) { return x.id === id; });
      if (!p) return;
      // 高亮模型部件
      Object.keys(partMeshes).forEach(function (k) {
        partMeshes[k].forEach(function (mesh) {
          if (!mesh.material || !mesh.material.emissive) return;
          if (mesh.userData.origEmissive === undefined) mesh.userData.origEmissive = mesh.material.emissive.getHex();
          if (k === id) { mesh.material.emissive.setHex(0x1b6f9c); mesh.material.emissiveIntensity = 0.9; }
          else { mesh.material.emissive.setHex(mesh.userData.origEmissive); mesh.material.emissiveIntensity = 1; }
        });
      });
      // 列表与针脚状态
      view.querySelectorAll('.part-item').forEach(function (el) { el.classList.toggle('active', el.dataset.id === id); });
      if (!pins.length) buildPins();
      pins.forEach(function (o) { o.el.classList.toggle('active', o.part.id === id); });
      // 已查看进度
      if (viewed.indexOf(id) === -1) {
        viewed.push(id); YZ.store.set('partsViewed', viewed);
        view.querySelector('#viewedChip').textContent = '已认知 ' + viewed.length + '/22';
        const item = view.querySelector('.part-item[data-id="' + id + '"]');
        if (item && !item.querySelector('.viewed')) { const sp = document.createElement('span'); sp.className = 'viewed'; sp.textContent = '✓'; item.appendChild(sp); }
        if (pins.length) { const po = pins.find(function (o) { return o.part.id === id; }); if (po) po.el.classList.add('viewed'); }
      }
      // 详情卡
      const detail = view.querySelector('#partDetail');
      detail.innerHTML = `
        <div class="pd-head">
          <div><span class="chip blue">${p.no} / 22 · ${(groups.find(function (g) { return g.id === p.group; }) || {}).name || ''}</span>
            <h3 style="margin-top:8px">${p.name}</h3><div class="en">${p.en}</div></div>
          <button class="btn btn-xs btn-soft" data-close-detail>✕</button>
        </div>
        <div class="pd-sec"><h5>功能作用</h5><p>${p.func}</p></div>
        <div class="pd-sec"><h5>正确使用 / 注意事项</h5><p>${p.usage}</p></div>
        <div class="pd-audio">🎙️ “${p.narration}”</div>
        <div class="pd-actions">
          <button class="btn btn-sm btn-primary" id="btnPartAudio">▶ 听讲解（真理医生）</button>
          <button class="btn btn-sm btn-soft" id="btnPartCut">特写定位</button>
        </div>`;
      detail.classList.add('show');
      detail.querySelector('[data-close-detail]').addEventListener('click', function () { detail.classList.remove('show'); clearHighlight(); });
      detail.querySelector('#btnPartAudio').addEventListener('click', function () {
        YZ.audio.speak({ src: p.audio, voice: 'ratio', text: p.narration });
      });
      detail.querySelector('#btnPartCut').addEventListener('click', function () { focusPart(id); });
      if (opts.autoAudio) YZ.audio.speak({ src: p.audio, voice: 'ratio', text: p.narration });
    }

    function clearHighlight() {
      selectedId = null;
      Object.keys(partMeshes).forEach(function (k) {
        partMeshes[k].forEach(function (mesh) {
          if (mesh.userData.origEmissive !== undefined) { mesh.material.emissive.setHex(mesh.userData.origEmissive); mesh.material.emissiveIntensity = 1; }
        });
      });
      view.querySelectorAll('.part-item').forEach(function (el) { el.classList.remove('active'); });
      pins.forEach(function (o) { o.el.classList.remove('active'); });
    }

    /* ================= 相机控制 ================= */
    const presets = {
      overview: { pos: [1.15, 2.06, 2.5], target: [0, 1.34, 0] },
      telescope: { pos: [0.62, 1.80, 1.32], target: [0, 1.56, 0.0] },
      panel: { pos: [0.0, 1.58, 0.98], target: [0, 1.48, 0.05] },
      base: { pos: [0.62, 1.42, 0.74], target: [0, 1.34, 0] },
      tripod: { pos: [1.65, 1.08, 1.85], target: [0, 0.72, 0] }
    };
    function goPreset(name) {
      const p = presets[name]; if (!p) return;
      flyTo = { t: 0, dur: 0.9, fromPos: camera.position.clone(), toPos: new THREE.Vector3().fromArray(p.pos), fromT: controls.target.clone(), toT: new THREE.Vector3().fromArray(p.target) };
      view.querySelectorAll('#presetBar button').forEach(function (b) { b.classList.toggle('active', b.dataset.preset === name); });
    }
    function focusPart(id) {
      const a = anchors[id]; if (!a) return;
      const wp = new THREE.Vector3(); a.getWorldPosition(wp);
      const dir = camera.position.clone().sub(controls.target).normalize();
      const dist = id === 'tripod' ? 1.6 : 0.62;
      flyTo = { t: 0, dur: 0.8, fromPos: camera.position.clone(), toPos: wp.clone().add(dir.multiplyScalar(dist)), fromT: controls.target.clone(), toT: wp.clone() };
      view.querySelectorAll('#presetBar button').forEach(function (b) { b.classList.remove('active'); });
    }

    /* ================= 动画循环 ================= */
    function updatePins() {
      const w = wrap.clientWidth, h = wrap.clientHeight;
      const v = new THREE.Vector3();
      pins.forEach(function (o) {
        const a = anchors[o.part.id];
        if (!a) { o.el.style.display = 'none'; return; }
        a.getWorldPosition(v);
        const p = v.clone().project(camera);
        if (p.z > 1 || Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.05) { o.el.style.display = 'none'; return; }
        o.el.style.display = '';
        o.el.style.left = ((p.x * 0.5 + 0.5) * w) + 'px';
        o.el.style.top = ((-p.y * 0.5 + 0.5) * h) + 'px';
      });
    }

    function animate() {
      if (disposed) return;
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      if (flyTo) {
        flyTo.t += dt / flyTo.dur;
        const k = util.easeInOut(Math.min(flyTo.t, 1));
        camera.position.lerpVectors(flyTo.fromPos, flyTo.toPos, k);
        controls.target.lerpVectors(flyTo.fromT, flyTo.toT, k);
        if (flyTo.t >= 1) flyTo = null;
      }
      controls.update();
      renderer.render(scene, camera);
      updatePins();
    }

    /* ================= UI 绑定 ================= */
    function bindUI() {
      view.querySelectorAll('#presetBar button').forEach(function (b) {
        b.addEventListener('click', function () { goPreset(b.dataset.preset); });
      });
      view.querySelector('#btnTurntable').addEventListener('click', function (e) {
        controls.autoRotate = !controls.autoRotate;
        e.currentTarget.classList.toggle('active', controls.autoRotate);
      });
      let pinsHidden = false;
      view.querySelector('#btnHotToggle').addEventListener('click', function (e) {
        pinsHidden = !pinsHidden;
        pins.forEach(function (o) { o.el.classList.toggle('dim', pinsHidden); });
        e.currentTarget.textContent = pinsHidden ? '显示编号' : '隐藏编号';
        e.currentTarget.classList.toggle('active', pinsHidden);
      });
    }

    buildPins();

    function unmount() {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      try { controls.dispose(); renderer.dispose(); } catch (e) {}
      YZ.audio.stop(true);
    }
    return { unmount: unmount };
  }

  return { mount: mount, unmount: function () { if (current && current.unmount) current.unmount(); current = null; } };
})();