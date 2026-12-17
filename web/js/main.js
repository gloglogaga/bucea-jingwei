/* ============================================================
 * 入口：哈希路由 + 全局交互（导航高亮 / 语音开关 / 移动端菜单）
 * ============================================================ */
(function () {
  const routes = {
    home: { view: 'home', title: '首页' },
    campus: { view: 'campus', title: '校园测绘' },
    instrument: { view: 'instrument', title: '全站仪认知' },
    steps: { view: 'steps', title: '实操训练' },
    quiz: { view: 'quiz', title: '知识自测' },
    about: { view: 'about', title: '关于项目' }
  };
  const viewEl = document.getElementById('view');
  const navEl = document.getElementById('mainNav');
  const btnMute = document.getElementById('btnMute');
  const btnMenu = document.getElementById('btnMenu');
  let currentMod = null;
  let currentName = null;

  function parseHash() {
    const raw = (location.hash || '').replace(/^#\/?/, '');
    const parts = raw.split('?');
    const name = (parts[0] || 'home').split('/')[0] || 'home';
    const query = {};
    if (parts[1]) {
      parts[1].split('&').forEach(function (kv) {
        const p = kv.split('=');
        if (p[0]) query[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
      });
    }
    return { name: routes[name] ? name : 'home', query: query };
  }

  function setActiveNav(name) {
    navEl.querySelectorAll('a').forEach(function (a) {
      a.classList.toggle('active', a.dataset.route === name);
    });
  }

  function unmountCurrent() {
    if (currentMod && typeof currentMod.unmount === 'function') {
      try { currentMod.unmount(); } catch (e) { console.warn('[route] unmount error', e); }
    }
    currentMod = null;
  }

  function renderRoute() {
    const { name, query } = parseHash();
    // 同一视图（如 campus 视图内部切换子页签）不重复挂载
    if (name === currentName && name !== 'steps') return;
    unmountCurrent();
    YZ.audio.stop(true);
    viewEl.innerHTML = '';
    viewEl.scrollTop = 0;
    const mod = YZ.views[routes[name].view];
    if (!mod || typeof mod.mount !== 'function') {
      viewEl.innerHTML = '<div class="panel" style="padding:40px;text-align:center">页面模块加载失败，请刷新重试。</div>';
      return;
    }
    try {
      mod.mount(viewEl, query);
      currentMod = mod;
      currentName = name;
    } catch (e) {
      console.error('[route] mount error', e);
      viewEl.innerHTML = '<div class="panel" style="padding:40px;text-align:center">页面初始化出错：' + (e && e.message ? e.message : e) + '</div>';
    }
    document.title = routes[name].title + ' · BUCEA-经纬 · 测绘仪器虚拟仿真实训平台';
    setActiveNav(name);
    navEl.classList.remove('open');
  }

  function syncMuteUI() {
    const muted = YZ.audio.isMuted();
    btnMute.classList.toggle('off', muted);
    btnMute.querySelector('.ico-sound').textContent = muted ? '🔇' : '🔊';
    btnMute.querySelector('.lbl').textContent = muted ? '语音关' : '语音开';
  }

  btnMute.addEventListener('click', function () {
    YZ.audio.setMuted(!YZ.audio.isMuted());
    syncMuteUI();
    if (!YZ.audio.isMuted()) {
      // 取消静音时如正在展示字幕，自动播放当前条
      YZ.audio.toggle();
    }
  });

  btnMenu.addEventListener('click', function () {
    navEl.classList.toggle('open');
  });

  window.addEventListener('hashchange', renderRoute);

  // 启动
  YZ.audio.init();
  syncMuteUI();
  if (!location.hash || !routes[parseHash().name]) {
    if (!location.hash) { history.replaceState(null, '', '#/home'); }
  }
  renderRoute();

  // 暴露路由跳转辅助
  YZ.app = {
    go: function (hash) { location.hash = hash; },
    current: function () { return currentName; }
  };
})();