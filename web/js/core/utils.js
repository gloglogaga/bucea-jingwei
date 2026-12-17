/* ============================================================
 * 核心：通用工具函数
 * ============================================================ */
window.YZ = window.YZ || {};
YZ.util = (function () {
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'html') node.innerHTML = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k === 'style' && typeof attrs[k] === 'object') Object.assign(node.style, attrs[k]);
        else if (k.startsWith('on') && typeof attrs[k] === 'function') node.addEventListener(k.slice(2), attrs[k]);
        else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
      }
    }
    if (children) {
      (Array.isArray(children) ? children : [children]).forEach(function (c) {
        if (c === null || c === undefined) return;
        node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      });
    }
    return node;
  }

  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  function round(v, n) { const p = Math.pow(10, n || 0); return Math.round(v * p) / p; }
  function fixed(v, n) { return Number(v).toFixed(n); }

  /* 度 → 度°分′秒″ */
  function fmtDMS(deg, secDigits) {
    const d = secDigits === undefined ? 1 : secDigits;
    let sign = deg < 0 ? '-' : '';
    let x = Math.abs(deg);
    let dd = Math.floor(x);
    let mFull = (x - dd) * 60;
    let mm = Math.floor(mFull);
    let ss = (mFull - mm) * 60;
    if (ss >= 60 - Math.pow(10, -d) / 2) { ss = 0; mm += 1; }
    if (mm >= 60) { mm = 0; dd += 1; }
    return sign + dd + '°' + String(mm).padStart(2, '0') + '′' + (ss < 10 ? '0' : '') + ss.toFixed(d) + '″';
  }

  /* 高斯随机数（Box-Muller） */
  function gauss() {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  }

  let toastTimer = null;
  function toast(msg, type) {
    let t = document.getElementById('toast');
    if (!t) { t = el('div', { id: 'toast', class: 'toast' }); document.body.appendChild(t); }
    t.textContent = msg;
    t.className = 'toast show ' + (type || '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast ' + (type || ''); }, 2600);
  }

  function download(filename, content, mime) {
    const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function toCSV(rows) {
    return '\ufeff' + rows.map(function (r) {
      return r.map(function (c) {
        const s = String(c === null || c === undefined ? '' : c);
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(',');
    }).join('\r\n');
  }

  /* 简单模态框：返回 close 函数 */
  function modal(html, opts) {
    opts = opts || {};
    const root = document.getElementById('modal-root') || document.body;
    const wrap = el('div', { class: 'modal-mask' + (opts.className ? ' ' + opts.className : '') });
    const box = el('div', { class: 'modal-box' });
    box.innerHTML = html;
    wrap.appendChild(box);
    wrap.addEventListener('click', function (e) { if (e.target === wrap && opts.maskClose !== false) close(); });
    function close() { wrap.classList.remove('open'); setTimeout(function () { wrap.remove(); }, 180); }
    root.appendChild(wrap);
    requestAnimationFrame(function () { wrap.classList.add('open'); });
    const closer = box.querySelector('[data-close]');
    if (closer) closer.addEventListener('click', close);
    return { wrap: wrap, box: box, close: close };
  }

  function debounce(fn, ms) {
    let t = null;
    return function () {
      const args = arguments, ctx = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, ms);
    };
  }

  return {
    $: $, $$: $$, el: el, escapeHTML: escapeHTML, clamp: clamp, lerp: lerp, easeInOut: easeInOut,
    round: round, fixed: fixed, fmtDMS: fmtDMS, gauss: gauss, toast: toast, download: download,
    toCSV: toCSV, modal: modal, debounce: debounce
  };
})();