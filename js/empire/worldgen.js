/* 世界地図をシード値から作る。同じシードなら同じ世界になるので、セーブには地形を含めない */
(function (G) {
  const E = G.E, CW = 320, CH = 213, S = E.MAPW / CW;
  const lattice = (r, gw, gh) => { const g = Float32Array.from({ length: gw * gh }, r); return (x, y) => { const X = Math.max(0, Math.min(gw - 1.001, x)), Y = Math.max(0, Math.min(gh - 1.001, y)), ix = X | 0, iy = Y | 0; let fx = X - ix, fy = Y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const i = iy * gw + ix, a = g[i], b = g[i + 1], c = g[i + gw], d = g[i + gw + 1]; return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }; };
  const fbm = (r, cell, oct) => { const l = []; let c = cell, a = 1, t = 0; for (let i = 0; i < oct; i++) { l.push([lattice(r, Math.ceil(E.MAPW / c) + 3, Math.ceil(E.MAPH / c) + 3), c, a]); t += a; a *= .5; c /= 2; } return (x, y) => { let s = 0; for (const [f, q, w] of l) s += f(x / q, y / q) * w; return s / t; }; };

  G.makeWorld = function (seed) {
    const r = G.rng(seed ^ 0x51ab), hN = fbm(r, 330, 5), mN = fbm(r, 260, 3), wx = fbm(r, 90, 3), wy = fbm(r, 90, 3), rg = fbm(r, 210, 4);
    const cx = E.MAPW / 2, cy = E.MAPH / 2;
    const raw = (x, y) => { const ex = Math.max(0, Math.abs(x - cx) / cx - .72) / .28, ey = Math.max(0, Math.abs(y - cy) / cy - .68) / .32; return hN(x, y) - .34 * (ex * ex + ey * ey); };
    const c0 = new Float32Array(CW * CH); for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) c0[y * CW + x] = raw((x + .5) * S, (y + .5) * S);
    const sea = [...c0].sort((a, b) => a - b)[CW * CH * .46 | 0];
    // 標高。0 が海面、1 付近が最高峰
    const height = (x, y) => { const h = raw(x, y) - sea; if (h <= 0) return h * 4; const q = 1 - Math.abs(rg(x, y) * 2 - 1); return Math.min(1, h * 2.1 + Math.max(0, q - .74) * 2.6 * Math.min(1, h * 14)); };
    const moist = (x, y) => mN(x, y) * .75 + .25 * (1 - Math.abs(y - cy) / cy);

    // 陸のかたまりを調べ、小さすぎる島は地域にしない
    const comp = new Int16Array(CW * CH).fill(-1), comps = [];
    for (let i = 0; i < CW * CH; i++) { if (comp[i] >= 0 || c0[i] <= sea) continue; const id = comps.length, st = [i], l = []; comp[i] = id; while (st.length) { const k = st.pop(), x = k % CW, y = k / CW | 0; l.push(k); for (const [X, Y] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { if (X < 0 || Y < 0 || X >= CW || Y >= CH) continue; const j = Y * CW + X; if (comp[j] < 0 && c0[j] > sea) { comp[j] = id; st.push(j); } } } comps.push(l); }
    const big = comps.map((l, i) => [i, l]).filter(c => c[1].length >= 130), cells = big.flatMap(c => c[1]);
    const seeds = [], add = k => seeds.push({ x: (k % CW + .5) * S, y: ((k / CW | 0) + .5) * S, c: comp[k] });
    for (const c of big) add(c[1][c[1].length * (.3 + r() * .4) | 0]);
    while (seeds.length < E.REGIONS) { let b = 0, bd = -1; for (let i = 0; i < 40; i++) { const k = cells[r() * cells.length | 0], x = (k % CW + .5) * S, y = ((k / CW | 0) + .5) * S; let d = 1e9; for (const s of seeds) d = Math.min(d, Math.hypot(s.x - x, s.y - y)); d *= .75 + r() * .25; if (d > bd) { bd = d; b = k; } } add(b); }
    const near = (x, y, c, out) => { // 近い順に3地域。境界線をゆらすため座標をずらしてから測る
      const X = x + (wx(x, y) - .5) * 110, Y = y + (wy(x, y) - .5) * 110; let a = -1, b = -1, d = -1, A = 1e9, B = 1e9, C = 1e9;
      for (let i = 0; i < seeds.length; i++) { const s = seeds[i]; if (c >= 0 && s.c !== c) continue; const q = (s.x - X) ** 2 + (s.y - Y) ** 2; if (q < A) { C = B; d = b; B = A; b = a; A = q; a = i; } else if (q < B) { C = B; d = b; B = q; b = i; } else if (q < C) { C = q; d = i; } }
      out[0] = a; out[1] = b; out[2] = d; out[3] = Math.sqrt(A); out[4] = Math.sqrt(B); out[5] = Math.sqrt(C); return out;
    };
    const cid = new Int16Array(CW * CH).fill(-1), tmp = [], regs = seeds.map((s, i) => ({ id: i, n: 0, x: 0, y: 0, h: 0, m: 0, coast: false, adj: new Map() }));
    for (const k of cells) { const x = k % CW, y = k / CW | 0, o = near((x + .5) * S, (y + .5) * S, comp[k], tmp); cid[k] = o[0]; const g = regs[o[0]]; g.n++; g.x += (x + .5) * S; g.y += (y + .5) * S; g.h += height((x + .5) * S, (y + .5) * S); g.m += moist((x + .5) * S, (y + .5) * S); }
    for (const g of regs) if (g.n) { g.x /= g.n; g.y /= g.n; g.h /= g.n; g.m /= g.n; }
    // 地域の中心は必ず自分の土地の上に置く
    const best = regs.map(() => [1e9, 0]); for (const k of cells) { const g = regs[cid[k]], x = (k % CW + .5) * S, y = ((k / CW | 0) + .5) * S, X = k % CW, Y = k / CW | 0; let edge = 0; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) if (cid[Math.max(0, Math.min(CH - 1, Y + b)) * CW + Math.max(0, Math.min(CW - 1, X + a))] !== g.id) edge += 900; const d = (x - g.x) ** 2 + (y - g.y) ** 2 + edge; if (d < best[g.id][0]) best[g.id] = [d, k]; }
    regs.forEach((g, i) => { const k = best[i][1]; g.x = (k % CW + .5) * S; g.y = ((k / CW | 0) + .5) * S; });
    const link = (a, b, sea) => { if (a === b || regs[a].adj.has(b)) return; const d = Math.hypot(regs[a].x - regs[b].x, regs[a].y - regs[b].y); regs[a].adj.set(b, { d, sea }); regs[b].adj.set(a, { d, sea }); };
    const cnt = new Map(); for (let y = 0; y < CH - 1; y++) for (let x = 0; x < CW - 1; x++) { const a = cid[y * CW + x]; for (const j of [y * CW + x + 1, (y + 1) * CW + x]) { const b = cid[j]; if (a >= 0 && b < 0) regs[a].coast = true; if (a < 0 && b >= 0) regs[b].coast = true; if (a >= 0 && b >= 0 && a !== b) { const k = Math.min(a, b) * 99 + Math.max(a, b); cnt.set(k, (cnt.get(k) || 0) + 1); if (cnt.get(k) === 3) link(a, b, false); } } }
    // 海路：近い対岸どうし。さらに全地域がつながるまで最短の海路を足す
    for (const a of regs) for (const b of regs) if (a.id < b.id && a.coast && b.coast && seeds[a.id].c !== seeds[b.id].c && Math.hypot(a.x - b.x, a.y - b.y) < 250) link(a.id, b.id, true);
    for (;;) { const seen = new Set([0]), st = [0]; while (st.length) for (const b of regs[st.pop()].adj.keys()) if (!seen.has(b)) { seen.add(b); st.push(b); } if (seen.size === regs.length) break; let q = null, qd = 1e9; for (const a of regs) if (seen.has(a.id)) for (const b of regs) if (!seen.has(b.id)) { const d = Math.hypot(a.x - b.x, a.y - b.y) + (a.coast && b.coast ? 0 : 500); if (d < qd) { qd = d; q = [a.id, b.id]; } } link(q[0], q[1], true); }

    const hs = regs.map(g => g.h).sort((a, b) => a - b), ms = regs.map(g => g.m).sort((a, b) => a - b), at = (l, p) => l[l.length * p | 0];
    for (const g of regs) g.land = g.h >= at(hs, .87) ? 'mountain' : g.h >= at(hs, .66) ? 'hill' : g.m <= at(ms, .16) ? 'desert' : g.m >= at(ms, .62) ? (g.h < at(hs, .2) ? 'marsh' : 'forest') : 'plain';
    const names = [...E.PLACES]; regs.forEach(g => g.name = names.splice(r() * names.length | 0, 1)[0] || '第' + g.id + '地方');
    // 特産品：希少なものから、合う地形へ配る
    const free = new Set(regs.map(g => g.id)); for (const k of ['spice', 'horse', 'coal', 'gold', 'iron', 'copper', 'stone', 'wood', 'food']) for (let i = 0; i < E.GOOD_COUNT[k]; i++) { const l = [...free]; if (!l.length) break; const ok = l.filter(x => E.GOOD_LAND[k].includes(regs[x].land)), p = ok.length ? ok : l, x = p[r() * p.length | 0]; regs[x].good = k; free.delete(x); }
    for (const x of free) regs[x].good = 'food';
    regs.forEach(g => g.adj = [...g.adj].map(([id, o]) => ({ id, ...o })));
    // 建国地：互いに遠く、隣に3つ以上の土地があり、暮らしやすい場所
    const good = regs.filter(g => g.adj.length >= 3 && !['mountain', 'desert'].includes(g.land)), caps = [good[r() * good.length | 0]];
    while (caps.length < E.NATIONS) { let b = null, bd = -1; for (const g of good.length >= E.NATIONS ? good : regs) { if (caps.includes(g)) continue; const d = Math.min(...caps.map(c => Math.hypot(c.x - g.x, c.y - g.y))); if (d > bd) { bd = d; b = g; } } caps.push(b); }
    caps.forEach(c => { c.good = 'food'; c.land = c.land === 'marsh' ? 'plain' : c.land; });
    const order = caps.map(c => c.id).sort((a, b) => Math.hypot(regs[a].x - cx, regs[a].y - cy) - Math.hypot(regs[b].x - cx, regs[b].y - cy)); // 自国は中央寄りすぎず端すぎず
    const mine = order[3]; return { regs, seeds, caps: [mine, ...order.filter(c => c !== mine)], height, moist, near, comp, cid, CW, CH, S };
  };
})(globalThis.MS);
