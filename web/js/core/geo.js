/* ============================================================
 * 核心：测量几何与观测值仿真
 * 平面坐标 (E, N) 单位 m；高程 H 单位 m
 * 方位角：自北方向顺时针起算
 * ============================================================ */
window.YZ = window.YZ || {};
YZ.geo = (function () {
  const D2R = Math.PI / 180;
  const R2D = 180 / Math.PI;
  const TWO_PI = Math.PI * 2;

  function azim(dE, dN) {
    let a = Math.atan2(dE, dN);
    if (a < 0) a += TWO_PI;
    return a;
  }
  function dist2D(a, b) { return Math.hypot(b.E - a.E, b.N - a.N); }
  function dist3D(a, b) { return Math.hypot(b.E - a.E, b.N - a.N, b.H - a.H); }

  function normalizeRad(a) { a = a % TWO_PI; if (a < 0) a += TWO_PI; return a; }

  /**
   * 由几何真值生成一组“仪器读数”（含微小随机误差）
   * @returns {object} 水平角/竖直角(度)、斜距、平距、高差、实测坐标
   */
  function simulate(station, backsight, target, inst, opts) {
    opts = opts || {};
    const hi = (inst && inst.height) || 1.5;
    const vh = (inst && inst.prismHeight) || 1.3;
    const sigA = ((inst && inst.angleSigma) || 2.0) / 3600 * D2R; // 2″ → rad
    const sigD = ((inst && inst.distSigmaMm) || 2.0) / 1000;

    const azBS = azim(backsight.E - station.E, backsight.N - station.N);
    const dE = target.E - station.E;
    const dN = target.N - station.N;
    const azT = azim(dE, dN);
    let hAngle = normalizeRad(azT - azBS) * R2D;

    const hd = Math.hypot(dE, dN);
    const dh = (target.H + vh) - (station.H + hi);
    const slopeRaw = Math.hypot(hd, dh);
    const vAngleRaw = Math.atan2(dh, hd) * R2D; // 竖直角：水平为 0，仰角为正

    // 加入随机观测误差
    const noiseA = opts.noise === false ? 0 : YZ.util.gauss() * sigA * R2D; // 度
    const noiseV = opts.noise === false ? 0 : YZ.util.gauss() * sigA * R2D;
    const noiseD = opts.noise === false ? 0 : YZ.util.gauss() * sigD * (1 + slopeRaw * 1e-6);

    const hAngleR = YZ.util.clamp(hAngle + noiseA, 0, 359.999999);
    const vAngleR = vAngleRaw + noiseV;
    const slopeR = slopeRaw + noiseD;

    // 用观测值反算坐标（极坐标法 / 三角高程）
    const vRad = vAngleR * D2R;
    const hdMeasured = slopeR * Math.cos(vRad);
    const azMeasured = normalizeRad(azBS + hAngleR * D2R);
    const E = station.E + hdMeasured * Math.sin(azMeasured);
    const N = station.N + hdMeasured * Math.cos(azMeasured);
    const Hprism = station.H + hi + slopeR * Math.sin(vRad);
    const H = Hprism - vh;

    return {
      targetId: target.id,
      hAngle: hAngleR,
      vAngle: vAngleR,
      slope: slopeR,
      horiz: hdMeasured,
      dH: slopeR * Math.sin(vRad) + hi - vh,
      E: E, N: N, H: H,
      true: { E: target.E, N: target.N, H: target.H },
      dE: E - target.E, dN: N - target.N, dHc: H - target.H,
      planarErr: Math.hypot(E - target.E, N - target.N)
    };
  }

  return { D2R: D2R, R2D: R2D, azim: azim, dist2D: dist2D, dist3D: dist3D, normalizeRad: normalizeRad, simulate: simulate };
})();