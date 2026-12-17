/* ============================================================
 * 核心：本地学习进度存储（离线可用）
 * ============================================================ */
window.YZ = window.YZ || {};
YZ.store = (function () {
  const PREFIX = 'yunzhu_lubanbei_';
  let mem = {};
  function get(key, def) {
    try {
      const v = localStorage.getItem(PREFIX + key);
      if (v === null) return def === undefined ? (mem[key] === undefined ? null : mem[key]) : def;
      return JSON.parse(v);
    } catch (e) { return mem[key] === undefined ? def : mem[key]; }
  }
  function set(key, val) {
    mem[key] = val;
    try { localStorage.setItem(PREFIX + key, JSON.stringify(val)); } catch (e) {}
  }
  function addToSet(key, item) {
    const arr = get(key, []);
    if (arr.indexOf(item) === -1) { arr.push(item); set(key, arr); }
    return arr;
  }
  function has(key, item) { return (get(key, []) || []).indexOf(item) !== -1; }
  function reset() {
    try {
      Object.keys(localStorage).forEach(function (k) { if (k.indexOf(PREFIX) === 0) localStorage.removeItem(k); });
    } catch (e) {}
    mem = {};
  }
  return { get: get, set: set, addToSet: addToSet, has: has, reset: reset };
})();