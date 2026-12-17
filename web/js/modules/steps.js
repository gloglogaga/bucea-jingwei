/* ============================================================
 * 模块：实操步骤训练（10 步标准流程 + 对中 / 整平互动小游戏）
 * 讲解员：阮·梅（克隆音色）
 * ============================================================ */
YZ.views = YZ.views || {};

YZ.views.steps = (function () {
  const util = YZ.util;
  const steps = YZ.data.steps;

  let current = null;
  function mount(view, opts) {
    current = mountInner(view, opts || {});
  }

  function mountInner(view, opts) {
    let disposed = false, raf = null;
    let idx = opts.step ? Math.max(0, steps.findIndex(function (s) { return s.id === opts.step; })) : 0;
    if (idx < 0) idx = 0;
    let done = YZ.store.get('stepsDone', []) || [];
    let gameCleanup = null;

    view.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">FIELD PRACTICE · 实操训练</div>
          <h1>全站仪标准操作 · 10 步实训 <small>按流程一步步学会：安置 → 对中 → 整平 → 瞄准 → 定向 → 测量</small></h1>
          <p>左侧选择步骤，中间查看示意图或完成互动练习，右侧阅读操作要点并听阮·梅逐条讲解。</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <span class="chip green" id="stepProgressChip">已完成 0/10</span>
          <span class="chip pink">音色：阮·梅</span>
        </div>
      </div>
      <div class="step-layout">
        <aside class="panel step-list" id="stepList"></aside>
        <section class="step-stage">
          <div class="step-stage-head">
            <div class="step-kicker" id="stepKicker"></div>
            <h2 id="stepTitle"></h2>
            <p id="stepGoal"></p>
          </div>
          <div class="step-stage-body" id="stepBody"></div>
          <div class="step-stage-foot">
            <button class="btn btn-sm btn-soft" id="btnPrev">← 上一步</button>
            <div class="step-dots" id="stepDots"></div>
            <button class="btn btn-sm btn-primary" id="btnNext">下一步 →</button>
          </div>
        </section>
        <aside class="step-side">
          <div class="panel step-card">
            <h4>🛠 操作要点</h4>
            <ul class="step-ops" id="stepOps"></ul>
            <div class="step-key" id="stepKey"></div>
            <div class="step-warn" id="stepWarn"></div>
          </div>
          <div class="panel step-card">
            <h4>🔊 语音讲解 · 阮·梅</h4>
            <div class="pd-audio" id="stepNar" style="margin-top:0"></div>
            <div class="pd-actions" style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
              <button class="btn btn-sm btn-primary" id="btnStepAudio">▶ 听本步讲解</button>
              <button class="btn btn-sm btn-soft" id="btnDone">✓ 完成本步</button>
            </div>
          </div>
        </aside>
      </div>
    `;
    const listEl = view.querySelector('#stepList');
    const bodyEl = view.querySelector('#stepBody');

    view.querySelector('#btnPrev').addEventListener('click', function () { go(idx - 1); });
    view.querySelector('#btnNext').addEventListener('click', function () { go(idx + 1); });
    view.querySelector('#btnStepAudio').addEventListener('click', function () { speakStep(); });
    view.querySelector('#btnDone').addEventListener('click', function () { markDone(steps[idx].id, true); });

    function speakStep() {
      const s = steps[idx];
      YZ.audio.speak({ src: s.audio, voice: 'ruanmei', text: s.narration });
    }

    function markDone(id, silent) {
      if (done.indexOf(id) === -1) {
        done.push(id);
        YZ.store.set('stepsDone', done);
        if (!silent) util.toast('已完成：' + steps.find(function (s) { return s.id === id; }).title, 'good');
      }
      renderList(); renderDots(); updateChip();
      if (silent && idx < steps.length - 1) {
        // 仅在按钮点击时提示
      }
    }

    function updateChip() {
      view.querySelector('#stepProgressChip').textContent = '已完成 ' + done.length + '/10';
    }

    function renderList() {
      listEl.innerHTML = steps.map(function (s, i) {
        const cls = ['step-item'];
        if (i === idx) cls.push('active');
        if (done.indexOf(s.id) !== -1) cls.push('done');
        return `<div class="${cls.join(' ')}" data-i="${i}">
          <span class="n">${done.indexOf(s.id) !== -1 && i !== idx ? '✓' : s.no}</span>
          <div><b>${s.title}</b><span>${s.en}</span></div>
          ${done.indexOf(s.id) !== -1 ? '<span class="done-mark">✓</span>' : ''}
        </div>`;
      }).join('');
      listEl.querySelectorAll('.step-item').forEach(function (el) {
        el.addEventListener('click', function () { go(parseInt(el.dataset.i, 10)); });
      });
    }

    function renderDots() {
      view.querySelector('#stepDots').innerHTML = steps.map(function (s, i) {
        const c = i === idx ? 'on' : (done.indexOf(s.id) !== -1 ? 'done' : '');
        return `<i class="${c}"></i>`;
      }).join('');
    }

    function go(i) {
      if (i < 0 || i >= steps.length) return;
      idx = i;
      renderStep(true);
    }

    function renderStep(scrollTop) {
      const s = steps[idx];
      if (gameCleanup) { try { gameCleanup(); } catch (e) {} gameCleanup = null; }
      if (raf) { cancelAnimationFrame(raf); raf = null; }

      listEl.querySelectorAll('.step-item').forEach(function (el, i) { el.classList.toggle('active', i === idx); });
      renderList(); renderDots();
      view.querySelector('#stepKicker').textContent = `STEP ${String(s.no).padStart(2, '0')} / 10 · ${s.en.toUpperCase()}`;
      view.querySelector('#stepTitle').textContent = s.title;
      view.querySelector('#stepGoal').textContent = '目标：' + s.goal;
      view.querySelector('#stepOps').innerHTML = s.ops.map(function (o) { return `<li>${o}</li>`; }).join('');
      view.querySelector('#stepKey').innerHTML = '💡 <b>关键：</b>' + s.key;
      view.querySelector('#stepWarn').innerHTML = '⚠️ <b>易错：</b>' + s.warning;
      view.querySelector('#stepNar').textContent = '🎙️ “' + s.narration + '”';
      view.querySelector('#btnPrev').disabled = idx === 0;
      view.querySelector('#btnNext').disabled = idx === steps.length - 1;
      view.querySelector('#btnDone').textContent = done.indexOf(s.id) !== -1 ? '✓ 已完成（可重听）' : '✓ 完成本步';
      view.querySelector('#btnDone').disabled = done.indexOf(s.id) !== -1;
      if (s.game) {
        view.querySelector('#stepGoal').textContent = '目标：' + s.goal + '（完成下方小游戏即视为掌握）';
      }

      // 主体
      if (s.game === 'center') {
        bodyEl.innerHTML = `<div class="game-wrap"><canvas id="gameCanvas" width="560" height="420"></canvas>
          <div class="game-hud">
            <span class="hud-pill">偏差 <b id="gDev">--</b></span>
            <span class="hud-pill">限差 <b>2.0 mm</b></span>
            <span class="hud-pill" id="gState">按住红色激光点拖动</span>
            <button class="btn btn-xs btn-soft" id="gReset">重新开始</button>
          </div></div>`;
        gameCleanup = initCenterGame(bodyEl, s, function () { markDone(s.id, false); });
      } else if (s.game === 'level') {
        bodyEl.innerHTML = `<div class="game-wrap"><canvas id="gameCanvas" width="560" height="420"></canvas>
          <div class="game-hud" id="levelHud">
            <span class="hud-pill">阶段 <b id="lStage">1/2</b></span>
            <span class="hud-pill">气泡偏差 <b id="lOff">--</b> 格</span>
            <button class="btn btn-xs btn-ghost" id="lCW">↻ 顺时针转</button>
            <button class="btn btn-xs btn-ghost" id="lCCW">↺ 逆时针转</button>
            <button class="btn btn-xs btn-soft" id="gReset">重新开始</button>
          </div></div>`;
        gameCleanup = initLevelGame(bodyEl, s, function () { markDone(s.id, false); });
      } else {
        bodyEl.innerHTML = `<div class="step-illus">${illustration(s.id)}</div>`;
      }
      updateChip();
      if (scrollTop) window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    /* ======================================================
     * 对中游戏：拖动激光点，使其落入测站点 2 mm 限差圈
     * ====================================================== */
    function initCenterGame(root, step, onWin) {
      const cv = root.querySelector('#gameCanvas');
      const ctx = cv.getContext('2d');
      const W = cv.width, H = cv.height;
      const cx = W / 2, cy = H / 2 + 6;
      const PX_PER_MM = 1.0; // 画布 1px = 1mm（放大视图）
      let off = { x: (Math.random() > 0.5 ? 1 : -1) * (150 + Math.random() * 60), y: (Math.random() > 0.5 ? 1 : -1) * (90 + Math.random() * 50) };
      let dragging = false, win = false, winAt = 0, started = false;
      const el = root.querySelector('#gDev'), st = root.querySelector('#gState');

      function draw() {
        ctx.clearRect(0, 0, W, H);
        // 背景网格
        ctx.fillStyle = '#081222'; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(90,140,200,.14)'; ctx.lineWidth = 1;
        for (let x = 0; x <= W; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (let y = 0; y <= H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        // 铺装纹理
        ctx.fillStyle = 'rgba(120,160,210,.06)'; ctx.beginPath(); ctx.arc(cx, cy, 170, 0, Math.PI * 2); ctx.fill();
        // 限差圈（2mm）
        ctx.save();
        ctx.strokeStyle = win ? '#34d399' : '#fbbf24'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(cx, cy, 2 * PX_PER_MM + 5, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = win ? 'rgba(52,211,153,.16)' : 'rgba(251,191,36,.10)'; ctx.fill();
        ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(cx, cy, 2 * PX_PER_MM, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        // 测站点标志（十字 + 圆）
        ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(cx - 16, cy); ctx.lineTo(cx + 16, cy); ctx.moveTo(cx, cy - 16); ctx.lineTo(cx, cy + 16); ctx.stroke();
        ctx.fillStyle = 'rgba(125,211,252,.85)'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
        ctx.fillText('测站点标志（真值）', cx + 20, cy - 16);

        // 激光点
        const px = cx + off.x * PX_PER_MM, py = cy - off.y * PX_PER_MM;
        if (!win) {
          // 十字丝细线
          ctx.strokeStyle = 'rgba(251,113,133,.35)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.moveTo(0, py); ctx.lineTo(W, py); ctx.stroke();
        }
        const grd = ctx.createRadialGradient(px, py, 0, px, py, 22);
        grd.addColorStop(0, 'rgba(255,70,90,.95)'); grd.addColorStop(0.4, 'rgba(255,60,80,.45)'); grd.addColorStop(1, 'rgba(255,60,80,0)');
        ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(px, py, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff3b4e'; ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
        if (dragging) { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(px, py, 13, 0, Math.PI * 2); ctx.stroke(); }

        // 文字
        ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(142,163,196,.9)'; ctx.font = '12px sans-serif';
        ctx.fillText('放大视图：1 px = 1 mm', 14, 22);
        ctx.textAlign = 'right';
        ctx.fillText('拖拽红点 / 方向键微调（按住 Shift 更慢）', W - 14, 22);

        if (win) {
          ctx.fillStyle = 'rgba(6,20,20,.72)'; ctx.fillRect(cx - 168, cy + 108, 336, 50);
          ctx.strokeStyle = 'rgba(52,211,153,.7)'; ctx.strokeRect(cx - 168, cy + 108, 336, 50);
          ctx.fillStyle = '#6ee7b7'; ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('✓ 对中完成！偏差 ' + dev() + ' mm ≤ 2 mm', cx, cy + 140);
        }
      }

      function dev() { return (Math.hypot(off.x, off.y)).toFixed(1); }

      function updateHud() {
        if (win) return;
        const d = Math.hypot(off.x, off.y);
        el.textContent = dev() + ' mm';
        el.className = d < 8 ? 'good' : (d < 40 ? 'amber' : '');
        if (!started) st.textContent = '按住红色激光点拖动';
        else if (d > 60) st.textContent = '偏差较大 → 伸缩三脚架架腿';
        else if (d > 8) st.textContent = '接近了 → 松开中心螺旋平移架头 / 轻挪架腿';
        else st.textContent = '很近了 → 按住 Shift 慢速微调';
      }

      function pos(e) {
        const r = cv.getBoundingClientRect();
        const cx0 = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
        const cy0 = (e.touches ? e.touches[0].clientY : e.clientY) - r.top;
        return { x: cx0 * W / r.width, y: cy0 * H / r.height };
      }
      function onDown(e) {
        if (win) return;
        const p = pos(e);
        const px = cx + off.x * PX_PER_MM, py = cy - off.y * PX_PER_MM;
        if (Math.hypot(p.x - px, p.y - py) < 28) {
          dragging = true; started = true; cv.style.cursor = 'grabbing';
          if (e.touches) e.preventDefault();
        }
      }
      function onMove(e) {
        if (!dragging || win) return;
        const p = pos(e);
        const k = e.shiftKey ? 0.25 : 1;
        off.x += (p.x - (cx + off.x * PX_PER_MM)) * k;
        off.y += -(p.y - (cy - off.y * PX_PER_MM)) * k;
        // 限制在画布内
        off.x = util.clamp(off.x, -W / 2 + 20, W / 2 - 20);
        off.y = util.clamp(off.y, -H / 2 + 20, H / 2 - 20);
        // 磁吸到标志中心（方便操作）
        if (Math.hypot(off.x, off.y) < 9) { off.x *= 0.82; off.y *= 0.82; }
        updateHud(); draw();
        if (e.touches) e.preventDefault();
      }
      function onUp() {
        if (dragging && Math.hypot(off.x, off.y) <= 2.0) triggerWin();
        dragging = false; cv.style.cursor = 'grab';
      }
      function triggerWin() {
        if (win) return;
        win = true; winAt = performance.now();
        st.innerHTML = '<b class="good">✓ 已对中（2 mm 内）</b>';
        draw(); onWin();
        util.toast('对中完成！偏差 ' + dev() + ' mm，满足 2 mm 限差', 'good');
      }
      function onKey(e) {
        if (win) return;
        const step = e.shiftKey ? 0.5 : 4;
        let used = true;
        if (e.key === 'ArrowLeft') off.x -= step;
        else if (e.key === 'ArrowRight') off.x += step;
        else if (e.key === 'ArrowUp') off.y += step;
        else if (e.key === 'ArrowDown') off.y -= step;
        else used = false;
        if (used) {
          e.preventDefault(); started = true;
          if (Math.hypot(off.x, off.y) <= 2.0) triggerWin(); else { updateHud(); draw(); }
        }
      }
      function reset() {
        win = false; dragging = false; started = false;
        off = { x: (Math.random() > 0.5 ? 1 : -1) * (150 + Math.random() * 60), y: (Math.random() > 0.5 ? 1 : -1) * (90 + Math.random() * 50) };
        st.textContent = '按住红色激光点拖动'; el.textContent = '--'; el.className = '';
        draw();
      }

      cv.addEventListener('mousedown', onDown); window.addEventListener('mousemove', onMove); window.addEventListener('mouseup', onUp);
      cv.addEventListener('touchstart', onDown, { passive: false }); cv.addEventListener('touchmove', onMove, { passive: false }); cv.addEventListener('touchend', onUp);
      window.addEventListener('keydown', onKey);
      root.querySelector('#gReset').addEventListener('click', reset);
      cv.style.cursor = 'grab';
      draw(); updateHud();

      return function () {
        window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp);
        window.removeEventListener('keydown', onKey);
      };
    }

    /* ======================================================
     * 整平游戏：左手拇指法则 —— 两个脚螺旋联调，再转 90° 调第三个
     * ====================================================== */
    function initLevelGame(root, step, onWin) {
      const cv = root.querySelector('#gameCanvas');
      const ctx = cv.getContext('2d');
      const W = cv.width, H = cv.height;
      let stage = 1;               // 1: A/B 双脚螺旋  2: C 单脚螺旋
      let offset = 0;              // 气泡偏差（格），+ 向右 / - 向左
      let win = false;
      let animAngle = 0;           // 照准部旋转角度（用于阶段切换动画）
      let switching = false, switchT = 0;
      let startOffset = null;
      let moves = 0;
      const elStage = root.querySelector('#lStage'), elOff = root.querySelector('#lOff');

      // 三个脚螺旋（120° 分布）：A 左前、B 右前、C 后
      const screws = [
        { id: 'A', ang: Math.PI * 0.75, label: '①' },
        { id: 'B', ang: Math.PI * 0.25, label: '②' },
        { id: 'C', ang: -Math.PI * 0.5, label: '③' }
      ];

      function randOff() {
        const sgn = Math.random() > 0.5 ? 1 : -1;
        return sgn * (1.2 + Math.random() * 1.3); // ±1.2 ~ ±2.5 格
      }
      function resetStage() {
        offset = randOff(); startOffset = offset; moves = 0;
      }

      function draw() {
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#081222'; ctx.fillRect(0, 0, W, H);
        const cx = 168, cy = 218, R = 118;

        // 顶部仪器俯视：照准部 + 水准器
        ctx.save();
        ctx.translate(cx, cy);
        // 基座圆
        ctx.fillStyle = 'rgba(56,189,248,.08)'; ctx.strokeStyle = 'rgba(125,185,240,.5)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, R + 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // 三个脚螺旋
        screws.forEach(function (s) {
          const active = (stage === 1 && s.id !== 'C') || (stage === 2 && s.id === 'C');
          const x = Math.cos(s.ang) * (R + 8), y = Math.sin(s.ang) * (R + 8);
          ctx.fillStyle = active ? '#fbbf24' : 'rgba(120,140,165,.45)';
          ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = active ? '#2a1800' : '#0b1424'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(s.label, x, y + 1);
          // 旋转方向箭头提示
          if (active) {
            ctx.strokeStyle = 'rgba(251,191,36,.7)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(x, y, 23, 0.3, 2.2); ctx.stroke();
            ctx.beginPath(); ctx.arc(x, y, 23, 3.4, 5.3); ctx.stroke();
          }
        });

        // 照准部（随阶段旋转 90°）
        ctx.save();
        ctx.rotate(animAngle);
        // 照准部底座
        ctx.fillStyle = 'rgba(227,231,233,.16)'; ctx.strokeStyle = 'rgba(227,231,233,.75)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, R * 0.62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // 望远镜（俯视，沿 +x 方向）
        ctx.fillStyle = '#dfe3e6';
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-R * 0.35, -15, R * 1.2, 30, 8) : ctx.rect(-R * 0.35, -15, R * 1.2, 30); ctx.fill();
        ctx.fillStyle = '#2f353c'; ctx.beginPath(); ctx.arc(R * 0.85, 0, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7dd3fc'; ctx.beginPath(); ctx.arc(R * 0.85, 0, 6, 0, Math.PI * 2); ctx.fill();
        // 管水准器（与望远镜垂直，横跨基座）
        const tubeW = R * 1.25, tubeH = 26;
        ctx.save();
        ctx.translate(0, -R * 0.5);
        ctx.fillStyle = 'rgba(6,16,30,.95)'; ctx.strokeStyle = stage === 1 ? '#fbbf24' : '#38bdf8'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-tubeW / 2, -tubeH / 2, tubeW, tubeH, 13) : ctx.rect(-tubeW / 2, -tubeH / 2, tubeW, tubeH); ctx.fill(); ctx.stroke();
        // 分划线
        ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.5;
        [-0.5, 0.5].forEach(function (k) { ctx.beginPath(); ctx.moveTo(tubeW * k * 0.55, -9); ctx.lineTo(tubeW * k * 0.55, 9); ctx.stroke(); });
        ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(0, 11); ctx.stroke();
        // 气泡（1 格 = 36 px）
        const bx = util.clamp(offset * 36, -tubeW / 2 + 14, tubeW / 2 - 14);
        const grd = ctx.createRadialGradient(bx - 3, -3, 1, bx, 0, 11);
        grd.addColorStop(0, '#e8fff8'); grd.addColorStop(0.7, '#5eead4'); grd.addColorStop(1, '#0f766e');
        ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(bx, 0, 10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#062a26'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.restore();
        ctx.restore(); // 照准部旋转结束
        ctx.restore();

        // 右侧说明面板
        const px = 318, py = 84;
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#7dd3fc'; ctx.font = 'bold 15px sans-serif';
        ctx.fillText(stage === 1 ? '阶段 1 · 双脚螺旋联调' : '阶段 2 · 转 90° 调第三脚螺旋', px, py);
        ctx.fillStyle = '#8ea3c4'; ctx.font = '12.5px sans-serif';
        const lines1 = ['使管水准器平行于脚螺旋 ①② 的连线', '两手同时向内或向外旋转 ①②', '左手拇指往哪转，气泡就往哪走'];
        const lines2 = ['照准部旋转 90°，此时水准器平行于 ③ 方向', '只转动脚螺旋 ③', '气泡居中后，各方向复查一次即完成精平'];
        (stage === 1 ? lines1 : lines2).forEach(function (t, i) { ctx.fillText('· ' + t, px, py + 26 + i * 22); });

        // 偏差指示条
        ctx.fillStyle = 'rgba(6,16,30,.9)'; ctx.strokeStyle = 'rgba(125,160,210,.3)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(px, 232, 216, 92, 12) : ctx.rect(px, 232, 216, 92); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#8ea3c4'; ctx.font = '12px sans-serif'; ctx.fillText('气泡偏离中心：', px + 14, 256);
        ctx.fillStyle = Math.abs(offset) <= 0.15 ? '#34d399' : (Math.abs(offset) <= 0.6 ? '#fbbf24' : '#fb7185');
        ctx.font = 'bold 34px Consolas, monospace';
        ctx.fillText((offset >= 0 ? '+' : '') + offset.toFixed(2) + ' 格', px + 14, 296);
        ctx.fillStyle = '#8ea3c4'; ctx.font = '12px sans-serif';
        ctx.fillText('居中标准：|偏差| ≤ 0.15 格', px + 14, 316);

        // 底部状态
        ctx.textAlign = 'left';
        if (win) {
          ctx.fillStyle = '#6ee7b7'; ctx.font = 'bold 16px sans-serif';
          ctx.fillText('✓ 精平完成！两次居中，精平掌握！', 24, 394);
        } else if (Math.abs(offset) <= 0.15) {
          ctx.fillStyle = '#6ee7b7'; ctx.font = 'bold 15px sans-serif';
          if (stage === 1 && !switching) ctx.fillText('✓ 阶段 1 居中！正在转动照准部 90°…', 24, 394);
          else if (stage === 2) ctx.fillText('✓ 气泡已居中', 24, 394);
        } else {
          ctx.fillStyle = '#8ea3c4'; ctx.font = '13px sans-serif';
          ctx.fillText(stage === 1 ? '提示：两手同时“向内”或“向外”转动 ①②（用下方按钮）' : '提示：只转动脚螺旋 ③，气泡居中即完成精平', 24, 394);
        }
        // 阶段进度点
        ctx.fillStyle = stage === 1 ? '#fbbf24' : '#34d399'; ctx.beginPath(); ctx.arc(28, 30, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = stage === 2 ? '#34d399' : 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.arc(48, 30, 6, 0, Math.PI * 2); ctx.fill();
      }

      function updateHud() {
        elStage.textContent = stage + '/2' + (win ? ' ✓' : '');
        elOff.textContent = (offset >= 0 ? '+' : '') + offset.toFixed(2);
        elOff.className = Math.abs(offset) <= 0.15 ? 'good' : (Math.abs(offset) <= 0.6 ? 'amber' : '');
      }

      // 操作：dir = +1 顺时针（拇指向右/向内使气泡右移），-1 逆时针
      function turn(dir) {
        if (win || switching) return;
        moves++;
        offset += dir * 0.45;
        offset = util.clamp(offset, -3.2, 3.2);
        updateHud(); draw();
        if (Math.abs(offset) <= 0.15) {
          if (stage === 1) {
            switching = true; switchT = 0;
            startSwitchAnim();
          } else {
            win = true; draw();
            root.querySelector('#lStage').textContent = '2/2 ✓';
            util.toast('精平完成！两次居中，共计 ' + moves + ' 次微调', 'good');
            onWin();
          }
        }
      }

      function startSwitchAnim() {
        const t0 = performance.now();
        function tick(now) {
          if (disposed) return;
          const k = Math.min((now - t0) / 900, 1);
          animAngle = util.easeInOut(k) * Math.PI / 2;
          draw();
          if (k < 1) raf = requestAnimationFrame(tick);
          else {
            stage = 2; animAngle = Math.PI / 2; switching = false;
            resetStage();
            updateHud(); draw();
            util.toast('阶段 2：照准部已转 90°，请转动脚螺旋 ③', '');
          }
        }
        raf = requestAnimationFrame(tick);
      }

      function reset() {
        if (raf) { cancelAnimationFrame(raf); raf = null; }
        stage = 1; animAngle = 0; switching = false; win = false;
        resetStage(); updateHud(); draw();
      }

      root.querySelector('#lCW').addEventListener('click', function () { turn(1); });
      root.querySelector('#lCCW').addEventListener('click', function () { turn(-1); });
      root.querySelector('#gReset').addEventListener('click', reset);
      resetStage(); updateHud(); draw();

      return function () { if (raf) { cancelAnimationFrame(raf); raf = null; } };
    }

    /* ======================================================
     * 步骤示意图（内联 SVG）
     * ====================================================== */
    function illustration(id) {
      const A = '#38bdf8', B = '#2dd4bf', Y = '#fbbf24', P = '#f472b6', W = '#e8f0fc', M = '#8ea3c4', D = '#0b1729';
      const svgOpen = '<svg viewBox="0 0 560 380" xmlns="http://www.w3.org/2000/svg" font-family="PingFang SC, Microsoft YaHei, sans-serif">';
      const gridDefs = `<defs>
        <pattern id="g" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="rgba(120,170,230,.10)" stroke-width="1"/></pattern>
        <marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="${Y}"/></marker>
        <marker id="arB" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="${A}"/></marker>
        <radialGradient id="bub" cx="35%" cy="35%"><stop offset="0" stop-color="#eafff9"/><stop offset=".7" stop-color="#5eead4"/><stop offset="1" stop-color="#0f766e"/></radialGradient>
        <linearGradient id="legG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d9b27a"/><stop offset="1" stop-color="#b98a52"/></linearGradient>
      </defs><rect width="560" height="380" fill="url(#g)"/>`;

      if (id === 'tripod') {
        return svgOpen + gridDefs + `
          <line x1="280" y1="40" x2="280" y2="360" stroke="${A}" stroke-width="1.5" stroke-dasharray="5 5" opacity=".7"/>
          <ellipse cx="280" cy="352" rx="120" ry="14" fill="rgba(56,189,248,.10)" stroke="${A}" stroke-dasharray="4 4" stroke-width="1.5"/>
          <circle cx="280" cy="352" r="6" fill="${Y}"/><text x="296" y="358" fill="${Y}" font-size="13">测站点</text>
          <line x1="280" y1="128" x2="168" y2="344" stroke="url(#legG)" stroke-width="11" stroke-linecap="round"/>
          <line x1="280" y1="128" x2="392" y2="344" stroke="url(#legG)" stroke-width="11" stroke-linecap="round"/>
          <line x1="280" y1="128" x2="280" y2="348" stroke="#a57a48" stroke-width="9" stroke-linecap="round" opacity=".85"/>
          <rect x="236" y="112" width="88" height="20" rx="8" fill="#40474f" stroke="${W}" stroke-width="2"/>
          <circle cx="280" cy="122" r="6" fill="${Y}"/>
          <path d="M128 344 l0 -14 M120 336 l16 0" stroke="${W}" stroke-width="4" stroke-linecap="round"/>
          <path d="M432 344 l0 -14 M424 336 l16 0" stroke="${W}" stroke-width="4" stroke-linecap="round"/>
          <path d="M280 342 l0 -14 M272 334 l16 0" stroke="${W}" stroke-width="4" stroke-linecap="round"/>
          <path d="M330 132 q40 -22 62 4" fill="none" stroke="${Y}" stroke-width="2.5" marker-end="url(#ar)"/>
          <text x="404" y="128" fill="${Y}" font-size="14">架头大致水平</text>
          <text x="70" y="120" fill="${A}" font-size="14">等边三角形张开</text>
          <text x="70" y="142" fill="${M}" font-size="12.5">架头高度与胸口齐平</text>
          <text x="70" y="164" fill="${M}" font-size="12.5">脚尖用力踩实地面</text>
          <line x1="180" y1="124" x2="232" y2="124" stroke="${A}" stroke-width="2" marker-end="url(#arB)"/>
        ` + '</svg>';
      }
      if (id === 'mount') {
        return svgOpen + gridDefs + `
          <line x1="280" y1="310" x2="200" y2="372" stroke="url(#legG)" stroke-width="11" stroke-linecap="round"/>
          <line x1="280" y1="310" x2="360" y2="372" stroke="url(#legG)" stroke-width="11" stroke-linecap="round"/>
          <line x1="280" y1="310" x2="280" y2="372" stroke="#a57a48" stroke-width="9" stroke-linecap="round"/>
          <rect x="232" y="294" width="96" height="20" rx="8" fill="#40474f" stroke="${W}" stroke-width="2"/>
          <line x1="280" y1="300" x2="280" y2="268" stroke="${Y}" stroke-width="5" stroke-dasharray="4 4"/>
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 -12; 0 2; 0 -12" dur="2.2s" repeatCount="indefinite"/>
            <rect x="222" y="196" width="116" height="42" rx="8" fill="#e9ecec" stroke="#9aa6b2" stroke-width="2"/>
            <rect x="222" y="232" width="116" height="16" rx="4" fill="#2f353c"/>
            <circle cx="252" cy="262" r="8" fill="#d7b25a"/><circle cx="308" cy="262" r="8" fill="#d7b25a"/>
            <path d="M236 196 q44 -46 88 0" fill="none" stroke="#3a4047" stroke-width="8" stroke-linecap="round"/>
            <rect x="240" y="166" width="80" height="34" rx="14" fill="#eef1f2" stroke="#9aa6b2" stroke-width="2"/>
            <circle cx="240" cy="183" r="10" fill="#1b4d78"/>
            <rect x="322" y="170" width="26" height="24" rx="4" fill="#2a2f34"/>
            <rect x="246" y="186" width="44" height="26" rx="3" fill="#0a2231" stroke="#1f6f96"/>
            <text x="350" y="160" fill="${A}" font-size="13">提柄 / 基座</text>
            <text x="350" y="180" fill="${M}" font-size="12.5">连接螺旋对准并旋紧</text>
          </g>
          <text x="70" y="210" fill="${Y}" font-size="14">② 对准中心螺旋</text>
          <text x="70" y="232" fill="${M}" font-size="12.5">③ 检查基座锁紧钮</text>
          <text x="70" y="254" fill="${M}" font-size="12.5">禁止只抓望远镜</text>
        ` + '</svg>';
      }
      if (id === 'center') {
        return svgOpen + gridDefs + `
          <text x="30" y="34" fill="${M}" font-size="13">对中：激光点 → 测站点标志</text>
          <rect x="40" y="60" width="480" height="290" rx="16" fill="rgba(8,18,34,.7)" stroke="rgba(125,160,210,.25)"/>
          <circle cx="280" cy="205" r="78" fill="rgba(251,191,36,.05)" stroke="${Y}" stroke-width="2" stroke-dasharray="6 5"/>
          <circle cx="280" cy="205" r="12" fill="none" stroke="${W}" stroke-width="3"/>
          <path d="M280 165V245M240 205H320" stroke="${W}" stroke-width="3" stroke-linecap="round"/>
          <circle cx="280" cy="205" r="3.5" fill="${Y}"/><text x="292" y="246" fill="${W}" font-size="13">测站点</text>
          <g><animateTransform attributeName="transform" type="translate" values="0 0; -16 -10; 0 0" dur="2.6s" repeatCount="indefinite"/>
            <circle cx="358" cy="124" r="20" fill="rgba(255,60,80,.22)"/><circle cx="358" cy="124" r="7" fill="#ff3b4e" stroke="#fff" stroke-width="2"/>
            <text x="376" y="120" fill="#fecdd3" font-size="13">激光点（当前）</text><text x="376" y="138" fill="${M}" font-size="12">目标偏移 &lt; 2 mm</text>
          </g>
          <path d="M342 140 Q305 170 286 196" fill="none" stroke="${B}" stroke-width="2.5" stroke-dasharray="6 5" marker-end="url(#ar)"/>
          <text x="132" y="110" fill="${A}" font-size="14">① 打开激光对点器</text>
          <text x="132" y="134" fill="${M}" font-size="12.5">② 伸缩架腿靠近标志</text>
          <text x="132" y="158" fill="${M}" font-size="12.5">③ 偏移大时平移架头</text>
          <text x="132" y="322" fill="${B}" font-size="13">完成对中后记得关闭激光以省电</text>
        ` + '</svg>';
      }
      if (id === 'rough') {
        return svgOpen + gridDefs + `
          <text x="30" y="34" fill="${M}" font-size="13">粗平：观察圆水准器气泡</text>
          <line x1="280" y1="150" x2="170" y2="350" stroke="url(#legG)" stroke-width="11" stroke-linecap="round"/>
          <line x1="280" y1="150" x2="390" y2="350" stroke="url(#legG)" stroke-width="11" stroke-linecap="round"/>
          <line x1="280" y1="150" x2="280" y2="330" stroke="#a57a48" stroke-width="9" stroke-linecap="round"/>
          <rect x="230" y="128" width="100" height="28" rx="8" fill="#e9ecec" stroke="#9aa6b2" stroke-width="2"/>
          <!-- 圆水准器 -->
          <g><animateTransform attributeName="transform" type="translate" values="0 0; 0 0" />
            <circle cx="280" cy="76" r="42" fill="#d9e6e3" stroke="#2f8f6a" stroke-width="4"/>
            <circle cx="280" cy="76" r="17" fill="none" stroke="${B}" stroke-width="2.5"/>
            <g><animateTransform attributeName="transform" type="translate" values="16 -10; 2 2; 16 -10" dur="2.8s" repeatCount="indefinite"/>
              <circle cx="276" cy="82" r="11" fill="url(#bub)" stroke="#0f766e" stroke-width="2"/>
            </g>
          </g>
          <line x1="280" y1="118" x2="280" y2="130" stroke="${M}" stroke-width="2" stroke-dasharray="3 3"/>
          <path d="M196 320 q-14 -30 6 -52" fill="none" stroke="${Y}" stroke-width="3" marker-end="url(#ar)"/>
          <text x="108" y="356" fill="${Y}" font-size="14">伸缩气泡偏高侧的架腿</text>
          <text x="398" y="180" fill="${A}" font-size="14">气泡进入分划圈</text>
          <text x="398" y="204" fill="${M}" font-size="12.5">即完成粗平</text>
          <text x="398" y="228" fill="#fb7185" font-size="12.5">✗ 粗平不用脚螺旋</text>
        ` + '</svg>';
      }
      if (id === 'fine') {
        const sc = [[180, 268, '①'], [380, 268, '②'], [280, 300, '③']];
        return svgOpen + gridDefs + `
          <text x="30" y="34" fill="${M}" font-size="13">精平：左手拇指法则 —— 拇指往哪转，气泡往哪走</text>
          <!-- 管水准器 -->
          <rect x="130" y="70" width="300" height="40" rx="20" fill="rgba(6,16,30,.9)" stroke="${Y}" stroke-width="3"/>
          <line x1="220" y1="80" x2="220" y2="100" stroke="rgba(255,255,255,.5)" stroke-width="2"/>
          <line x1="340" y1="80" x2="340" y2="100" stroke="rgba(255,255,255,.5)" stroke-width="2"/>
          <line x1="280" y1="76" x2="280" y2="104" stroke="${B}" stroke-width="3"/>
          <g><animateTransform attributeName="transform" type="translate" values="-70 0; 70 0; -70 0" dur="4.5s" repeatCount="indefinite"/>
            <circle cx="280" cy="90" r="14" fill="url(#bub)" stroke="#0f766e" stroke-width="2"/>
          </g>
          <text x="440" y="86" fill="${A}" font-size="13">管水准器</text><text x="440" y="104" fill="${M}" font-size="12">平行于 ①② 连线</text>
          <!-- 基座与脚螺旋 -->
          <ellipse cx="280" cy="270" rx="150" ry="46" fill="rgba(56,189,248,.07)" stroke="rgba(125,185,240,.45)" stroke-width="2"/>
          <circle cx="280" cy="270" r="48" fill="rgba(227,231,233,.12)" stroke="rgba(227,231,233,.6)" stroke-width="2"/>
          ${sc.map(function (s, i) {
            return `<g><circle cx="${s[0]}" cy="${s[1]}" r="21" fill="${i < 2 ? Y : A}" stroke="#fff" stroke-width="2"/><text x="${s[0]}" y="${s[1] + 6}" text-anchor="middle" fill="#04121f" font-size="16" font-weight="700">${s[2]}</text></g>`;
          }).join('')}
          <path d="M150 268 q20 -22 36 0 M410 268 q-20 22 -36 0" fill="none" stroke="${Y}" stroke-width="2.5"/>
          <text x="72" y="322" fill="${Y}" font-size="13">①② 同时向内 / 向外</text>
          <text x="392" y="322" fill="${A}" font-size="13">转 90° 后只调 ③</text>
          <text x="176" y="356" fill="${M}" font-size="12.5">反复检查，直到任意方向气泡居中</text>
        ` + '</svg>';
      }
      if (id === 'recheck') {
        return svgOpen + gridDefs + `
          <text x="30" y="34" fill="${M}" font-size="13">复查：对中与整平相互影响，需要循环检核</text>
          <circle cx="280" cy="196" r="92" fill="none" stroke="${B}" stroke-width="3" stroke-dasharray="8 7"><animateTransform attributeName="transform" type="rotate" from="0 280 196" to="360 280 196" dur="14s" repeatCount="indefinite"/></circle>
          <g>${[0, 1, 2].map(function (i) { const a = i * 2 * Math.PI / 3 - Math.PI / 2; const x = 280 + Math.cos(a) * 92, y = 196 + Math.sin(a) * 92; return `<circle cx="${x}" cy="${y}" r="30" fill="#0e2238" stroke="${i === 0 ? Y : (i === 1 ? A : B)}" stroke-width="2.5"/>`; }).join('')}</g>
          <text x="280" y="190" text-anchor="middle" fill="${Y}" font-size="14" font-weight="700">① 整平</text>
          <text x="390" y="300" text-anchor="middle" fill="${A}" font-size="14" font-weight="700">② 复查对中</text>
          <text x="168" y="300" text-anchor="middle" fill="${B}" font-size="14" font-weight="700">③ 再精平</text>
          <circle cx="280" cy="196" r="4" fill="${W}"/>
          <text x="280" y="350" text-anchor="middle" fill="${M}" font-size="13">直到“激光点居中”与“气泡居中”同时满足</text>
        ` + '</svg>';
      }
      if (id === 'aim') {
        return svgOpen + gridDefs + `
          <rect x="60" y="60" width="270" height="230" rx="18" fill="rgba(8,18,34,.85)" stroke="rgba(125,160,210,.35)"/>
          <circle cx="195" cy="175" r="78" fill="none" stroke="rgba(125,185,240,.3)" stroke-width="1.5"/>
          <g stroke="${W}" stroke-width="2">
            <line x1="195" y1="80" x2="195" y2="270"/><line x1="100" y1="175" x2="290" y2="175"/>
          </g>
          <g><animateTransform attributeName="transform" type="translate" values="38 -26; 0 0; 38 -26" dur="3s" repeatCount="indefinite"/>
            <!-- 棱镜 -->
            <polygon points="195,160 212,182 195,204 178,182" fill="${P}" stroke="#fff" stroke-width="2"/>
            <line x1="195" y1="204" x2="195" y2="268" stroke="${W}" stroke-width="3"/>
            <circle cx="195" cy="182" r="62" fill="none" stroke="${Y}" stroke-width="2" stroke-dasharray="5 5"><animate attributeName="r" values="62;52;62" dur="1.6s" repeatCount="indefinite"/></circle>
          </g>
          <text x="60" y="50" fill="${A}" font-size="13">望远镜视场</text>
          <text x="356" y="92" fill="${Y}" font-size="14" font-weight="700">先目镜 → 后物镜</text>
          <text x="356" y="120" fill="${M}" font-size="12.5">① 目镜：十字丝清晰</text>
          <text x="356" y="144" fill="${M}" font-size="12.5">② 粗瞄准器粗瞄 + 制动</text>
          <text x="356" y="168" fill="${M}" font-size="12.5">③ 调焦：棱镜清晰、无视差</text>
          <text x="356" y="192" fill="${M}" font-size="12.5">④ 微动螺旋精瞄棱镜中心</text>
          <rect x="352" y="214" width="180" height="70" rx="12" fill="rgba(251,191,36,.08)" stroke="rgba(251,191,36,.35)"/>
          <text x="364" y="240" fill="${Y}" font-size="12.5">十字丝与棱镜同心</text>
          <text x="364" y="262" fill="${M}" font-size="12">眼睛移动像不漂移 = 无视差</text>
        ` + '</svg>';
      }
      if (id === 'setup') {
        const rows = [['棱镜常数', '-30 mm'], ['温度', '20 ℃'], ['气压', '1013 hPa'], ['角度单位', '度分秒'], ['测距模式', '精测 / 单次'], ['棱镜类型', '圆棱镜']];
        return svgOpen + gridDefs + `
          <rect x="120" y="34" width="320" height="316" rx="22" fill="#242a30" stroke="#4a5562" stroke-width="4"/>
          <rect x="142" y="56" width="276" height="150" rx="8" fill="#0a2231" stroke="${A}" stroke-width="2"/>
          <text x="158" y="86" fill="#7ee7fb" font-size="15" font-family="Consolas, monospace" font-weight="700">参数设置 · SETTING</text>
          ${rows.slice(0, 4).map(function (r, i) { return `<text x="158" y="${114 + i * 24}" fill="#bfefff" font-size="14" font-family="Consolas, monospace">${r[0]}</text><text x="404" y="${114 + i * 24}" fill="${Y}" font-size="14" font-family="Consolas, monospace" text-anchor="end">${r[1]}</text>`; }).join('')}
          ${rows.slice(4).map(function (r, i) { return `<g><rect x="${146 + i * 138}" y="220" width="124" height="40" rx="8" fill="#3b434c"/><text x="${208 + i * 138}" y="245" text-anchor="middle" fill="#e6eef6" font-size="12.5">${r[0]}</text></g>`; }).join('')}
          <rect x="146" y="272" width="266" height="40" rx="8" fill="#1f8a70"/><text x="279" y="298" text-anchor="middle" fill="#eafff6" font-size="15" font-weight="700">ENT 确认</text>
          <text x="462" y="110" fill="${Y}" font-size="13">参数错 →</text><text x="462" y="130" fill="${M}" font-size="12.5">系统性误差</text>
          <text x="34" y="80" fill="${A}" font-size="13">① 开机查电量</text><text x="34" y="102" fill="${M}" font-size="12.5">② 温度气压改正</text><text x="34" y="124" fill="${M}" font-size="12.5">③ 棱镜常数</text>
        ` + '</svg>';
      }
      if (id === 'orient') {
        return svgOpen + gridDefs + `
          <text x="30" y="34" fill="${M}" font-size="13">后视定向：让仪器知道“北在哪”</text>
          <circle cx="280" cy="270" r="22" fill="${Y}" stroke="#fff" stroke-width="2"/>
          <text x="280" y="276" text-anchor="middle" fill="#2a1800" font-size="13" font-weight="700">测站</text>
          <circle cx="280" cy="276" r="110" fill="none" stroke="rgba(125,185,240,.25)" stroke-dasharray="5 5"/>
          <circle cx="458" cy="128" r="20" fill="${B}" stroke="#fff" stroke-width="2"/>
          <text x="458" y="134" text-anchor="middle" fill="#04211d" font-size="13" font-weight="700">后视</text>
          <line x1="296" y1="256" x2="440" y2="142" stroke="${A}" stroke-width="3" marker-end="url(#arB)"/>
          <line x1="280" y1="270" x2="280" y2="96" stroke="${M}" stroke-width="2" stroke-dasharray="6 5" marker-end="url(#arB)"/>
          <text x="290" y="100" fill="${M}" font-size="12">真北</text>
          <path d="M280 178 A 92 92 0 0 1 350 158" fill="none" stroke="${Y}" stroke-width="2.5"/>
          <text x="322" y="166" fill="${Y}" font-size="13">方位角 α</text>
          <text x="60" y="90" fill="${A}" font-size="13">① 新建测站：输入 N / E / H</text>
          <text x="60" y="114" fill="${A}" font-size="13">② 输入仪器高 1.500 m</text>
          <text x="60" y="138" fill="${A}" font-size="13">③ 照准后视，输入后视坐标</text>
          <text x="60" y="162" fill="${A}" font-size="13">④ 复测后视方向检查读数</text>
          <text x="150" y="356" fill="${M}" font-size="12.5">后视点宜选距离远、通视良好的控制点</text>
        ` + '</svg>';
      }
      // measure
      return svgOpen + gridDefs + `
        <text x="30" y="34" fill="${M}" font-size="13">测量与记录：照准 → 测量 → 读数 → 检核</text>
        <!-- 仪器 -->
        <rect x="76" y="210" width="86" height="70" rx="10" fill="#e9ecec" stroke="#9aa6b2" stroke-width="2"/>
        <rect x="112" y="172" width="16" height="120" rx="6" fill="#dfe3e6" stroke="#9aa6b2"/>
        <rect x="108" y="148" width="26" height="78" rx="12" fill="#2f353c"/>
        <circle cx="120" cy="152" r="13" fill="#1b4d78" stroke="#7dd3fc" stroke-width="2"/>
        <line x1="120" y1="294" x2="88" y2="352" stroke="url(#legG)" stroke-width="8" stroke-linecap="round"/>
        <line x1="120" y1="294" x2="152" y2="352" stroke="url(#legG)" stroke-width="8" stroke-linecap="round"/>
        <line x1="120" y1="294" x2="120" y2="350" stroke="#a57a48" stroke-width="7" stroke-linecap="round"/>
        <!-- 视线 -->
        <line x1="134" y1="150" x2="420" y2="118" stroke="${A}" stroke-width="2.5" stroke-dasharray="9 6"><animate attributeName="stroke-dashoffset" values="0;-30" dur="1.2s" repeatCount="indefinite"/></line>
        <polygon points="440,104 464,128 440,152 416,128" fill="${P}" stroke="#fff" stroke-width="2"/>
        <line x1="440" y1="152" x2="440" y2="346" stroke="${W}" stroke-width="4"/>
        <line x1="440" y1="346" x2="410" y2="352" stroke="${W}" stroke-width="3"/>
        <line x1="440" y1="346" x2="470" y2="352" stroke="${W}" stroke-width="3"/>
        <rect x="186" y="196" width="218" height="120" rx="14" fill="rgba(8,18,34,.95)" stroke="${A}" stroke-width="2"/>
        <text x="202" y="222" fill="#7ee7fb" font-size="12.5" font-family="Consolas, monospace">HR  125°42′18″</text>
        <text x="202" y="246" fill="#7ee7fb" font-size="12.5" font-family="Consolas, monospace">VA   89°15′02″</text>
        <text x="202" y="270" fill="#7ee7fb" font-size="12.5" font-family="Consolas, monospace">SD   86.401 m</text>
        <text x="202" y="294" fill="${Y}" font-size="12.5" font-family="Consolas, monospace">HD 86.352  ΔH +1.42</text>
        <text x="150" y="118" fill="${M}" font-size="12.5">照准棱镜中心后按“测量”键</text>
        <text x="60" y="86" fill="${A}" font-size="13">① 读取并记录观测值</text>
        <text x="60" y="108" fill="${A}" font-size="13">② 检核差值，超限即重测</text>
      ` + '</svg>';
    }

    renderStep();

    // 暴露给路由的辅助：允许通过 hash query 直接打开某一步（如 #/steps?step=center）
    YZ.views.steps.goStep = function (id) {
      const i = steps.findIndex(function (s) { return s.id === id; });
      if (i >= 0 && typeof go === 'function') { const g = go; g(i); }
    };

    function unmount() {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      if (gameCleanup) { try { gameCleanup(); } catch (e) {} gameCleanup = null; }
      YZ.audio.stop(true);
    }
    return { unmount: unmount };
  }

  function unmount() { if (current && current.unmount) current.unmount(); current = null; }
  return { mount: mount, unmount: unmount };
})();