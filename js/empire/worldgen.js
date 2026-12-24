/* 世界地図を作る。ランダム地図はシード値と大きさから、地球マップは earth.js から作る。
   同じ入力なら同じ世界になるので、セーブには地形を含めない */
(function (G) {
  const E = G.E;
  const lattice = (r, gw, gh) => { const g = Float32Array.from({ length: gw * gh }, r); return (x, y) => { const X = Math.max(0, Math.min(gw - 1.001, x)), Y = Math.max(0, Math.min(gh - 1.001, y)), ix = X | 0, iy = Y | 0; let fx = X - ix, fy = Y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const i = iy * gw + ix, a = g[i], b = g[i + 1], c = g[i + gw], d = g[i + gw + 1]; return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }; };
  /* 東西につながる地図用：x方向に n マスで一周する格子 */
  const ring = (r, n, gh) => { const g = Float32Array.from({ length: n * gh }, r); return (x, y) => { x = ((x % n) + n) % n; const Y = Math.max(0, Math.min(gh - 1.001, y)), ix = x | 0, iy = Y | 0, jx = (ix + 1) % n; let fx = x - ix, fy = Y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const a = g[iy * n + ix], b = g[iy * n + jx], c = g[(iy + 1) * n + ix], d = g[(iy + 1) * n + jx]; return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }; };
  const fbm = (r, W, H, cell, oct, wrap) => { const l = []; let c = cell, a = 1, t = 0; for (let i = 0; i < oct; i++) { if (wrap) { const n = Math.max(2, Math.round(W / c)); l.push([ring(r, n, Math.ceil(H / c) + 3), W / n, c, a]); } else l.push([lattice(r, Math.ceil(W / c) + 3, Math.ceil(H / c) + 3), c, c, a]); t += a; a *= .5; c /= 2; } return (x, y) => { let s = 0; for (const [f, qx, qy, w] of l) s += f(x / qx, y / qy) * w; return s / t; }; };
  G.fbm = fbm;
  const SYL = ['ア', 'ベル', 'カ', 'ダン', 'エル', 'フィ', 'ガル', 'ハ', 'イ', 'ヨル', 'キ', 'ラ', 'モ', 'ネ', 'オ', 'ペ', 'ク', 'リュ', 'サ', 'タ', 'ウ', 'ヴェ', 'ゼ', 'ロ', 'ミ', 'シ', 'ト', 'ヌ', 'ディ', 'グ'], END = ['ア', 'ン', 'ス', 'ル', 'ド', 'ニア', 'ラ', 'ム', 'ト', 'ヤ', 'ナ', 'ロ'];

  /* ランダム地図。size は E.SIZE のキー */
  G.makeWorld = function (seed, size = 'm', wrap = false) {
    const Z = E.SIZE[size] || E.SIZE.m, W = Z.w, H = Z.h, k = W / 1920, r = G.rng(seed ^ 0x51ab);
    const hN = fbm(r, W, H, 330 * k, 5, wrap), mN = fbm(r, W, H, 260 * k, 3, wrap), rg = fbm(r, W, H, 210 * k, 4, wrap), cx = W / 2, cy = H / 2;
    const raw = (x, y) => { const ex = wrap ? 0 : Math.max(0, Math.abs(x - cx) / cx - .72) / .28, ey = Math.max(0, Math.abs(y - cy) / cy - .68) / .32; return hN(x, y) - .34 * (ex * ex + ey * ey); };
    const CW = 320, CH = Math.round(320 * H / W), S = W / CW, c0 = new Float32Array(CW * CH);
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) c0[y * CW + x] = raw((x + .5) * S, (y + .5) * S);
    const sea = [...c0].sort((a, b) => a - b)[CW * CH * .46 | 0];
    const height = (x, y) => { const h = raw(x, y) - sea; if (h <= 0) return h * 4; const q = 1 - Math.abs(rg(x, y) * 2 - 1); return Math.min(1, h * 2.1 + Math.max(0, q - .74) * 2.6 * Math.min(1, h * 14)); };
    const moist = (x, y) => mN(x, y) * .75 + .25 * (1 - Math.abs(y - cy) / cy);
    const m = build({ r, W, H, CW, CH, S, land: i => c0[i] > sea, height, moist, wob: 110 * k, minComp: 130, count: Z.regions, seaReach: 250 * k, wrap });
    // 地形：標高と湿り気の分布から
    const regs = m.regs, hs = regs.map(g => g.h).sort((a, b) => a - b), ms = regs.map(g => g.m).sort((a, b) => a - b), at = (l, p) => l[l.length * p | 0];
    for (const g of regs) g.land = g.h >= at(hs, .87) ? 'mountain' : g.h >= at(hs, .66) ? 'hill' : g.m <= at(ms, .16) ? 'desert' : g.m >= at(ms, .62) ? (g.h < at(hs, .2) ? 'marsh' : 'forest') : 'plain';
    // 名前
    const names = [...E.PLACES], used = new Set(); regs.forEach(g => { let n = names.length ? names.splice(r() * names.length | 0, 1)[0] : ''; while (!n || used.has(n)) n = SYL[r() * SYL.length | 0] + SYL[r() * SYL.length | 0] + END[r() * END.length | 0]; used.add(n); g.name = n; });
    // 建国地：互いに遠く、隣に3つ以上の土地があり、暮らしやすい場所
    const N = Z.nations, good = regs.filter(g => g.adj.length >= 3 && !['mountain', 'desert'].includes(g.land)), caps = [good[r() * good.length | 0]];
    while (caps.length < N) { let b = null, bd = -1; for (const g of good.length >= N ? good : regs) { if (caps.includes(g)) continue; const d = Math.min(...caps.map(c => m.dist(c, g))); if (d > bd) { bd = d; b = g; } } caps.push(b); }
    caps.forEach(c => { c.good = 'food'; c.land = c.land === 'marsh' ? 'plain' : c.land; });
    // 特産品：希少なものから、合う地形へ。数は地図の大きさに合わせる
    const free = new Set(regs.filter(g => !caps.includes(g)).map(g => g.id)), order = ['tea', 'sugar', 'spice', 'horse', 'coal', 'gold', 'iron', 'copper', 'stone', 'wood', 'food'];
    for (const q of order) { const n = Math.max(q === 'tea' || q === 'sugar' ? 1 : 2, Math.round(E.GOOD_SHARE[q] * regs.length)); for (let i = 0; i < n; i++) { const l = [...free]; if (!l.length) break; const ok = l.filter(x => E.GOOD_LAND[q].includes(regs[x].land)), p = ok.length ? ok : l, x = p[r() * p.length | 0]; regs[x].good = q; free.delete(x); } }
    for (const x of free) regs[x].good = 'food';
    const ord = caps.map(c => c.id).sort((a, b) => (wrap ? Math.abs(regs[a].y - cy) - Math.abs(regs[b].y - cy) : Math.hypot(regs[a].x - cx, regs[a].y - cy) - Math.hypot(regs[b].x - cx, regs[b].y - cy))), mine = ord[Math.min(3, ord.length - 1)]; // 自国は中央寄りすぎず端すぎず
    m.caps = [mine, ...ord.filter(c => c !== mine)]; m.nations = E.NATION.slice(0, N).map(d => ({ ...d })); { // 石油とゴム。特産品とは別に埋まっている
      const q = G.rng((m.regs.length * 977 + regs[0].x * 13 | 0) ^ 0x51f), put = (k, share, L) => { const l = regs.filter(g => !g.well && L.includes(g.land)); for (let i = Math.max(2, Math.round(share * regs.length)); i > 0 && l.length; i--) l.splice(q() * l.length | 0, 1)[0].well = k; }; put('oil', .11, ['desert', 'plain', 'marsh', 'hill']); put('rubber', .07, ['forest', 'marsh']); }
    m.kind = 'rand'; m.size = size; m.pace = Z.pace; m.know = Z.know || Z.pace; m.minComp = 130;
    return m;
  };

  /* 地球マップ */
  G.makeEarth = function () {
    const D = G.EARTH, M = G.EARTH_MASK, W = D.w, H = D.h, r = G.rng(1492), bin = typeof atob === 'function' ? atob(M.data) : Buffer.from(M.data, 'base64').toString('binary');
    const fw = M.w, fh = M.h, bits = new Float32Array(fw * fh); for (let i = 0; i < fw * fh; i++) bits[i] = bin.charCodeAt(i >> 3) >> (i & 7) & 1;
    const sm = new Float32Array(fw * fh); for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) { let s = 0, n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= fw || Y >= fh) continue; s += bits[Y * fw + X] * (a || b ? 1 : 2); n += a || b ? 1 : 2; } sm[y * fw + x] = s / n; }
    const px = lon => (lon - D.lon[0]) / (D.lon[1] - D.lon[0]) * W, py = lat => (lat - D.lat[0]) / (D.lat[1] - D.lat[0]) * H;
    const mask = (x, y) => { let X = x / W * fw - .5; X = ((X % fw) + fw) % fw; const Y = Math.max(0, Math.min(fh - 1.001, y / H * fh - .5)), ix = X | 0, jx = (ix + 1) % fw, iy = Y | 0, fx = X - ix, fy = Y - iy, i = iy * fw; return sm[i + ix] * (1 - fx) * (1 - fy) + sm[i + jx] * fx * (1 - fy) + sm[i + fw + ix] * (1 - fx) * fy + sm[i + fw + jx] * fx * fy; };
    const nz = fbm(r, W, H, 140, 4, true), mN = fbm(r, W, H, 300, 3, true), seg = D.ranges.map(l => { const o = []; for (let i = 0; i + 3 < l.length; i += 2) o.push([px(l[i]), py(l[i + 1]), px(l[i + 2]), py(l[i + 3])]); return o; }).flat(), dry = D.dry.map(([a, b, c]) => [px(a), py(b), c * W / 360]);
    const ridge = (x, y) => { let best = 1e9; for (const [a, b, c, d] of seg) { const vx = c - a, vy = d - b, t = Math.max(0, Math.min(1, ((x - a) * vx + (y - b) * vy) / (vx * vx + vy * vy))); best = Math.min(best, Math.hypot(a + vx * t - x, b + vy * t - y)); } return Math.max(0, 1 - best / 55); };
    const height = (x, y) => { const v = mask(x, y) - .5 + (nz(x, y) - .5) * .18; if (v <= 0) return v * 1.6; return Math.min(1, .05 + v * .5 + ridge(x, y) ** 1.6 * .75 + (nz(x * 2, y * 2.3) - .5) * .12); };
    const moist = (x, y) => { let m = .55 + (mN(x, y) - .5) * .5; for (const [a, b, c] of dry) { const d = Math.hypot(x - a, y - b); if (d < c) m -= (1 - d / c) * .7; } return m; };
    const CW = 480, CH = Math.round(480 * H / W), S = W / CW, c0 = new Float32Array(CW * CH); for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) c0[y * CW + x] = mask((x + .5) * S, (y + .5) * S) - .5;
    const ix = new Map(D.regions.map((g, i) => [g[0], i])), grp = (lon, lat) => lon < -30 ? 1 : lat < -10 && lon > 110 ? 2 : 0;
    const fixed = D.regions.map(([name, lon, lat]) => ({ x: px(lon), y: py(lat), name, g: grp(lon, lat) }));
    const m = build({ r, W, H, CW, CH, S, land: i => c0[i] > 0, height, moist, wob: 60, minComp: 6, fixed, seaReach: 115, wrap: true, links: [...D.land.map(([a, b]) => [ix.get(a), ix.get(b), 2]), ...D.sea.map(([a, b]) => [ix.get(a), ix.get(b), 0]), ...D.ocean.map(([a, b]) => [ix.get(a), ix.get(b), 1])] });
    m.regs.forEach((g, i) => { const d = D.regions[i]; g.name = d[0]; g.land = d[3]; g.good = d[4]; });
    m.regs.forEach((g, i) => { g.newWorld = D.regions[i][1] < -30; g.well = D.oil.includes(g.name) ? 'oil' : D.rubber.includes(g.name) ? 'rubber' : undefined; }); m.caps = D.civs.map(c => ix.get(c.cap)); m.nations = D.civs.map(c => ({ name: c.name, color: c.color, type: c.type, stars: c.stars, note: c.note })); m.kind = 'earth'; m.size = 'l'; m.pace = D.pace; m.know = D.know || D.pace; m.march = D.march;
    return m;
  };

  /* 陸の格子から地域を切り分け、隣どうしと海路をつなぐ。o.fixed があればその位置を地域の中心にする */
  function build(o) {
    const { r, W, H, CW, CH, S, height, moist } = o, wrap = !!o.wrap, comp = new Int16Array(CW * CH).fill(-1), comps = [];
    const dx = (a, b) => { const d = a - b; return wrap ? d - W * Math.round(d / W) : d; }, hyp = (ax, ay, bx, by) => Math.hypot(dx(ax, bx), ay - by), cxw = X => wrap ? (X + CW) % CW : X;
    for (let i = 0; i < CW * CH; i++) { if (comp[i] >= 0 || !o.land(i)) continue; const id = comps.length, st = [i], l = []; comp[i] = id; while (st.length) { const k = st.pop(), x = k % CW, y = k / CW | 0; l.push(k); for (let [X, Y] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { X = cxw(X); if (X < 0 || Y < 0 || X >= CW || Y >= CH) continue; const j = Y * CW + X; if (comp[j] < 0 && o.land(j)) { comp[j] = id; st.push(j); } } } comps.push(l); }
    const at = (x, y) => Math.max(0, Math.min(CH - 1, y / S | 0)) * CW + Math.max(0, Math.min(CW - 1, x / S | 0)), seeds = [], add = (k, extra = {}) => seeds.push({ x: (k % CW + .5) * S, y: ((k / CW | 0) + .5) * S, c: comp[k], ...extra });
    let cells;
    if (o.fixed) {
      for (const f of o.fixed) { let k = at(f.x, f.y); if (comp[k] < 0) { let bd = 1e9; for (let i = 0; i < CW * CH; i++) if (comp[i] >= 0 && comps[comp[i]].length >= o.minComp) { const d = ((i % CW + .5) * S - f.x) ** 2 + (((i / CW | 0) + .5) * S - f.y) ** 2; if (d < bd) { bd = d; k = i; } } } const onLand = k === at(f.x, f.y); add(k, { g: f.g }); if (onLand) { seeds.at(-1).x = f.x; seeds.at(-1).y = f.y; } }
      const has = new Set(seeds.map(s => s.c)); cells = comps.flatMap((l, i) => has.has(i) && l.length >= o.minComp ? l : []);
    } else {
      const big = comps.filter(c => c.length >= o.minComp); cells = big.flat(); for (const c of big) add(c[c.length * (.3 + r() * .4) | 0]);
      while (seeds.length < o.count) { let b = 0, bd = -1; for (let i = 0; i < 40; i++) { const k = cells[r() * cells.length | 0], x = (k % CW + .5) * S, y = ((k / CW | 0) + .5) * S; let d = 1e9; for (const s of seeds) d = Math.min(d, hyp(s.x, s.y, x, y)); d *= .75 + r() * .25; if (d > bd) { bd = d; b = k; } } add(b); }
    }
    const wx = fbm(r, W, H, 90 * W / 1920, 3, wrap), wy = fbm(r, W, H, 90 * W / 1920, 3, wrap), wob = o.wob;
    const near = (x, y, c, out) => { // 近い順に3地域。境界線をゆらすため座標をずらしてから測る
      const X = x + (wx(x, y) - .5) * wob, Y = y + (wy(x, y) - .5) * wob; let a = -1, b = -1, d = -1, A = 1e9, B = 1e9, C = 1e9;
      for (let i = 0; i < seeds.length; i++) { const s = seeds[i]; if (c >= 0 && s.c !== c) continue; const q = dx(s.x, X) ** 2 + (s.y - Y) ** 2; if (q < A) { C = B; d = b; B = A; b = a; A = q; a = i; } else if (q < B) { C = B; d = b; B = q; b = i; } else if (q < C) { C = q; d = i; } }
      out[0] = a; out[1] = b; out[2] = d; out[3] = Math.sqrt(A); out[4] = Math.sqrt(B); out[5] = Math.sqrt(C); return out;
    };
    const cid = new Int16Array(CW * CH).fill(-1), tmp = [], regs = seeds.map((s, i) => ({ id: i, n: 0, x: 0, y: 0, h: 0, m: 0, coast: false, adj: new Map() }));
    for (const k of cells) { const x = k % CW, y = k / CW | 0, q = near((x + .5) * S, (y + .5) * S, comp[k], tmp); if (q[0] < 0) continue; cid[k] = q[0]; const g = regs[q[0]]; g.n++; g.x += dx((x + .5) * S, seeds[q[0]].x); g.y += (y + .5) * S; g.h += height((x + .5) * S, (y + .5) * S); g.m += moist((x + .5) * S, (y + .5) * S); }
    for (const g of regs) if (g.n) { g.x = seeds[g.id].x + g.x / g.n; if (wrap) g.x = ((g.x % W) + W) % W; g.y /= g.n; g.h /= g.n; g.m /= g.n; } else { g.x = seeds[g.id].x; g.y = seeds[g.id].y; g.n = 1; }
    // 地域の中心は必ず自分の土地の上に置く（位置が決まっている地図はそのまま）
    if (!o.fixed) { const best = regs.map(() => [1e9, -1]); for (const k of cells) { if (cid[k] < 0) continue; const g = regs[cid[k]], x = (k % CW + .5) * S, y = ((k / CW | 0) + .5) * S, X = k % CW, Y = k / CW | 0; let edge = 0; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) if (cid[Math.max(0, Math.min(CH - 1, Y + b)) * CW + (wrap ? cxw(X + a) : Math.max(0, Math.min(CW - 1, X + a)))] !== g.id) edge += 900; const d = dx(x, g.x) ** 2 + (y - g.y) ** 2 + edge; if (d < best[g.id][0]) best[g.id] = [d, k]; } regs.forEach((g, i) => { const k = best[i][1]; if (k >= 0) { g.x = (k % CW + .5) * S; g.y = ((k / CW | 0) + .5) * S; } }); }
    else regs.forEach((g, i) => { g.x = seeds[i].x; g.y = seeds[i].y; });
    const link = (a, b, sea, ocean) => { if (a === b || regs[a].adj.has(b)) return; const d = hyp(regs[a].x, regs[a].y, regs[b].x, regs[b].y); const e = { d, sea }; if (ocean) e.ocean = 1; regs[a].adj.set(b, e); regs[b].adj.set(a, { ...e }); };
    const cnt = new Map(); for (let y = 0; y < CH - 1; y++) for (let x = 0; x < (wrap ? CW : CW - 1); x++) { const a = cid[y * CW + x]; for (const j of [y * CW + cxw(x + 1), (y + 1) * CW + x]) { const b = cid[j]; if (a >= 0 && b < 0) regs[a].coast = true; if (a < 0 && b >= 0) regs[b].coast = true; if (a >= 0 && b >= 0 && a !== b) { const k = Math.min(a, b) * 999 + Math.max(a, b); cnt.set(k, (cnt.get(k) || 0) + 1); if (cnt.get(k) === 3) link(a, b, false); } } }
    // 海路：近い対岸どうし（同じ大陸群の中だけ）。決められた航路。さらに全地域がつながるまで最短の海路を足す
    const grp = i => seeds[i].g || 0;
    for (const a of regs) for (const b of regs) if (a.id < b.id && a.coast && b.coast && seeds[a.id].c !== seeds[b.id].c && grp(a.id) === grp(b.id) && hyp(a.x, a.y, b.x, b.y) < o.seaReach) link(a.id, b.id, true);
    for (const [a, b, k] of o.links || []) link(a, b, k !== 2, k === 1);
    for (;;) { const seen = new Set([0]), st = [0]; while (st.length) for (const b of regs[st.pop()].adj.keys()) if (!seen.has(b)) { seen.add(b); st.push(b); } if (seen.size === regs.length) break; let q = null, qd = 1e9; for (const a of regs) if (seen.has(a.id)) for (const b of regs) if (!seen.has(b.id)) { const d = hyp(a.x, a.y, b.x, b.y) + (a.coast && b.coast ? 0 : 500); if (d < qd) { qd = d; q = [a.id, b.id]; } } link(q[0], q[1], true, grp(q[0]) !== grp(q[1])); }
    // 新大陸と旧大陸のあいだ（ベーリング海峡など）は、陸続きでも大洋扱い
    if (o.fixed) for (const g of regs) for (const [b, e] of g.adj) if ((grp(g.id) === 1) !== (grp(b) === 1)) { e.sea = true; e.ocean = 1; }
    regs.forEach(g => g.adj = [...g.adj].map(([id, e]) => ({ id, ...e })));
    return { regs, seeds, height, moist, near, comp, cid, CW, CH, S, W, H, wrap, dx, dist: (a, b) => hyp(a.x, a.y, b.x, b.y) };
  }
})(globalThis.MS);
