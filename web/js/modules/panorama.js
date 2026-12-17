/* ============================================================
 * 模块：校园全景漫游（360° 全景 · 热点讲解）
 * 依赖：three.min.js
 * ============================================================ */
YZ.views = YZ.views || {};

YZ.views.panorama = (function () {
  const util = YZ.util;
  let stage = null; // 由 campus 页面嵌入时传入 DOM 容器

  function mount(view, opts) {
    opts = opts || {};
    const spots = YZ.data.panoramas;
    let current = 0;
    let selectedHot = null;
    let renderer, scene, camera, sphere, textureLoader;
    let lon = 0, lat = 0, fov = 78;
    let dragging = false, lastX = 0, lastY = 0, moved = 0;
    let raf = null;
    let container, hotspotLayer, infoEl, descEl, canvasWrap;
    let hotEls = [];
    let disposed = false;
    let targetLon = null, targetLat = null;

    const visited = YZ.store.get('panoVisited', []) || [];

    view.innerHTML = `
      <div class="workbench">
        <aside class="panel side-panel">
          <div class="panel-head"><h3>全景视角</h3><span class="chip blue">360°</span></div>
          <div class="side-scroll" id="panoList"></div>
          <div style="padding:12px 14px;border-top:1px solid var(--line);font-size:11.5px;color:var(--muted);line-height:1.6">
            画面依据公开校园实景资料进行 360° 艺术化重建，仅用于教学仿真。
          </div>
        </aside>
        <section class="stage-panel">
          <div class="pano-viewer-wrap" id="panoWrap">
            <div id="panoCanvas" style="position:absolute;inset:0"></div>
            <div id="panoHotLayer" style="position:absolute;inset:0;pointer-events:none"></div>
            <div class="stage-overlay-top">
              <div class="hud-pill"><span>🖱️ 按住拖动环视</span><span>·</span><span>滚轮缩放</span><span>·</span><span>点击热点听讲解</span></div>
              <div class="hud-pill" id="panoPos">方位 <b>0°</b></div>
            </div>
            <div class="pano-desc" id="panoDesc"></div>
            <div class="compass"><i id="compassNeedle"></i><span>N</span></div>
            <div class="pano-info" id="panoInfo"></div>
          </div>
        </section>
      </div>
    `;

    container = view.querySelector('#panoCanvas');
    canvasWrap = view.querySelector('#panoWrap');
    hotspotLayer = view.querySelector('#panoHotLayer');
    infoEl = view.querySelector('#panoInfo');
    descEl = view.querySelector('#panoDesc');

    function renderList() {
      const list = view.querySelector('#panoList');
      list.innerHTML = spots.map(function (s, i) {
        return `<div class="pano-spot ${i === current ? 'active' : ''}" data-i="${i}">
          <div class="pano-thumb" style="background-image:url('${s.image}')"></div>
          <div><b>${s.title}</b><span>${s.subtitle}</span></div>
          ${visited.indexOf(s.id) !== -1 ? '<span class="visited">✓ 已浏览</span>' : ''}
        </div>`;
      }).join('');
      list.querySelectorAll('.pano-spot').forEach(function (el) {
        el.addEventListener('click', function () { loadSpot(parseInt(el.dataset.i, 10)); });
      });
    }

    function initThree() {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      container.appendChild(renderer.domElement);
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 1100);
      textureLoader = new THREE.TextureLoader();
      const geo = new THREE.SphereGeometry(500, 64, 40);
      geo.scale(-1, 1, 1);
      const mat = new THREE.MeshBasicMaterial({ color: 0x0b1424 });
      sphere = new THREE.Mesh(geo, mat);
      sphere.rotation.y = -Math.PI / 2;
      scene.add(sphere);

      bindPointer();
      resize();
      window.addEventListener('resize', resize);
      animate();
    }

    function resize() {
      if (!renderer || !canvasWrap) return;
      const w = canvasWrap.clientWidth || 800;
      const h = canvasWrap.clientHeight || 560;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    function bindPointer() {
      const el = renderer.domElement;
      el.style.touchAction = 'none';
      el.style.cursor = 'grab';
      el.addEventListener('pointerdown', function (e) {
        dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; targetLon = null;
        el.setPointerCapture && el.setPointerCapture(e.pointerId);
        el.style.cursor = 'grabbing';
      });
      el.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        const dx = e.clientX - lastX, dy = e.clientY - lastY;
        lastX = e.clientX; lastY = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
        lon -= dx * 0.11;
        lat += dy * 0.11;
        lat = util.clamp(lat, -85, 85);
      });
      function up() { dragging = false; el.style.cursor = 'grab'; }
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('wheel', function (e) {
        e.preventDefault();
        fov = util.clamp(fov + (e.deltaY > 0 ? 3 : -3), 42, 95);
      }, { passive: false });
    }

    function lookDir(yawDeg, pitchDeg) {
      const y = THREE.MathUtils.degToRad(yawDeg), p = THREE.MathUtils.degToRad(pitchDeg);
      return new THREE.Vector3(Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));
    }

    function loadSpot(i) {
      current = i;
      const s = spots[i];
      renderer.domElement.style.opacity = '0.35';
      textureLoader.load(s.image, function (tex) {
        if (disposed) return;
        tex.colorSpace = THREE.SRGBColorSpace || tex.colorSpace;
        tex.minFilter = THREE.LinearFilter;
        sphere.material.map = tex;
        sphere.material.color.set(0xffffff);
        sphere.material.needsUpdate = true;
        renderer.domElement.style.opacity = '1';
      });
      lon = 0; lat = 0; fov = 78; targetLon = null; targetLat = null;
      selectedHot = null;
      infoEl.classList.remove('show');
      YZ.store.addToSet('panoVisited', s.id);
      const idx = visited.indexOf(s.id); if (idx === -1) visited.push(s.id);
      renderList();
      descEl.innerHTML = `<h4>${s.title}</h4><p>${s.desc}</p>
        <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-sm btn-primary" id="btnPanoNarr">▶ 听导览讲解</button>
          <button class="btn btn-sm btn-soft" id="btnPanoNext">下一个视角 →</button>
        </div>`;
      descEl.querySelector('#btnPanoNarr').addEventListener('click', function () {
        YZ.audio.speak({ src: s.audio, voice: 'herta', text: s.narration });
      });
      descEl.querySelector('#btnPanoNext').addEventListener('click', function () {
        loadSpot((current + 1) % spots.length);
      });
      buildHotspots(s);
    }

    function buildHotspots(s) {
      hotspotLayer.innerHTML = '';
      hotEls = s.hotspots.map(function (h, idx) {
        const el = document.createElement('div');
        el.className = 'pano-hotspot';
        el.innerHTML = `<span class="dot">${idx + 1}</span><span>${h.title}</span>`;
        el.addEventListener('click', function (e) { e.stopPropagation(); selectHot(h.id); });
        hotspotLayer.appendChild(el);
        return { el: el, h: h };
      });
    }

    function selectHot(id) {
      const s = spots[current];
      const h = s.hotspots.find(function (x) { return x.id === id; });
      if (!h) return;
      selectedHot = id;
      hotEls.forEach(function (o) { o.el.classList.toggle('active', o.h.id === id); });
      // 转动视角对准热点
      targetLon = h.yaw; targetLat = h.pitch;
      lon = normalizeLonNear(lon, h.yaw);
      infoEl.innerHTML = `<h3>${h.title}</h3><p>${h.text}</p>
        <div class="info-actions">
          <button class="btn btn-sm btn-primary" id="btnHotNarr">▶ 语音讲解</button>
          <button class="btn btn-sm btn-soft" data-close-hot>收起</button>
        </div>`;
      infoEl.classList.add('show');
      infoEl.querySelector('#btnHotNarr').addEventListener('click', function () {
        YZ.audio.speak({ src: h.audio, voice: 'herta', text: h.narration });
      });
      infoEl.querySelector('[data-close-hot]').addEventListener('click', function () {
        infoEl.classList.remove('show'); selectedHot = null;
        hotEls.forEach(function (o) { o.el.classList.remove('active'); });
      });
      YZ.store.addToSet('panoHotspots', h.id);
    }

    function normalizeLonNear(cur, target) {
      const base = Math.floor((cur + 180) / 360) * 360;
      let a = base + target;
      if (Math.abs(a - cur) > 180) a = a - Math.sign(a - cur) * 360;
      return a;
    }

    function animate() {
      if (disposed) return;
      raf = requestAnimationFrame(animate);
      if (targetLon !== null) {
        lon = util.lerp(lon, normalizeLonNear(lon, targetLon), 0.09);
        lat = util.lerp(lat, targetLat, 0.09);
        if (Math.abs(lon - normalizeLonNear(lon, targetLon)) < 0.05 && Math.abs(lat - targetLat) < 0.05) { targetLon = null; targetLat = null; }
      }
      camera.fov = util.lerp(camera.fov, fov, 0.18);
      camera.updateProjectionMatrix();
      const dir = lookDir(lon, lat);
      camera.lookAt(dir);
      renderer.render(scene, camera);

      // 更新热点位置
      const w = canvasWrap.clientWidth, h = canvasWrap.clientHeight;
      hotEls.forEach(function (o) {
        const v = lookDir(o.h.yaw, o.h.pitch);
        const p = v.clone().project(camera);
        const inFront = v.dot(dir) > 0.05;
        if (!inFront || p.z > 1 || Math.abs(p.x) > 1.15 || Math.abs(p.y) > 1.15) {
          o.el.style.opacity = '0';
          o.el.style.pointerEvents = 'none';
        } else {
          o.el.style.opacity = selectedHot && selectedHot !== o.h.id ? '.45' : '1';
          o.el.style.pointerEvents = 'auto';
          o.el.style.left = ((p.x * 0.5 + 0.5) * w) + 'px';
          o.el.style.top = ((-p.y * 0.5 + 0.5) * h) + 'px';
        }
      });
      // 方位显示与指南针
      const az = ((lon % 360) + 360) % 360;
      const posEl = view.querySelector('#panoPos b'); if (posEl) posEl.textContent = az.toFixed(0) + '°';
      const needle = view.querySelector('#compassNeedle'); if (needle) needle.style.transform = 'rotate(' + (-az) + 'deg)';
    }

    initThree();
    renderList();
    loadSpot(typeof opts.spot === 'number' ? opts.spot : 0);

    function unmount() {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      YZ.audio.stop(true);
    }

    return { unmount: unmount };
  }

  return { mount: mount };
})();