/* ============================================================
 * 模块：三维仿真校园 + 动态测量（Three.js）
 * 子视图：三维校园 / 全景漫游
 * 世界坐标：x = 东(E)，z = -北(N)，y = 高度（相对地面）
 * ============================================================ */
YZ.views = YZ.views || {};

YZ.views.campus = (function () {
  const util = YZ.util;
  const geo = YZ.geo;
  let sub = '3d';
  let inst = null; // 3D 子模块实例

  function mount(view) {
    view.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">CAMPUS SURVEY · 校园测绘</div>
          <h1>三维校园 · 全景测绘 <small>北京建筑大学大兴校区（仿真重建）</small></h1>
          <p>在三维校园中选择测站点与后视点，进入测站视角，点击棱镜目标即可获得带随机误差的模拟观测值，并自动完成极坐标法坐标反算与检核。</p>
        </div>
        <div class="view-switch" id="campusSwitch">
          <button data-sub="3d" class="active">🧭 三维校园</button>
          <button data-sub="pano">🌐 全景漫游</button>
        </div>
      </div>
      <div id="campusBody"></div>
    `;
    const body = view.querySelector('#campusBody');
    const tabs = view.querySelectorAll('#campusSwitch button');
    tabs.forEach(function (b) {
      b.addEventListener('click', function () {
        if (sub === b.dataset.sub) return;
        sub = b.dataset.sub;
        tabs.forEach(function (x) { x.classList.toggle('active', x === b); });
        renderSub(body);
      });
    });
    sub = '3d';
    renderSub(body);
  }

  function renderSub(body) {
    if (sub === 'pano') {
      if (inst) { inst.unmount(); inst = null; }
      body.innerHTML = '';
      const v = document.createElement('div');
      body.appendChild(v);
      inst = YZ.views.panorama.mount(v);
    } else {
      if (inst && inst.unmount) { inst.unmount(); inst = null; }
      body.innerHTML = '';
      inst = mount3D(body);
    }
  }

  function unmount() {
    if (inst && inst.unmount) inst.unmount();
    inst = null;
    YZ.audio.stop(true);
  }

  /* ==========================================================
   * 三维校园子模块
   * ========================================================== */
  function mount3D(body) {
    const data = YZ.data.campus;
    const cps = data.controlPoints;
    const inst = data.instrument;
    const cpMap = {};
    cps.forEach(function (c) { cpMap[c.id] = c; });

    let disposed = false, raf = null;
    let renderer, scene, camera, controls, raycaster, pointer;
    let container, wrap, labelLayer;
    let labels = []; // {el, pos:Vector3, cpId, kind}
    let cpObjects = {}; // cpId → {ring, hit, prism, hitPrism, label}
    let mode = 'overview';
    let stationId = null, backsightId = null, selectedId = null, aimedId = null, measureTargetId = null;
    let measured = {}; // targetId → reading
    let stationLook = { yaw: 0, pitch: 0, targetYaw: 0, targetPitch: 0 };
    let drag = null;
    let orbitAuto = false;
    let flyTween = null;
    let wallTime = 0;

    body.innerHTML = `
      <div class="workbench three">
        <aside class="panel side-panel">
          <div class="panel-head"><h3>测试点 · 控制点</h3><span class="chip blue">10 个</span></div>
          <div class="side-scroll" id="cpList"></div>
          <div style="padding:10px 12px;border-top:1px solid var(--line);display:flex;gap:6px;flex-wrap:wrap">
            <span class="hud-pill">仪器高 <b>1.500 m</b></span>
            <span class="hud-pill">棱镜高 <b>1.300 m</b></span>
          </div>
        </aside>

        <section class="stage-panel">
          <div class="stage-canvas-wrap" id="campusWrap">
            <div id="campusCanvas" style="position:absolute;inset:0"></div>
            <div id="labelLayer" style="position:absolute;inset:0;overflow:hidden;pointer-events:none"></div>
            <div class="stage-overlay-top">
              <div class="hud-pill" id="modePill">🧭 三维概览模式</div>
              <div class="tool-group">
                <button class="tool-btn" id="btnOrbitAuto">自动环绕</button>
                <button class="tool-btn" id="btnTopView">俯视总览</button>
                <button class="tool-btn" id="btnResetView">重置视角</button>
                <button class="tool-btn" id="btnBackOverview" style="display:none">← 返回三维概览</button>
              </div>
            </div>
            <div class="crosshair" id="crosshair"><i></i></div>
            <div class="stage-overlay-bottom" style="align-items:flex-end">
              <div class="hud-pill" id="hintPill" style="max-width:420px">提示：在左侧列表选择测站点与后视点，然后点击“架站测量”。</div>
              <div id="aimBar" style="display:none;display:flex;gap:8px;align-items:center">
                <div class="hud-pill" id="aimInfo">未照准目标</div>
                <button class="btn btn-primary btn-sm" id="btnMeasure" disabled>📏 测量该点</button>
              </div>
            </div>
            <div class="reading-card" id="readingCard" style="position:absolute;right:14px;bottom:70px;display:none;z-index:8"></div>
            <div class="cp-info-card" id="cpCard" style="display:none"></div>
          </div>
        </section>

        <aside class="panel side-panel">
          <div class="panel-head"><h3>测量控制台</h3><span class="chip amber" id="modeChip">概览</span></div>
          <div class="side-scroll" style="padding:14px;gap:12px">
            <div>
              <div class="side-subtitle" style="margin-top:0">① 选择测站点</div>
              <select id="selStation" class="select"></select>
            </div>
            <div>
              <div class="side-subtitle">② 选择后视点</div>
              <select id="selBack" class="select"></select>
            </div>
            <button class="btn btn-primary" id="btnStart" style="width:100%">🔭 架站并进入测站视角</button>
            <div class="panel" style="padding:12px;background:rgba(154,167,255,.06);border-color:rgba(154,167,255,.24)">
              <div style="display:flex;gap:8px;align-items:center;margin-bottom:6px">
                <span style="width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#9aa7ff,#0f172a);font-size:12px;font-weight:700">银</span>
                <b style="font-size:13px">银狼 · 测量小贴士</b>
                <button class="btn btn-xs btn-ghost" id="btnTip" style="margin-left:auto">▶ 听提示</button>
              </div>
              <div id="tipText" style="font-size:12.5px;color:var(--muted);line-height:1.55">先选测站点，再选后视点，然后架站测量。</div>
            </div>
            <div>
              <div class="side-subtitle" style="display:flex;justify-content:space-between;align-items:center">
                <span>③ 观测手簿 <span id="obsCount" class="mono" style="color:#7dd3fc">0</span></span>
                <button class="btn btn-xs btn-soft" id="btnExport" disabled>导出 CSV</button>
              </div>
              <div id="obsBox" class="obs-empty" style="padding:8px 0">暂无观测记录</div>
            </div>
            <div id="statBox" style="display:none;font-size:12.5px;color:var(--muted);padding:10px 12px;border-radius:11px;background:rgba(52,211,153,.07);border:1px solid rgba(52,211,153,.25)"></div>
          </div>
        </aside>
      </div>
    `;

    container = body.querySelector('#campusCanvas');
    wrap = body.querySelector('#campusWrap');
    labelLayer = body.querySelector('#labelLayer');

    /* ---------- Three.js 场景 ---------- */
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9dc6ea);
    camera = new THREE.PerspectiveCamera(55, 1, 0.1, 3000);
    camera.position.set(30, 580, 650);
    camera.lookAt(0, 0, 0);

    raycaster = new THREE.Raycaster();
    pointer = new THREE.Vector2();
    const clock = new THREE.Clock();

    buildEnvironment();
    buildBuildings();
    buildControlPoints();
    buildLabels();

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minDistance = 40;
    controls.maxDistance = 1200;
    controls.autoRotateSpeed = 0.55;
    controls.update();

    /* ---------- 环境：天空、地面、道路、明湖、树木 ---------- */
    function buildEnvironment() {
      // 天空渐变
      const skyCanvas = document.createElement('canvas'); skyCanvas.width = 4; skyCanvas.height = 256;
      const g = skyCanvas.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#2a6fb8'); grad.addColorStop(0.5, '#7fb8e8'); grad.addColorStop(0.82, '#cfe6f7'); grad.addColorStop(1, '#e9f2f8');
      g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
      const skyTex = new THREE.CanvasTexture(skyCanvas); skyTex.encoding = THREE.sRGBEncoding;
      const sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 20), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }));
      scene.add(sky);

      scene.add(new THREE.HemisphereLight(0xdcecff, 0x3c4c3c, 0.55));
      const sun = new THREE.DirectionalLight(0xfff1d6, 0.68);
      sun.position.set(260, 420, 200);
      scene.add(sun);
      const fill = new THREE.DirectionalLight(0xbfd8ff, 0.16);
      fill.position.set(-200, 180, -260);
      scene.add(fill);

      // 地面（草地）
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(data.bounds.E * 2 + 60, data.bounds.N * 2 + 40), new THREE.MeshLambertMaterial({ color: 0x2f5a3c }));
      ground.rotation.x = -Math.PI / 2; ground.position.y = -0.06;
      scene.add(ground);

      // 校园铺装底
      const pavement = new THREE.Mesh(new THREE.PlaneGeometry(660, 760), new THREE.MeshLambertMaterial({ color: 0x5b6b7a, transparent: true, opacity: 0.3 }));
      pavement.rotation.x = -Math.PI / 2; pavement.position.set(0, -0.04, 0);
      scene.add(pavement);

      // 道路
      data.roads.forEach(function (r) {
        const x1 = r.x1, z1 = -r.z1, x2 = r.x2, z2 = -r.z2;
        const dx = x2 - x1, dz = z2 - z1;
        const len = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(r.w, len), new THREE.MeshLambertMaterial({ color: r.main ? 0x3f4a58 : 0x4c5866 }));
        mesh.rotation.x = -Math.PI / 2; mesh.rotation.z = -ang;
        mesh.position.set((x1 + x2) / 2, 0.0, (z1 + z2) / 2);
        scene.add(mesh);
        // 道路中线
        if (r.main) {
          const line = new THREE.Mesh(new THREE.PlaneGeometry(0.8, len), new THREE.MeshBasicMaterial({ color: 0xf1e9c8 }));
          line.rotation.x = -Math.PI / 2; line.rotation.z = -ang;
          line.position.set((x1 + x2) / 2, 0.02, (z1 + z2) / 2);
          scene.add(line);
        }
      });

      // 南门广场 / 图书馆前广场 / 鲁班广场
      plaza(-10, -330, 120, 70, 0x8b98a4);
      plaza(-15, -190, 110, 56, 0x93a0ac);
      circlePlaza(data.luBan.E, data.luBan.N, 30, 0x9aa6b1);

      // 明湖（不透明水面，避免透明排序与深度冲突）
      const lake = data.lake;
      const lakeMesh = new THREE.Mesh(new THREE.CircleGeometry(1, 72), new THREE.MeshPhongMaterial({ color: 0x21688f, shininess: 80, specular: 0x86c8ee }));
      lakeMesh.scale.set(lake.rx, lake.rz, 1);
      lakeMesh.rotation.x = -Math.PI / 2;
      lakeMesh.position.set(lake.E, 0.03, -lake.N);
      lakeMesh.renderOrder = 1;
      scene.add(lakeMesh);
      // 湖岸浅色边
      const shore = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.035, 72, 1), new THREE.MeshLambertMaterial({ color: 0xc9d2c6, depthWrite: false }));
      shore.scale.set(lake.rx, lake.rz, 1); shore.rotation.x = -Math.PI / 2; shore.position.set(lake.E, 0.02, -lake.N);
      shore.renderOrder = 0;
      scene.add(shore);
      // 湖心岛
      const island = new THREE.Mesh(new THREE.CircleGeometry(data.island.r, 40), new THREE.MeshLambertMaterial({ color: 0x5c8f5e }));
      island.rotation.x = -Math.PI / 2; island.position.set(data.island.E, 0.08, -data.island.N);
      scene.add(island);
      // 栈桥
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(data.bridge.w, 0.35, data.bridge.d), new THREE.MeshLambertMaterial({ color: 0xc9b592 }));
      bridge.position.set(data.bridge.E, 0.25, -data.bridge.N);
      scene.add(bridge);
      // 湖心亭
      const pav = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 5.2, 8), new THREE.MeshLambertMaterial({ color: 0xa53d32 }));
        col.position.set(Math.cos(a) * 4.2, 2.7, Math.sin(a) * 4.2);
        pav.add(col);
      }
      const roof = new THREE.Mesh(new THREE.ConeGeometry(6.8, 3.6, 6), new THREE.MeshLambertMaterial({ color: 0x3d4a4f }));
      roof.position.y = 7.1; roof.rotation.y = Math.PI / 6;
      pav.add(roof);
      const pavBase = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 0.5, 6), new THREE.MeshLambertMaterial({ color: 0xd8d2c4 }));
      pavBase.position.y = 0.25; pav.add(pavBase);
      pav.position.set(data.island.E + 2, 0.05, -data.island.N);
      scene.add(pav);

      // 鲁班广场日晷雕塑
      const sunDial = new THREE.Group();
      const sBase = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.6, 1.2, 24), new THREE.MeshLambertMaterial({ color: 0xd5d9dd })); sBase.position.y = 0.6; sunDial.add(sBase);
      const sPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 16, 12), new THREE.MeshLambertMaterial({ color: 0xbfc7ce })); sPillar.position.y = 8.6; sunDial.add(sPillar);
      const sRing = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.28, 10, 32), new THREE.MeshStandardMaterial({ color: 0xc99a4a, metalness: 0.6, roughness: 0.35 })); sRing.position.y = 17; sRing.rotation.x = Math.PI / 3; sunDial.add(sRing);
      sunDial.position.set(data.luBan.E + 18, 0, -data.luBan.N);
      scene.add(sunDial);

      // 树木（实例化）
      buildTrees();
    }

    function plaza(E, N, w, d, color) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ color: color }));
      m.rotation.x = -Math.PI / 2; m.position.set(E, -0.02, -N);
      scene.add(m);
    }
    function circlePlaza(E, N, r, color) {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshLambertMaterial({ color: color }));
      m.rotation.x = -Math.PI / 2; m.position.set(E, -0.02, -N);
      scene.add(m);
    }

    function insideBuilding(E, N) {
      for (let i = 0; i < data.buildings.length; i++) {
        const b = data.buildings[i];
        if (b.type === 'track' || b.type === 'court') continue;
        if (Math.abs(E - b.E) < b.w / 2 + 4 && Math.abs(N - b.N) < b.d / 2 + 4) return true;
      }
      return false;
    }
    function insideLake(E, N) {
      const l = data.lake;
      return Math.pow((E - l.E) / (l.rx + 5), 2) + Math.pow((N - l.N) / (l.rz + 5), 2) < 1;
    }
    function nearRoad(E, N) {
      for (let i = 0; i < data.roads.length; i++) {
        const r = data.roads[i];
        const x1 = r.x1, z1 = r.z1, x2 = r.x2, z2 = r.z2;
        const vx = x2 - x1, vz = z2 - z1;
        const t = util.clamp(((E - x1) * vx + (N - z1) * vz) / (vx * vx + vz * vz), 0, 1);
        const px = x1 + t * vx, pz = z1 + t * vz;
        if (Math.hypot(E - px, N - pz) < r.w / 2 + 3) return true;
      }
      return false;
    }

    function buildTrees() {
      const positions = [];
      const spots = [
        [-70, -360, 150, 30], [-90, -170, 160, 26], [-110, 70, 170, 30], [-110, 230, 160, 24],
        [90, -340, 150, 26], [90, -160, 90, 30], [80, 80, 190, 20], [100, 228, 160, 22], [50, 350, 180, 30], [-60, 348, 140, 22], [-300, -60, 40, 160], [280, -60, 40, 170]
      ];
      spots.forEach(function (s) {
        for (let i = 0; i < 26; i++) {
          const E = s[0] + (Math.random() - 0.5) * s[2];
          const N = s[1] + (Math.random() - 0.5) * s[3];
          if (Math.abs(E) > 330 || Math.abs(N) > 395) continue;
          if (insideBuilding(E, N) || insideLake(E, N) || nearRoad(E, N)) continue;
          positions.push([E, N, 0.75 + Math.random() * 0.65]);
        }
      });
      // 控制点周边不放树
      const filtered = positions.filter(function (p) {
        return !cps.some(function (c) { return Math.hypot(p[0] - c.E, p[1] - c.N) < 14; });
      });
      const n = filtered.length;
      const trunkGeo = new THREE.CylinderGeometry(0.32, 0.45, 4.2, 6);
      const crownGeo = new THREE.IcosahedronGeometry(3.6, 1);
      const trunkMat = new THREE.MeshLambertMaterial({ color: 0x6b4b32 });
      const crownMat = new THREE.MeshLambertMaterial({ color: 0x3c7a4a });
      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, n);
      const crowns = new THREE.InstancedMesh(crownGeo, crownMat, n);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
      const color = new THREE.Color();
      for (let i = 0; i < n; i++) {
        const p = filtered[i];
        const s = p[2];
        pos.set(p[0], 2.1 * s, -p[1]); sc.set(s, s, s); m.compose(pos, q, sc); trunks.setMatrixAt(i, m);
        pos.set(p[0], (4.2 + 2.6) * s, -p[1]); sc.set(s, s * 1.15, s); m.compose(pos, q, sc); crowns.setMatrixAt(i, m);
        color.setHSL(0.31 + (Math.random() - 0.5) * 0.05, 0.42, 0.26 + Math.random() * 0.1);
        crowns.setColorAt(i, color);
      }
      trunks.instanceMatrix.needsUpdate = true; crowns.instanceMatrix.needsUpdate = true;
      if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
      scene.add(trunks); scene.add(crowns);
    }

    /* ---------- 建筑 ---------- */
    function canvasTex(w, h, draw) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h);
      const t = new THREE.CanvasTexture(c);
      t.encoding = THREE.sRGBEncoding;
      t.anisotropy = 4;
      return t;
    }

    function windowTexture(base, win, cols, rows, litRatio) {
      return canvasTex(256, 256, function (g, w, h) {
        g.fillStyle = base; g.fillRect(0, 0, w, h);
        const mx = 18, my = 20;
        const cw = (w - mx * 2) / cols, ch = (h - my * 2) / rows;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = mx + c * cw, y = my + r * ch;
            g.fillStyle = (Math.random() < (litRatio || 0.14)) ? '#f4e2a8' : win;
            g.fillRect(x + cw * 0.18, y + ch * 0.2, cw * 0.64, ch * 0.6);
            g.fillStyle = 'rgba(255,255,255,.10)';
            g.fillRect(x + cw * 0.18, y + ch * 0.2, cw * 0.64, ch * 0.12);
          }
        }
      });
    }

    function makeBoxBuilding(b, texDraw) {
      const texBase = canvasTex(512, 512, texDraw);
      const wTex = texBase.clone(); wTex.needsUpdate = true;
      wTex.wrapS = wTex.wrapT = THREE.RepeatWrapping;
      wTex.repeat.set(Math.max(1, Math.round(b.w / 22)), Math.max(1, Math.round(b.h / 16)));
      const sideMat = new THREE.MeshLambertMaterial({ map: wTex });
      const roofMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(b.roof || '#6b7078') });
      const mats = [sideMat, sideMat, roofMat, roofMat, sideMat, sideMat];
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mats);
      mesh.position.set(b.E, b.h / 2, -b.N);
      scene.add(mesh);
      // 屋顶挑檐
      const eave = new THREE.Mesh(new THREE.BoxGeometry(b.w + 3, 1.0, b.d + 3), roofMat);
      eave.position.set(b.E, b.h + 0.5, -b.N);
      scene.add(eave);
      return mesh;
    }

    function buildBuildings() {
      data.buildings.forEach(function (b) {
        if (b.type === 'library') buildLibrary(b);
        else if (b.type === 'gym') buildGym(b);
        else if (b.type === 'lattice') buildLatticeHall(b);
        else if (b.type === 'gate') buildGate(b);
        else if (b.type === 'track') buildTrack(b);
        else if (b.type === 'court') buildCourt(b);
        else if (b.type === 'courtyard') buildCourtyard(b);
        else if (b.type === 'dorm') makeBoxBuilding(b, function (g, w, h) {
          g.fillStyle = '#b3574b'; g.fillRect(0, 0, w, h);
          for (let r = 0; r < 8; r++) for (let c = 0; c < 10; c++) {
            g.fillStyle = (Math.random() < 0.16) ? '#f6e3a6' : '#e8ded2';
            g.fillRect(14 + c * 24, 14 + r * 30, 13, 17);
            g.fillStyle = '#8c4238'; g.fillRect(14 + c * 24, 31 + r * 30, 13, 3);
          }
        });
        else { // block
          makeBoxBuilding(b, function (g, w, h) {
            g.fillStyle = b.color || '#c9c2b4'; g.fillRect(0, 0, w, h);
            const cols = 10, rows = 6;
            for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
              const x = 10 + c * (w - 20) / cols, y = 12 + r * (h - 24) / rows;
              g.fillStyle = Math.random() < 0.12 ? '#f3e0a2' : '#31475c';
              g.fillRect(x + 8, y + 8, (w - 20) / cols - 16, (h - 24) / rows - 14);
              g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 8, y + 8, (w - 20) / cols - 16, 5);
            }
            g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, h - 16, w, 16);
          });
        }
      });
      // 校训石
      const stone = new THREE.Mesh(new THREE.BoxGeometry(9, 2.6, 1.6), new THREE.MeshLambertMaterial({ color: 0xd9d4c8 }));
      stone.position.set(-22, 1.3, 318); stone.rotation.y = 0.12;
      scene.add(stone);
    }

    function buildLibrary(b) {
      const ringTex = canvasTex(512, 512, function (g, w, h) {
        g.fillStyle = '#eceae2'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#3a526a'; g.lineWidth = 6;
        const step = 64;
        for (let i = -w; i < w * 2; i += step) {
          g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke();
          g.beginPath(); g.moveTo(i, 0); g.lineTo(i - h, h); g.stroke();
        }
        g.fillStyle = 'rgba(255,255,255,.28)';
        for (let i = -w; i < w * 2; i += step) { g.fillRect(i, 0, 3, h); }
        // 玻璃底色
        g.globalCompositeOperation = 'destination-over';
        g.fillStyle = '#9fc3dd'; g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = 'source-over';
      });
      ringTex.wrapS = ringTex.wrapT = THREE.RepeatWrapping;
      ringTex.repeat.set(Math.round(b.w / 35), Math.round(b.h / 32));
      const sideMat = new THREE.MeshLambertMaterial({ map: ringTex });
      const topMat = new THREE.MeshLambertMaterial({ color: 0xdcdad2 });
      const mats = [sideMat, sideMat, topMat, topMat, sideMat, sideMat];
      const box = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h - 6, b.d), mats);
      box.position.set(b.E, 6 + (b.h - 6) / 2, -b.N);
      scene.add(box);
      // 顶部圆角感：薄板
      const cap = new THREE.Mesh(new THREE.BoxGeometry(b.w + 2, 1.2, b.d + 2), topMat);
      cap.position.set(b.E, b.h + 0.4, -b.N); scene.add(cap);
      // 底部玻璃幕墙基座（略内收）
      const glassTex = canvasTex(256, 64, function (g, w, h) {
        g.fillStyle = '#1c3d57'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < w; i += 16) { g.fillStyle = 'rgba(140,200,240,.25)'; g.fillRect(i + 2, 4, 10, h - 8); }
      });
      const glassMat = new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.2, metalness: 0.5, color: 0x2b6b95 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(b.w - 4, 7, b.d - 4), glassMat);
      base.position.set(b.E, 3.5, -b.N); scene.add(base);
      // 南立面入口大玻璃弧面（用一个扁圆柱片模拟）
      const entry = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 8, 32, 1, false, Math.PI, Math.PI), glassMat);
      entry.scale.set(2.2, 1, 0.42); entry.position.set(b.E, 4, -b.N + b.d / 2 + 1);
      scene.add(entry);
      // 北侧镜面水池
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(b.w + 26, 26), new THREE.MeshPhongMaterial({ color: 0x2a7fa8, shininess: 70, specular: 0x86c8ee }));
      pool.rotation.x = -Math.PI / 2; pool.position.set(b.E, 0.07, -b.N + b.d / 2 + 20);
      pool.renderOrder = 1;
      scene.add(pool);
    }

    function buildGym(b) {
      const mat = new THREE.MeshStandardMaterial({ color: 0xf1f4f7, roughness: 0.45, metalness: 0.08 });
      const dome1 = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 22, 0, Math.PI * 2, 0, Math.PI / 2), mat);
      dome1.scale.set(b.w * 0.5, b.h, b.d * 0.5);
      dome1.position.set(b.E, 2, -b.N);
      scene.add(dome1);
      const dome2 = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), mat);
      dome2.scale.set(b.w * 0.34, b.h * 0.72, b.d * 0.42);
      dome2.position.set(b.E - b.w * 0.3, 2, -b.N + 6);
      scene.add(dome2);
      // 基座玻璃带
      const glassMat = new THREE.MeshStandardMaterial({ color: 0x4f97c4, roughness: 0.15, metalness: 0.5 });
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(b.w * 0.5, b.w * 0.5, 5, 40), glassMat);
      belt.scale.z = (b.d * 0.5) / (b.w * 0.5);
      belt.position.set(b.E, 2.5, -b.N); scene.add(belt);
      // 外壳纹理感：加一圈斜向细带
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(b.w * 0.5, 0.55, 8, 60), new THREE.MeshStandardMaterial({ color: 0xd7e2ea, roughness: 0.5 }));
      stripe.rotation.x = Math.PI / 2; stripe.scale.y = (b.d * 0.5) / (b.w * 0.5);
      stripe.position.set(b.E, 13, -b.N); scene.add(stripe);
    }

    function buildLatticeHall(b) {
      const tex = canvasTex(512, 128, function (g, w, h) {
        g.fillStyle = '#c9a26c'; g.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 10) {
          g.fillStyle = (x / 10) % 2 ? '#e7d3b0' : '#8a6a45';
          g.fillRect(x, 0, 4, h);
        }
        g.fillStyle = 'rgba(40,60,80,.45)'; g.fillRect(0, h * 0.62, w, h * 0.38);
      });
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(4, 1);
      const mat = new THREE.MeshLambertMaterial({ map: tex });
      const geo = new THREE.CylinderGeometry(b.w / 2, b.w / 2, b.h, 28, 1, false);
      geo.rotateX(Math.PI / 2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.scale.set(1, 1, b.d / b.w);
      mesh.position.set(b.E, b.h / 2, -b.N);
      scene.add(mesh);
      const capMat = new THREE.MeshLambertMaterial({ color: 0x8b8378 });
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(b.w / 2 + 1.5, b.w / 2 + 1.5, 1.2, 28), capMat);
      cap.rotation.x = Math.PI / 2; cap.scale.set(1, 1, b.d / b.w);
      cap.position.set(b.E, b.h + 0.2, -b.N); scene.add(cap);
    }

    function buildGate(b) {
      const stoneMat = new THREE.MeshLambertMaterial({ color: 0xe3dfd4 });
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 1.0, 40), stoneMat);
      ring.position.set(b.E, 0.5, -(b.N + 6)); scene.add(ring);
      // 校名墙
      const signTex = canvasTex(512, 96, function (g, w, h) {
        g.fillStyle = '#f1efe8'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#b3202a'; g.font = 'bold 58px "STKaiti","KaiTi","PingFang SC","Microsoft YaHei",serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('北京建筑大学', w / 2, h / 2 + 2);
      });
      const signMat = new THREE.MeshLambertMaterial({ map: signTex });
      const sign = new THREE.Mesh(new THREE.BoxGeometry(30, 4.2, 1.4), [stoneMat, stoneMat, stoneMat, stoneMat, signMat, signMat]);
      sign.position.set(b.E, 3.2, -(b.N + 4)); scene.add(sign);
      // 两侧门廊钢架
      const steel = new THREE.MeshLambertMaterial({ color: 0x9a5b3e });
      [-1, 1].forEach(function (sgn) {
        const frame = new THREE.Group();
        for (let i = 0; i < 4; i++) {
          const col = new THREE.Mesh(new THREE.BoxGeometry(1.6, 13 - i * 1.2, 1.6), steel);
          col.position.set(sgn * (22 + i * 9), (13 - i * 1.2) / 2, 0); frame.add(col);
        }
        const beam = new THREE.Mesh(new THREE.BoxGeometry(34, 1.5, 1.8), steel);
        beam.position.set(sgn * 34, 13, 0); beam.rotation.z = sgn * -0.16; frame.add(beam);
        frame.position.set(b.E, 0, -(b.N + 4));
        scene.add(frame);
      });
    }

    function buildTrack(b) {
      const tex = canvasTex(512, 768, function (g, w, h) {
        g.fillStyle = '#b8432f'; g.fillRect(0, 0, w, h);
        // 跑道内圈
        g.fillStyle = '#4f9a58';
        const r = 170;
        g.beginPath();
        g.moveTo(w / 2 - r, 60); g.lineTo(w / 2 + r, 60);
        g.arc(w / 2, 60 + r, r, -Math.PI / 2, Math.PI / 2);
        g.lineTo(w / 2 - r, 60 + r * 2);
        g.arc(w / 2, 60 + r, r, Math.PI / 2, Math.PI * 1.5);
        g.closePath(); g.fill();
        // 白线
        g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3;
        for (let k = 1; k <= 6; k++) {
          const rr = r + k * 14;
          g.beginPath();
          g.moveTo(w / 2 - rr, 60); g.lineTo(w / 2 + rr, 60);
          g.arc(w / 2, 60 + r, rr, -Math.PI / 2, Math.PI / 2);
          g.lineTo(w / 2 - rr, 60 + r * 2);
          g.arc(w / 2, 60 + r, rr, Math.PI / 2, Math.PI * 1.5);
          g.closePath(); g.stroke();
        }
        // 足球场线
        g.strokeRect(w / 2 - 100, 200, 200, 360);
        g.beginPath(); g.moveTo(w / 2 - 100, 380); g.lineTo(w / 2 + 100, 380); g.stroke();
        g.beginPath(); g.arc(w / 2, 380, 34, 0, Math.PI * 2); g.stroke();
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.d), new THREE.MeshLambertMaterial({ map: tex }));
      mesh.rotation.x = -Math.PI / 2; mesh.position.set(b.E, 0.05, -b.N);
      scene.add(mesh);
    }

    function buildCourt(b) {
      const tex = canvasTex(256, 320, function (g, w, h) {
        g.fillStyle = '#3f6fa4'; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3;
        for (let i = 0; i < 4; i++) {
          const x = 8 + (i % 2) * (w / 2), y = 8 + Math.floor(i / 2) * (h / 2);
          g.strokeRect(x, y, w / 2 - 12, h / 2 - 12);
          g.beginPath(); g.moveTo(x, y + (h / 2 - 12) / 2); g.lineTo(x + w / 2 - 12, y + (h / 2 - 12) / 2); g.stroke();
        }
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.d), new THREE.MeshLambertMaterial({ map: tex }));
      mesh.rotation.x = -Math.PI / 2; mesh.position.set(b.E, 0.06, -b.N);
      scene.add(mesh);
    }

    function buildCourtyard(b) {
      const mat = new THREE.MeshLambertMaterial({ color: b.color || '#7d7f86' });
      const roof = new THREE.MeshLambertMaterial({ color: b.roof || '#4c4f55' });
      const t = 10;
      [[0, -b.d / 2 + t / 2, b.w, t], [0, b.d / 2 - t / 2, b.w, t], [-b.w / 2 + t / 2, 0, t, b.d], [b.w / 2 - t / 2, 0, t, b.d]].forEach(function (a) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(a[2], b.h, a[3]), mat);
        m.position.set(b.E + a[0], b.h / 2, -(b.N + a[1])); scene.add(m);
        const r = new THREE.Mesh(new THREE.BoxGeometry(a[2] + 2, 1.2, a[3] + 2), roof);
        r.position.set(b.E + a[0], b.h + 0.6, -(b.N + a[1])); scene.add(r);
      });
      const court = new THREE.Mesh(new THREE.PlaneGeometry(b.w - t * 2, b.d - t * 2), new THREE.MeshLambertMaterial({ color: 0xb8b2a4 }));
      court.rotation.x = -Math.PI / 2; court.position.set(b.E, 0.04, -b.N); scene.add(court);
    }

    /* ---------- 控制点与棱镜 ---------- */
    function buildControlPoints() {
      cps.forEach(function (c) {
        const grp = new THREE.Group();
        grp.position.set(c.E, 0, -c.N);
        // 地面圆环
        const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
        const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.5, 36), ringMat);
        ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; grp.add(ring);
        // 测点标志（十字）
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.25, 16), new THREE.MeshLambertMaterial({ color: 0xf8fafc }));
        hub.position.y = 0.13; grp.add(hub);
        // 棱镜标杆
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, inst.prismHeight, 8), new THREE.MeshLambertMaterial({ color: 0xf1f5f9 }));
        pole.position.y = inst.prismHeight / 2; grp.add(pole);
        // 红白条纹
        for (let k = 0; k < 3; k++) {
          const band = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.26, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
          band.position.y = 0.35 + k * 0.45; grp.add(band);
        }
        // 棱镜
        const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), new THREE.MeshStandardMaterial({ color: 0xff5a8a, emissive: 0x7a1436, roughness: 0.25, metalness: 0.4 }));
        prism.position.y = inst.prismHeight + 0.55; grp.add(prism);
        const glow = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 10), new THREE.MeshBasicMaterial({ color: 0xff7aa8, transparent: true, opacity: 0.22 }));
        glow.position.y = inst.prismHeight + 0.55; grp.add(glow);
        // 点击热区（不可见大球）
        const hit = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
        hit.position.y = inst.prismHeight + 0.4; grp.add(hit);
        hit.userData = { cpId: c.id };
        scene.add(grp);
        cpObjects[c.id] = { group: grp, ring: ring, ringMat: ringMat, prism: prism, hit: hit, glow: glow };
      });
    }

    /* ---------- 屏幕标签 ---------- */
    function buildLabels() {
      labels.forEach(function (l) { l.el.remove(); });
      labels = [];
      // 建筑标签
      data.buildings.forEach(function (b) {
        if (b.type === 'court') return;
        if (b.id === 'north_gate') return;
        const el = document.createElement('div');
        el.className = 'campus-label' + (['library', 'gym', 'xiaoniaochao', 'south_gate'].indexOf(b.type) !== -1 || b.highlight ? ' landmark' : '');
        el.textContent = b.name;
        el.style.pointerEvents = 'none';
        labelLayer.appendChild(el);
        labels.push({ el: el, pos: new THREE.Vector3(b.E, Math.min(b.h, 34) + 4, -b.N), kind: 'building', minDist: 90 });
      });
      // 明湖 / 鲁班广场 标签
      const extra = [
        { text: '明湖', pos: new THREE.Vector3(data.lake.E, 3, -data.lake.N), cls: 'landmark' },
        { text: '鲁班广场', pos: new THREE.Vector3(data.luBan.E + 18, 22, -data.luBan.N), cls: 'landmark' }
      ];
      extra.forEach(function (x) {
        const el = document.createElement('div'); el.className = 'campus-label ' + x.cls; el.textContent = x.text; el.style.pointerEvents = 'none';
        labelLayer.appendChild(el);
        labels.push({ el: el, pos: x.pos, kind: 'building', minDist: 90 });
      });
      // 控制点标签
      cps.forEach(function (c) {
        const el = document.createElement('div');
        el.className = 'campus-label cp';
        el.dataset.cp = c.id;
        el.textContent = c.id + ' ' + c.name;
        el.addEventListener('click', function (e) { e.stopPropagation(); onCpLabelClick(c.id); });
        labelLayer.appendChild(el);
        labels.push({ el: el, pos: new THREE.Vector3(c.E, 2.6, -c.N), kind: 'cp', cpId: c.id });
      });
    }

    /* ---------- 相机与交互 ---------- */
    function resize() {
      const w = wrap.clientWidth || 800, h = wrap.clientHeight || 560;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
      camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    window.addEventListener('resize', resize);

    function setModePill() {
      const pill = body.querySelector('#modePill');
      const chip = body.querySelector('#modeChip');
      pill.textContent = mode === 'overview' ? '🧭 三维概览模式' : '🔭 测站视角 · 虚拟全站仪';
      chip.textContent = mode === 'overview' ? '概览' : '测站';
      body.querySelector('#btnBackOverview').style.display = mode === 'overview' ? 'none' : 'inline-flex';
      body.querySelector('#aimBar').style.display = mode === 'overview' ? 'none' : 'flex';
      body.querySelector('#crosshair').classList.toggle('show', mode === 'station');
    }

    function worldEye(cp) { return new THREE.Vector3(cp.E, inst.height, -cp.N); }

    function startStation() {
      if (!stationId || !backsightId) { util.toast('请先选择测站点和后视点', 'bad'); return; }
      if (stationId === backsightId) { util.toast('测站点与后视点不能相同', 'bad'); return; }
      // 保存概览相机
      const st = cpMap[stationId], bs = cpMap[backsightId];
      measured = {}; resetPrismColors();
      const eye = worldEye(st);
      const targetDir = new THREE.Vector3(bs.E - st.E, 0, -(bs.N - st.N)).normalize();
      const yaw = Math.atan2(-targetDir.x, -targetDir.z);
      mode = 'station';
      controls.enabled = false;
      orbitAuto = false; controls.autoRotate = false;
      body.querySelector('#btnOrbitAuto').classList.remove('active');
      stationLook.yaw = yaw; stationLook.pitch = 0; stationLook.targetYaw = yaw; stationLook.targetPitch = 0;
      aimedId = null; measureTargetId = null;
      camera.fov = 68; camera.updateProjectionMatrix();
      flyTween = {
        t: 0, dur: 1.1,
        fromPos: camera.position.clone(), toPos: eye,
        fromQuat: camera.quaternion.clone(),
        onDone: function () { setModePill(); updateHint('拖动鼠标环视校园，点击棱镜标记自动照准，然后点击“测量该点”。'); }
      };
      // 目标朝向四元数
      const dummy = new THREE.Object3D();
      dummy.position.copy(eye); dummy.rotation.order = 'YXZ'; dummy.rotation.set(0, yaw, 0);
      flyTween.toQuat = dummy.quaternion.clone();
      body.querySelector('#readingCard').style.display = 'none';
      body.querySelector('#cpCard').style.display = 'none';
      setModePill();
      updateAimBar();
      refreshList();
      updateHint('正在架设仪器…');
      YZ.store.addToSet('campusStations', stationId);
    }

    function endStation() {
      mode = 'overview';
      controls.enabled = true;
      camera.fov = 55; camera.updateProjectionMatrix();
      camera.position.set(30, 580, 650);
      controls.target.set(0, 0, 0);
      controls.update();
      aimedId = null; measureTargetId = null;
      body.querySelector('#readingCard').style.display = 'none';
      setModePill();
      updateAimBar();
      updateHint('已返回三维概览。可重新选择测站与后视点，或点击测试点查看坐标。');
      refreshList();
    }

    function aimAt(cpId) {
      if (!stationId) return;
      const st = cpMap[stationId], tg = cpMap[cpId];
      const eye = worldEye(st);
      const dir = new THREE.Vector3(tg.E, inst.prismHeight + 0.5, -tg.N).sub(eye).normalize();
      const pitch = Math.asin(util.clamp(dir.y, -1, 1));
      const yaw = Math.atan2(-dir.x, -dir.z);
      // 取与当前 yaw 最近的等价角
      const cur = stationLook.yaw;
      let ty = yaw;
      while (ty - cur > Math.PI) ty -= Math.PI * 2;
      while (ty - cur < -Math.PI) ty += Math.PI * 2;
      stationLook.targetYaw = ty;
      stationLook.targetPitch = util.clamp(pitch, -1.25, 1.25);
      measureTargetId = cpId;
      aimedId = null;
      updateAimBar();
    }

    function computeAimed() {
      if (!measureTargetId) return;
      const st = cpMap[stationId], bs = cpMap[backsightId], tg = cpMap[measureTargetId];
      const reading = geo.simulate(st, bs, tg, inst);
      measured[measureTargetId] = reading;
      const target = cpMap[measureTargetId];
      // 更新标记颜色
      const obj = cpObjects[measureTargetId];
      if (obj) { obj.prism.material.color.set(0x34d399); obj.prism.material.emissive.set(0x0b5a3c); obj.ringMat.color.set(0x34d399); }
      showReading(reading, target);
      util.toast(target.id + ' ' + target.name + ' 观测完成 · 平面较差 ' + (reading.planarErr * 1000).toFixed(1) + ' mm', 'good');
      refreshList(); renderObsTable(); updateAimBar();
    }

    function showReading(r, target) {
      const card = body.querySelector('#readingCard');
      card.style.display = 'block';
      card.innerHTML = `
        <h4><span>📏 ${target.id} ${target.name}</span><span class="good">已观测</span></h4>
        <div class="reading-grid">
          <div><span>水平角</span><b>${util.fmtDMS(r.hAngle, 1)}</b></div>
          <div><span>竖直角</span><b>${util.fmtDMS(r.vAngle, 1)}</b></div>
          <div><span>斜距</span><b>${r.slope.toFixed(3)} m</b></div>
          <div><span>平距</span><b>${r.horiz.toFixed(3)} m</b></div>
          <div><span>高差</span><b>${r.dH >= 0 ? '+' : ''}${r.dH.toFixed(3)} m</b></div>
          <div><span>实测 H</span><b>${r.H.toFixed(3)} m</b></div>
          <div><span>实测 N</span><b>${r.N.toFixed(3)}</b></div>
          <div><span>实测 E</span><b>${r.E.toFixed(3)}</b></div>
        </div>
        <div class="err">与真值较差：ΔN ${(r.dN * 1000 >= 0 ? '+' : '') + (r.dN * 1000).toFixed(1)} mm · ΔE ${(r.dE * 1000 >= 0 ? '+' : '') + (r.dE * 1000).toFixed(1)} mm · ΔH ${(r.dHc * 1000 >= 0 ? '+' : '') + (r.dHc * 1000).toFixed(1)} mm · 平面 ${(r.planarErr * 1000).toFixed(1)} mm</div>
      `;
    }

    /* ---------- 侧栏 & 列表 ---------- */
    function refreshList() {
      const list = body.querySelector('#cpList');
      list.innerHTML = cps.map(function (c) {
        const tags = [];
        if (c.id === stationId) tags.push('<span class="cp-tag station">测站</span>');
        if (c.id === backsightId) tags.push('<span class="cp-tag backsight">后视</span>');
        if (measured[c.id]) tags.push('<span class="cp-tag measured">已测</span>');
        const cls = ['cp-item'];
        if (c.id === selectedId) cls.push('active');
        if (c.id === stationId) cls.push('station');
        if (c.id === backsightId) cls.push('backsight');
        if (measured[c.id]) cls.push('measured');
        return `<div class="${cls.join(' ')}" data-cp="${c.id}">
          <div class="cp-dot">${c.id}</div>
          <div><b>${c.name}</b><span>N ${c.N.toFixed(1)} · E ${c.E.toFixed(1)}</span></div>
          <div class="cp-tags">${tags.join('')}</div>
        </div>`;
      }).join('');
      list.querySelectorAll('.cp-item').forEach(function (el) {
        el.addEventListener('click', function () { onCpLabelClick(el.dataset.cp); });
      });
    }

    function refreshSelects() {
      const selS = body.querySelector('#selStation'), selB = body.querySelector('#selBack');
      selS.innerHTML = cps.map(function (c) { return `<option value="${c.id}">${c.id} · ${c.name}</option>`; }).join('');
      selB.innerHTML = cps.map(function (c) { return `<option value="${c.id}">${c.id} · ${c.name}</option>`; }).join('');
      if (stationId) selS.value = stationId;
      if (backsightId) selB.value = backsightId;
      [selS, selB].forEach(function (s) { s.className = 'select'; });
    }

    function onCpLabelClick(cpId) {
      selectedId = cpId;
      refreshList();
      if (mode === 'station') {
        if (cpId !== stationId && cpId !== backsightId) aimAt(cpId);
        return;
      }
      // 概览模式：显示信息卡
      const c = cpMap[cpId];
      const card = body.querySelector('#cpCard');
      card.style.display = 'block';
      card.innerHTML = `
        <h4>${c.id} · ${c.name}</h4>
        <div class="muted" style="font-size:12px">${c.desc}</div>
        <div class="coords">
          <div><span>N (m)</span><b>${c.N.toFixed(2)}</b></div>
          <div><span>E (m)</span><b>${c.E.toFixed(2)}</b></div>
          <div><span>H (m)</span><b>${c.H.toFixed(3)}</b></div>
        </div>
        <div class="row">
          <button class="btn btn-sm btn-amber" data-act="station">设为测站</button>
          <button class="btn btn-sm btn-ghost" data-act="back">设为后视</button>
          <button class="btn btn-sm btn-soft" data-act="close">关闭</button>
        </div>`;
      card.querySelector('[data-act="station"]').addEventListener('click', function () { chooseStation(cpId); });
      card.querySelector('[data-act="back"]').addEventListener('click', function () { chooseBack(cpId); });
      card.querySelector('[data-act="close"]').addEventListener('click', function () { card.style.display = 'none'; });
    }

    function chooseStation(id, silent) {
      stationId = id;
      // 自动选择最远点作为后视（若未选或与测站相同）
      if (!backsightId || backsightId === stationId) {
        let best = null, bestD = -1;
        cps.forEach(function (c) {
          if (c.id === stationId) return;
          const d = geo.dist2D(cpMap[stationId], c);
          if (d > bestD) { bestD = d; best = c.id; }
        });
        backsightId = best;
      }
      body.querySelector('#selStation').value = stationId;
      body.querySelector('#selBack').value = backsightId;
      measured = {};
      updateHint('测站已设为 ' + stationId + ' ' + cpMap[stationId].name + '，后视 ' + (backsightId ? backsightId + ' ' + cpMap[backsightId].name : '未选') + '。点击“架站并进入测站视角”。');
      refreshList(); renderObsTable(); resetPrismColors();
      body.querySelector('#cpCard').style.display = 'none';
      if (!silent) util.toast('测站点：' + stationId + ' ' + cpMap[stationId].name);
    }
    function chooseBack(id) {
      if (id === stationId) { util.toast('后视点不能与测站点相同', 'bad'); return; }
      backsightId = id;
      body.querySelector('#selBack').value = backsightId;
      measured = {}; resetPrismColors();
      refreshList(); renderObsTable();
      util.toast('后视点：' + backsightId + ' ' + cpMap[backsightId].name);
    }
    function resetPrismColors() {
      Object.keys(cpObjects).forEach(function (id) {
        const o = cpObjects[id];
        o.prism.material.color.set(0xff5a8a); o.prism.material.emissive.set(0x7a1436); o.ringMat.color.set(0x38bdf8);
      });
      body.querySelector('#readingCard').style.display = 'none';
    }

    function updateHint(txt) { body.querySelector('#hintPill').textContent = txt; }

    function updateAimBar() {
      const info = body.querySelector('#aimInfo'), btn = body.querySelector('#btnMeasure');
      if (mode !== 'station') return;
      if (measureTargetId && aimedId === measureTargetId) {
        const t = cpMap[measureTargetId];
        info.innerHTML = '🎯 已照准 <b>' + t.id + ' ' + t.name + '</b>';
        btn.disabled = false;
      } else if (measureTargetId) {
        const t = cpMap[measureTargetId];
        info.innerHTML = '转动中 → <b>' + t.id + ' ' + t.name + '</b>';
        btn.disabled = true;
      } else {
        info.textContent = '未照准目标 · 点击棱镜标记';
        btn.disabled = true;
      }
      const cross = body.querySelector('#crosshair');
      cross.classList.toggle('locked', !!(measureTargetId && aimedId === measureTargetId));
    }

    function renderObsTable() {
      const box = body.querySelector('#obsBox');
      const ids = Object.keys(measured);
      body.querySelector('#obsCount').textContent = ids.length;
      body.querySelector('#btnExport').disabled = ids.length === 0;
      const statBox = body.querySelector('#statBox');
      if (ids.length === 0) {
        box.className = 'obs-empty'; box.style.padding = '8px 0';
        box.innerHTML = '暂无观测记录';
        statBox.style.display = 'none';
        return;
      }
      box.className = ''; box.style.padding = '0';
      const rows = ids.map(function (id) {
        const r = measured[id], t = cpMap[id];
        return `<tr data-rid="${id}" title="点击查看详情">
          <td><b>${t.id}</b></td>
          <td>${util.fmtDMS(r.hAngle, 0)}</td>
          <td>${r.slope.toFixed(3)}</td>
          <td>${r.horiz.toFixed(3)}</td>
          <td class="${r.planarErr < 0.01 ? 'good' : 'amber'}">${(r.planarErr * 1000).toFixed(1)}</td>
        </tr>`;
      }).join('');
      box.innerHTML = `<div style="overflow:auto"><table class="obs-table" style="width:100%">
        <thead><tr><th>目标</th><th>水平角</th><th>斜距 m</th><th>平距 m</th><th>Δ mm</th></tr></thead>
        <tbody>${rows}</tbody></table></div>`;
      box.querySelectorAll('tr').forEach(function (tr) {
        tr.style.cursor = 'pointer';
        tr.addEventListener('click', function () { showReading(measured[tr.dataset.rid], cpMap[tr.dataset.rid]); });
      });
      // 统计
      let sum = 0, max = 0;
      ids.forEach(function (id) { const e = measured[id].planarErr * 1000; sum += e; max = Math.max(max, e); });
      const avg = sum / ids.length;
      statBox.style.display = 'block';
      statBox.innerHTML = `📊 已测 <b class="mono">${ids.length}</b> 点 · 平均平面较差 <b class="mono good">${avg.toFixed(1)} mm</b> · 最大 <b class="mono ${max < 10 ? 'good' : 'amber'}">${max.toFixed(1)} mm</b><br/><span class="muted">模拟读数含 ±2″ / ±2mm 随机误差，坐标由极坐标法反算。</span>`;
    }

    function exportCSV() {
      const ids = Object.keys(measured);
      if (!ids.length) return;
      const st = cpMap[stationId], bs = cpMap[backsightId];
      const rows = [
        ['BUCEA-经纬 · 全站仪虚拟仿真观测手簿'],
        ['测站', st.id + ' ' + st.name, 'X(N)', st.N.toFixed(3), 'Y(E)', st.E.toFixed(3), 'H', st.H.toFixed(3), '仪器高', inst.height.toFixed(3)],
        ['后视', bs.id + ' ' + bs.name, '后视方位角', util.fmtDMS(geo.azim(bs.E - st.E, bs.N - st.N) * 180 / Math.PI, 1), '棱镜高', inst.prismHeight.toFixed(3)],
        ['导出时间', new Date().toLocaleString()],
        [],
        ['目标', '点name', '水平角', '竖直角', '斜距(m)', '平距(m)', '高差(m)', '实测N(m)', '实测E(m)', '实测H(m)', '真值N(m)', '真值E(m)', '真值H(m)', 'ΔN(mm)', 'ΔE(mm)', 'ΔH(mm)', '平面较差(mm)']
      ];
      ids.forEach(function (id) {
        const r = measured[id], t = cpMap[id];
        rows.push([t.id, t.name, util.fmtDMS(r.hAngle, 1), util.fmtDMS(r.vAngle, 1), r.slope.toFixed(3), r.horiz.toFixed(3), r.dH.toFixed(3), r.N.toFixed(3), r.E.toFixed(3), r.H.toFixed(3), t.N.toFixed(3), t.E.toFixed(3), t.H.toFixed(3), (r.dN * 1000).toFixed(1), (r.dE * 1000).toFixed(1), (r.dHc * 1000).toFixed(1), (r.planarErr * 1000).toFixed(1)]);
      });
      util.download('BUCEA-经纬_观测手簿_' + stationId + '.csv', util.toCSV(rows), 'text/csv;charset=utf-8');
      util.toast('观测手簿已导出', 'good');
    }

    /* ---------- 事件绑定 ---------- */
    body.querySelector('#btnStart').addEventListener('click', startStation);
    body.querySelector('#btnBackOverview').addEventListener('click', endStation);
    body.querySelector('#btnOrbitAuto').addEventListener('click', function (e) {
      if (mode !== 'overview') return;
      orbitAuto = !orbitAuto; controls.autoRotate = orbitAuto;
      e.currentTarget.classList.toggle('active', orbitAuto);
    });
    body.querySelector('#btnTopView').addEventListener('click', function () {
      if (mode !== 'overview') { util.toast('请先返回三维概览', 'bad'); return; }
      camera.position.set(0, 700, 2); controls.target.set(0, 0, 10); controls.update();
    });
    body.querySelector('#btnResetView').addEventListener('click', function () {
      if (mode !== 'overview') return;
      camera.position.set(40, 520, 560); controls.target.set(0, 0, 0); controls.update();
    });
    body.querySelector('#btnMeasure').addEventListener('click', computeAimed);
    body.querySelector('#btnExport').addEventListener('click', exportCSV);
    body.querySelector('#selStation').addEventListener('change', function (e) { chooseStation(e.target.value); });
    body.querySelector('#selBack').addEventListener('change', function (e) { chooseBack(e.target.value); });

    let tipIdx = 0;
    body.querySelector('#btnTip').addEventListener('click', function () {
      const tips = YZ.data.tips;
      const tip = tips[(tipIdx++ + 1) % tips.length];
      body.querySelector('#tipText').textContent = tip.text;
      YZ.audio.speak({ src: tip.audio, voice: 'silver', text: tip.text });
    });

    // 画布指针：概览旋转由 OrbitControls 处理，点击用于拾取；测站模式用于环视
    const dom = renderer.domElement;
    let downPos = null;
    dom.style.touchAction = 'none';
    dom.addEventListener('pointerdown', function (e) {
      downPos = { x: e.clientX, y: e.clientY };
      if (mode === 'station') {
        drag = { x: e.clientX, y: e.clientY, yaw: stationLook.yaw, pitch: stationLook.pitch, moved: 0 };
        dom.style.cursor = 'grabbing';
      }
    });
    dom.addEventListener('pointermove', function (e) {
      if (mode === 'station' && drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.moved = Math.abs(dx) + Math.abs(dy);
        stationLook.yaw = drag.yaw - dx * 0.0028;
        stationLook.pitch = util.clamp(drag.pitch - dy * 0.0028, -1.25, 1.25);
        stationLook.targetYaw = stationLook.yaw; stationLook.targetPitch = stationLook.pitch;
      }
    });
    dom.addEventListener('pointerup', function (e) {
      const wasDrag = mode === 'station' && drag && drag.moved > 6;
      drag = null; dom.style.cursor = 'grab';
      if (downPos && Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) < 6 && !wasDrag) {
        handleClick(e.clientX, e.clientY);
      }
      downPos = null;
    });

    function handleClick(cx, cy) {
      const rect = dom.getBoundingClientRect();
      pointer.x = ((cx - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((cy - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = [];
      Object.keys(cpObjects).forEach(function (id) { hits.push(cpObjects[id].hit); });
      const inter = raycaster.intersectObjects(hits, false);
      if (!inter.length) return;
      const cpId = inter[0].object.userData.cpId;
      onCpLabelClick(cpId);
    }

    /* ---------- 帧循环 ---------- */
    function updateLabels() {
      const w = wrap.clientWidth, h = wrap.clientHeight;
      const camDir = new THREE.Vector3(); camera.getWorldDirection(camDir);
      labels.forEach(function (l) {
        let show = true;
        const v = l.pos.clone();
        const dist = v.distanceTo(camera.position);
        if (l.kind === 'building') {
          if (mode === 'station') show = false;
          else if (l.minDist && dist < l.minDist) show = false;
        } else if (l.kind === 'cp') {
          if (mode === 'station') {
            show = (l.cpId !== stationId && l.cpId !== backsightId);
          }
        }
        if (show) {
          const p = v.clone().project(camera);
          if (p.z > 1 || p.z < -1 || Math.abs(p.x) > 1.06 || Math.abs(p.y) > 1.06) show = false;
          else {
            l.el.style.left = ((p.x * 0.5 + 0.5) * w) + 'px';
            l.el.style.top = ((-p.y * 0.5 + 0.5) * h) + 'px';
          }
        }
        l.el.style.display = show ? '' : 'none';
        if (l.kind === 'cp') {
          l.el.className = 'campus-label cp' + (l.cpId === stationId ? ' station' : '') + (l.cpId === backsightId ? ' backsight' : '') + (measured[l.cpId] ? ' measured' : '') + (mode === 'station' ? ' target' : '') + (mode === 'station' && measureTargetId === l.cpId ? ' active' : '');
        }
      });
    }

    function animate() {
      if (disposed) return;
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      wallTime += dt;

      if (flyTween) {
        flyTween.t += dt / flyTween.dur;
        const k = util.easeInOut(Math.min(flyTween.t, 1));
        camera.position.lerpVectors(flyTween.fromPos, flyTween.toPos, k);
        camera.quaternion.slerpQuaternions(flyTween.fromQuat, flyTween.toQuat, k);
        if (flyTween.t >= 1) {
          const cb = flyTween.onDone; flyTween = null;
          if (cb) cb();
          stationLook.yaw = stationLook.targetYaw; stationLook.pitch = stationLook.targetPitch;
        }
      } else if (mode === 'overview') {
        controls.update();
      } else {
        // 测站视角：平滑转动到目标
        stationLook.yaw = util.lerp(stationLook.yaw, stationLook.targetYaw, 0.16);
        stationLook.pitch = util.lerp(stationLook.pitch, stationLook.targetPitch, 0.16);
        camera.rotation.order = 'YXZ';
        camera.rotation.set(stationLook.pitch, stationLook.yaw, 0);
        if (measureTargetId && aimedId !== measureTargetId) {
          if (Math.abs(stationLook.yaw - stationLook.targetYaw) < 0.004 && Math.abs(stationLook.pitch - stationLook.targetPitch) < 0.004) {
            aimedId = measureTargetId; updateAimBar();
          }
        }
      }

      // 控制点标记呼吸与高亮
      const pulse = 1 + Math.sin(wallTime * 3) * 0.08;
      Object.keys(cpObjects).forEach(function (id) {
        const o = cpObjects[id];
        o.glow.scale.setScalar(pulse * (measured[id] ? 0.85 : 1));
        const isKey = id === stationId || id === backsightId || id === measureTargetId;
        o.ring.scale.setScalar(isKey ? 1.25 : 1);
        if (id === stationId && mode === 'station') o.group.visible = false;
        else if (id === backsightId && mode === 'station') o.group.visible = false;
        else o.group.visible = true;
      });

      renderer.render(scene, camera);
      updateLabels();
    }

    /* ---------- 初始化 ---------- */
    resize();
    refreshSelects();
    chooseStation('K5', true);
    // 默认后视选最远点
    setModePill();
    refreshList(); renderObsTable();
    animate();

    function unmount() {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      try { controls.dispose(); renderer.dispose(); } catch (e) {}
      labels.forEach(function (l) { l.el.remove(); });
      YZ.audio.stop(true);
    }
    return { unmount: unmount };
  }

  return { mount: mount, unmount: unmount };
})();