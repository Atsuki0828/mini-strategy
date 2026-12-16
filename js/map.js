/* シード値から地形を作る。同じシードなら必ず同じ地図になる（セーブは地形を保存しない） */
(function (G) {
  const D = G.D, W = D.W, H = D.H;
  G.rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  function noise(r, cell) {
    const gw = Math.ceil(W / cell) + 2, gh = Math.ceil(H / cell) + 2, g = Array.from({ length: gw * gh }, r);
    const s = t => t * t * (3 - 2 * t);
    return (x, y) => {
      const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0, tx = s(fx - ix), ty = s(fy - iy), i = iy * gw + ix;
      return (g[i] * (1 - tx) + g[i + 1] * tx) * (1 - ty) + (g[i + gw] * (1 - tx) + g[i + gw + 1] * tx) * ty;
    };
  }

  G.makeMap = function (seed) {
    const r = G.rng(seed), n1 = noise(r, 7), n2 = noise(r, 6), n3 = noise(r, 9), n4 = noise(r, 4);
    const m = new Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const f = n1(x, y) * .75 + n4(x, y) * .25, h = n2(x, y), w = n3(x, y);
      let t = 'plain';
      if (w < .2) t = 'water'; else if (w < .27) t = 'mud';
      else if (f > .62) t = 'forest';
      else if (h > .74) t = 'hill';
      m[y * W + x] = t;
    }
    const blob = (cx, cy, rad, t) => {
      for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
        const X = Math.round(cx + x), Y = Math.round(cy + y);
        if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        if (Math.hypot(x, y) <= rad - .6 + r() * .9) m[Y * W + X] = t;
      }
    };
    for (let i = 0; i < 9; i++) blob(20 + r() * 40, 3 + r() * 42, 1 + r() * 1.6 | 0 || 1, 'ore');
    // 本拠地のまわりには必ず三種の資源地を置く
    const hx = D.HQ.x + 1, hy = D.HQ.y + 1;
    blob(hx, hy, 7, 'plain');
    const a0 = r() * 6.28, dir = r() < .5 ? 1 : -1;
    ['forest', 'ore', 'hill'].forEach((t, i) => { const a = a0 + dir * i * 2.09; blob(hx + Math.cos(a) * 7, hy + Math.sin(a) * 7, t === 'ore' ? 2 : 3, t); });
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) m[(D.HQ.y + y) * W + D.HQ.x + x] = 'plain';
    // 敵の進入路が水で切れないよう、浅瀬（泥）を通す
    D.LANES.forEach(l => {
      let x = l.x, y = l.y, tx = hx, ty = hy, wob = r() * 6;
      for (let s = 0; s < 400 && (Math.abs(x - tx) > 1 || Math.abs(y - ty) > 1); s++) {
        for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const X = Math.min(W - 1, Math.round(x) + dx), Y = Math.min(H - 1, Math.round(y) + dy); if (m[Y * W + X] === 'water') m[Y * W + X] = 'mud'; }
        const a = Math.atan2(ty - y, tx - x) + Math.sin(s * .16 + wob) * .7;
        x = Math.max(0, Math.min(W - 1, x + Math.cos(a))); y = Math.max(0, Math.min(H - 1, y + Math.sin(a)));
      }
    });
    return m;
  };
})(globalThis.MS);
