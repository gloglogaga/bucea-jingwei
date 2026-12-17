/* ============================================================
 * 核心：全局语音讲解播放条（音色克隆讲解）
 * ============================================================ */
window.YZ = window.YZ || {};
YZ.audio = (function () {
  let audioEl = null;
  let current = null; // {src,text,voice,onend}
  let bar = null;
  let muted = false;
  let hideTimer = null;

  function init() {
    bar = document.getElementById('narrator');
    audioEl = new Audio();
    audioEl.preload = 'auto';
    audioEl.addEventListener('timeupdate', function () {
      const p = bar.querySelector('.narrator-progress > i');
      if (p && audioEl.duration) p.style.width = (audioEl.currentTime / audioEl.duration * 100) + '%';
    });
    audioEl.addEventListener('ended', function () {
      setState('ended');
      if (current && typeof current.onend === 'function') current.onend();
      hideTimer = setTimeout(function () { if (audioEl.ended) hide(); }, 2600);
    });
    audioEl.addEventListener('error', function () {
      setState('error');
      if (bar) bar.querySelector('#narStatus').textContent = '音频加载失败，请查看字幕';
    });
    audioEl.addEventListener('play', function () { setState('playing'); });
    audioEl.addEventListener('pause', function () { if (!audioEl.ended) setState('paused'); });

    bar.querySelector('#narToggle').addEventListener('click', function () { toggle(); });
    bar.querySelector('#narClose').addEventListener('click', function () { stop(true); });
    muted = !!(YZ.store && YZ.store.get('muted', false));
  }

  function setState(state) {
    if (!bar) return;
    bar.dataset.state = state;
    const btn = bar.querySelector('#narToggle');
    const st = bar.querySelector('#narStatus');
    if (state === 'playing') { btn.textContent = '❚❚'; st.textContent = '正在讲解'; }
    else if (state === 'paused') { btn.textContent = '▶'; st.textContent = '已暂停'; }
    else if (state === 'ended') { btn.textContent = '↻'; st.textContent = '讲解完毕'; }
    else if (state === 'error') { btn.textContent = '▶'; }
    else if (state === 'loading') { btn.textContent = '…'; st.textContent = '正在载入语音…'; }
  }

  function hide() {
    if (bar) bar.classList.remove('show');
  }

  function speak(opts) {
    if (!bar) init();
    if (!opts || !opts.src) return;
    clearTimeout(hideTimer);
    if (hideTimer) clearTimeout(hideTimer);
    if (current && current.src === opts.src && audioEl && !audioEl.paused && !opts.force) {
      stop(true);
      return;
    }
    current = opts;
    const voice = (YZ.data.voices || {})[opts.voice] || { name: '讲解员', role: '语音讲解', color: '#38bdf8' };
    const av = bar.querySelector('#narAvatar');
    av.textContent = voice.name.slice(0, 1);
    av.style.background = 'linear-gradient(135deg,' + voice.color + ',#0f172a)';
    bar.querySelector('#narName').textContent = voice.name;
    bar.querySelector('#narRole').textContent = voice.role + ' · 克隆音色';
    bar.querySelector('#narText').textContent = opts.text || '';
    const prog = bar.querySelector('.narrator-progress > i');
    if (prog) prog.style.width = '0%';
    bar.classList.add('show');
    bar.classList.remove('muted');
    if (muted && !opts.force) {
      // 静音时仅展示字幕
      setState('paused');
      bar.querySelector('#narStatus').textContent = '已静音 · 仅显示字幕';
      bar.querySelector('#narToggle').textContent = '▶';
      return;
    }
    try {
      audioEl.pause();
      audioEl.src = opts.src;
      audioEl.currentTime = 0;
      setState('loading');
      const p = audioEl.play();
      if (p && p.catch) p.catch(function () { setState('paused'); });
    } catch (e) { setState('error'); }
  }

  function toggle() {
    if (!current) return;
    if (audioEl.paused) {
      if (muted) { muted = false; if (YZ.store) YZ.store.set('muted', false); }
      if (audioEl.ended || !audioEl.src) { audioEl.src = current.src; audioEl.currentTime = 0; }
      const p = audioEl.play();
      if (p && p.catch) p.catch(function () {});
    } else {
      audioEl.pause();
    }
  }

  function stop(silent) {
    if (audioEl) { audioEl.pause(); audioEl.currentTime = 0; }
    current = null;
    if (bar) bar.classList.remove('show');
    if (!silent) setState('idle');
  }

  function setMuted(m) {
    muted = !!m;
    if (YZ.store) YZ.store.set('muted', muted);
    if (muted && audioEl && !audioEl.paused) audioEl.pause();
  }
  function isMuted() { return muted; }

  return { init: init, speak: speak, toggle: toggle, stop: stop, setMuted: setMuted, isMuted: isMuted };
})();