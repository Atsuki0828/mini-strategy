/* 絵の管理。assets/ に指定名の PNG があればそれを、なければ仮の絵（コードで描画）を使う。
   画像を差し替えるときにこのファイルを触る必要はない。仕様は ART_SPEC.md */
(function (G) {
  const D = G.D, ink = '#1b1f1c', sp = {}, A = G.art = { onload: null };
  const mk = (n, box, fn) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.scale(n / box, n / box); x.lineJoin = x.lineCap = 'round'; fn(x); return c; };
  const poly = (x, p, f, s = ink) => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); if (f) { x.fillStyle = f; x.fill(); } if (s) { x.strokeStyle = s; x.lineWidth = 1.6; x.stroke(); } };
  const rect = (x, a, b, w, h, f, s = ink) => poly(x, [[a, b], [a + w, b], [a + w, b + h], [a, b + h]], f, s);
  const circ = (x, a, b, r, f, s = ink) => { x.beginPath(); x.arc(a, b, r, 0, 7); if (f) { x.fillStyle = f; x.fill(); } if (s) { x.strokeStyle = s; x.lineWidth = 1.6; x.stroke(); } };
  const line = (x, p, c, w) => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.strokeStyle = c; x.lineWidth = w; x.stroke(); };
  const shade = (x, w = 26) => { x.fillStyle = 'rgba(15,20,12,.28)'; x.beginPath(); x.ellipse(32, 56, w, 6, 0, 0, 7); x.fill(); };
  const house = (x, l, t, w, h, wall, roof) => { rect(x, l, t, w, h, wall); poly(x, [[l - 4, t + 1], [l + w / 2, t - h * .75], [l + w + 4, t + 1]], roof); };
  const tower = (x, stone, cap) => { shade(x, 20); poly(x, [[18, 56], [21, 24], [43, 24], [46, 56]], stone); rect(x, 17, 16, 30, 10, stone); for (let i = 0; i < 3; i++) rect(x, 17 + i * 11, 10, 8, 7, stone); rect(x, 28, 42, 8, 14, '#3b332a'); line(x, [[22, 33], [29, 33]], 'rgba(0,0,0,.25)', 1.5); line(x, [[35, 38], [43, 38]], 'rgba(0,0,0,.25)', 1.5); cap(x); };

  const B = {
    hq(x) { shade(x, 30); rect(x, 8, 28, 48, 28, '#cbbf9d'); for (const a of [4, 46]) { rect(x, a, 18, 14, 38, '#b9ab86'); poly(x, [[a - 2, 19], [a + 7, 6], [a + 16, 19]], '#2f6f73'); } rect(x, 22, 16, 20, 22, '#d8cdab'); poly(x, [[19, 17], [32, 3], [45, 17]], '#2f6f73'); rect(x, 25, 42, 14, 14, '#4b3a28'); line(x, [[32, 4], [32, -2]], ink, 1.5); rect(x, 28, 22, 8, 8, '#e0b04a'); },
    mine(x) { shade(x); poly(x, [[4, 56], [14, 24], [30, 14], [48, 22], [60, 56]], '#857a68'); poly(x, [[20, 56], [20, 36], [32, 28], [44, 36], [44, 56]], '#2a2520'); line(x, [[20, 56], [20, 36], [44, 36], [44, 56]], '#8a5f34', 4); for (const [a, b] of [[12, 44], [50, 40], [38, 22]]) poly(x, [[a, b - 5], [a + 5, b], [a, b + 5], [a - 5, b]], '#e7b93f'); },
    lumber(x) { shade(x); house(x, 22, 28, 32, 28, '#a9794a', '#5d7f45'); for (const [a, b] of [[10, 50], [20, 50], [15, 42]]) { circ(x, a, b, 5.5, '#c99a62'); circ(x, a, b, 2, null, '#7d5733'); } rect(x, 34, 42, 9, 14, '#4b3a28'); },
    quarry(x) { shade(x); poly(x, [[5, 56], [9, 38], [24, 30], [38, 36], [40, 56]], '#b5b2a6'); poly(x, [[30, 56], [34, 42], [50, 38], [60, 48], [60, 56]], '#96948a'); line(x, [[46, 56], [46, 12], [20, 22]], '#7b532f', 4); line(x, [[20, 22], [20, 32]], ink, 1.5); rect(x, 14, 31, 12, 9, '#cfccc0'); },
    house(x) { shade(x, 24); house(x, 14, 32, 36, 24, '#d9c79c', '#b5573a'); rect(x, 27, 43, 9, 13, '#4b3a28'); rect(x, 18, 38, 6, 6, '#f0d77e'); rect(x, 40, 38, 6, 6, '#f0d77e'); rect(x, 42, 12, 6, 10, '#8f8676'); },
    barracks(x) { shade(x, 29); house(x, 7, 32, 50, 24, '#a8a290', '#7a3b37'); rect(x, 25, 40, 14, 16, '#35291f'); for (const a of [13, 45]) { poly(x, [[a, 37], [a + 7, 37], [a + 7, 44], [a + 3.5, 49], [a, 44]], '#2f6f73'); } line(x, [[32, 15], [32, 3]], ink, 1.8); poly(x, [[32, 3], [44, 6], [32, 10]], '#e0b04a'); },
    tower(x) { tower(x, '#b3a88c', x => { line(x, [[24, 8], [40, 8]], '#6b4527', 3); line(x, [[32, 10], [32, 0]], '#6b4527', 2.5); poly(x, [[32, -1], [28, 5], [36, 5]], '#e8e2cf'); }); },
    cannon(x) { tower(x, '#8c8a86', x => { circ(x, 28, 9, 6, '#3a3d40'); poly(x, [[28, 4], [50, 5], [50, 12], [28, 14]], '#3a3d40'); }); },
    frost(x) { tower(x, '#9fb3bd', x => { poly(x, [[32, -2], [40, 7], [32, 17], [24, 7]], '#a9e6f2'); line(x, [[32, 0], [32, 15]], '#fff', 1.2); }); },
  };
  const wall = x => { rect(x, 1, 8, 30, 23, '#a39c8b'); for (let i = 0; i < 3; i++) rect(x, 1 + i * 11, 3, 8, 7, '#b7b09e'); line(x, [[2, 19], [30, 19]], 'rgba(0,0,0,.3)', 1.4); line(x, [[12, 19], [12, 30]], 'rgba(0,0,0,.3)', 1.4); line(x, [[21, 10], [21, 19]], 'rgba(0,0,0,.3)', 1.4); };

  const man = (x, body, head, o = {}) => { x.fillStyle = 'rgba(15,20,12,.3)'; x.beginPath(); x.ellipse(24, 42, 11, 3.5, 0, 0, 7); x.fill(); line(x, [[20, 34], [19, 41]], ink, 4); line(x, [[28, 34], [29, 41]], ink, 4); poly(x, [[16, 35], [18, 21], [30, 21], [32, 35]], body); circ(x, 24, 14, 7, '#e6c39a'); if (head) poly(x, [[16, 13], [18, 6], [30, 6], [32, 13]], head); circ(x, 27, 14.5, 1, ink, null); };
  const U = {
    soldier(x) { man(x, '#2f7f86', '#b8bcbc'); line(x, [[34, 30], [43, 13]], '#e9ecec', 3); line(x, [[32, 26], [38, 30]], '#8a5f34', 2.5); circ(x, 15, 29, 6, '#e0b04a'); },
    archer(x) { man(x, '#4d8a55', '#3d6e44'); x.beginPath(); x.arc(32, 26, 11, -1.3, 1.3); x.strokeStyle = '#7b4d25'; x.lineWidth = 2.6; x.stroke(); line(x, [[35, 15.5], [35, 36.5]], '#eee', 1); line(x, [[27, 26], [43, 26]], '#eee', 1.4); },
    knight(x) { man(x, '#a9b4ba', '#8f9aa1'); rect(x, 17, 9, 14, 8, '#8f9aa1'); line(x, [[24, 13], [30, 13]], ink, 1.6); line(x, [[24, 6], [20, 1]], '#d9542b', 3); poly(x, [[9, 22], [19, 22], [19, 31], [14, 37], [9, 31]], '#2f7f86'); line(x, [[35, 32], [44, 8]], '#f4f6f6', 4); },
    gunner(x) { man(x, '#3c5a91', '#26375c'); line(x, [[13, 6], [35, 6]], '#26375c', 3); line(x, [[22, 29], [45, 24]], '#54381f', 4); line(x, [[32, 26.5], [46, 23.5]], '#3a3d40', 2.4); },
    cannon(x) { x.fillStyle = 'rgba(15,20,12,.3)'; x.beginPath(); x.ellipse(24, 42, 18, 4, 0, 0, 7); x.fill(); poly(x, [[8, 22], [42, 16], [44, 25], [12, 34]], '#3a3d40'); circ(x, 18, 34, 8, '#8a5f34'); circ(x, 18, 34, 2, ink); line(x, [[18, 26], [18, 42]], ink, 1.4); line(x, [[10, 34], [26, 34]], ink, 1.4); circ(x, 8, 12, 4.5, '#e6c39a'); },
  };
  const E = {
    grunt(x) { man(x, '#9c3b2c', '#5b2a22'); line(x, [[33, 31], [43, 15]], '#d8d2c4', 3); line(x, [[17, 7], [13, 2]], '#e8dcc0', 2.5); line(x, [[31, 7], [35, 2]], '#e8dcc0', 2.5); },
    runner(x) { x.fillStyle = 'rgba(15,20,12,.3)'; x.beginPath(); x.ellipse(24, 42, 15, 3.5, 0, 0, 7); x.fill(); for (const [a, b] of [[13, 9], [18, 20], [31, 29], [35, 41]]) line(x, [[a, 31], [b, 41]], '#4a2620', 3.5); poly(x, [[8, 26], [14, 21], [32, 21], [38, 28], [34, 34], [12, 34]], '#73382d'); poly(x, [[31, 23], [35, 13], [38, 17], [46, 22], [44, 26], [36, 28]], '#8a4335'); line(x, [[9, 26], [2, 19]], '#73382d', 3); circ(x, 38, 20, 1.3, '#ffd34d', null); },
    shaman(x) { man(x, '#7b4a7f', '#4c2c50'); x.beginPath(); x.arc(32, 27, 10, -1.3, 1.3); x.strokeStyle = '#2c1a14'; x.lineWidth = 2.6; x.stroke(); line(x, [[28, 27], [42, 27]], '#ffb14d', 1.8); },
    brute(x) { x.fillStyle = 'rgba(15,20,12,.3)'; x.beginPath(); x.ellipse(24, 43, 16, 4, 0, 0, 7); x.fill(); line(x, [[17, 35], [16, 42]], ink, 6); line(x, [[31, 35], [32, 42]], ink, 6); poly(x, [[8, 34], [10, 15], [38, 15], [40, 34], [32, 39], [16, 39]], '#6d6a66'); circ(x, 25, 12, 6.5, '#a65a43'); rect(x, 18, 4, 14, 7, '#4b4946'); line(x, [[12, 26], [37, 26]], '#c0392b', 3); line(x, [[38, 30], [45, 8]], '#54381f', 3.5); circ(x, 45, 8, 4.5, '#4b4946'); },
    ram(x) { x.fillStyle = 'rgba(15,20,12,.3)'; x.beginPath(); x.ellipse(24, 43, 20, 4, 0, 0, 7); x.fill(); line(x, [[8, 31], [46, 28]], '#54381f', 6); poly(x, [[41, 24], [47, 27], [42, 33]], '#55585a'); poly(x, [[4, 26], [24, 8], [40, 26]], '#7a3b37'); for (const a of [12, 33]) circ(x, a, 37, 6, '#8a5f34'); },
    boss(x) { x.fillStyle = 'rgba(15,20,12,.35)'; x.beginPath(); x.ellipse(24, 44, 17, 4, 0, 0, 7); x.fill(); poly(x, [[12, 18], [4, 42], [38, 42], [34, 18]], '#5a1620'); line(x, [[18, 35], [17, 43]], ink, 6); line(x, [[30, 35], [31, 43]], ink, 6); poly(x, [[11, 35], [12, 18], [36, 18], [37, 35]], '#34313a'); line(x, [[24, 19], [24, 35]], '#e0b04a', 2); circ(x, 24, 12, 6.5, '#a65a43'); poly(x, [[16, 10], [15, 1], [20, 5], [24, 0], [28, 5], [33, 1], [32, 10]], '#e0b04a'); line(x, [[37, 38], [46, 4]], '#e9ecec', 5); },
  };

  const tiles = {};
  for (const k in D.TERRAIN) tiles[k] = mk(64, 32, x => {
    const r = G.rng(k.length * 977 + k.charCodeAt(0)), c = D.TERRAIN[k].color; x.fillStyle = c; x.fillRect(0, 0, 32, 32);
    const dots = (n, col, s) => { x.fillStyle = col; for (let i = 0; i < n; i++) x.fillRect(2 + r() * 27, 2 + r() * 27, s, s * .7); };
    dots(9, 'rgba(255,255,220,.09)', 2); dots(9, 'rgba(0,0,0,.08)', 2);
    if (k === 'plain') for (let i = 0; i < 3; i++) { const a = 4 + r() * 24, b = 6 + r() * 22; line(x, [[a, b], [a + 1, b - 3]], 'rgba(50,80,30,.4)', 1); line(x, [[a + 2, b], [a + 3.5, b - 2.5]], 'rgba(50,80,30,.4)', 1); }
    if (k === 'forest') for (const [a, b] of [[9, 11], [23, 8], [16, 22], [27, 25], [5, 27]]) { x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.ellipse(a + 1, b + 5, 6, 3, 0, 0, 7); x.fill(); poly(x, [[a, b - 9], [a + 6, b + 4], [a - 6, b + 4]], '#2f5a31', 'rgba(15,30,15,.55)'); poly(x, [[a, b - 9], [a + 2, b + 2], [a - 4, b + 2]], '#3f7140', null); }
    if (k === 'hill') { poly(x, [[2, 27], [11, 11], [20, 27]], '#b8ab84', 'rgba(60,50,30,.45)'); poly(x, [[14, 29], [23, 15], [31, 29]], '#93855f', 'rgba(60,50,30,.45)'); }
    if (k === 'ore') for (const [a, b] of [[9, 10], [22, 13], [13, 23], [26, 26]]) { poly(x, [[a - 5, b + 3], [a - 2, b - 4], [a + 4, b - 3], [a + 5, b + 3]], '#6f614d', 'rgba(40,30,20,.5)'); poly(x, [[a, b - 3], [a + 3, b], [a, b + 3], [a - 3, b]], '#eec04a', null); }
    if (k === 'mud') { dots(8, 'rgba(0,0,0,.16)', 4); x.fillStyle = 'rgba(150,170,160,.2)'; x.beginPath(); x.ellipse(12, 19, 7, 3, 0, 0, 7); x.fill(); }
    if (k === 'water') for (const [a, b] of [[5, 9], [18, 17], [7, 25]]) line(x, [[a, b], [a + 3, b - 1.5], [a + 6, b]], 'rgba(220,240,245,.35)', 1.2);
  });
  for (const k in tiles) sp['tiles/' + k] = tiles[k];
  for (const k in B) sp['buildings/' + k] = mk(128, 64, B[k]);
  sp['buildings/wall'] = mk(64, 32, wall);
  for (const k in U) sp['units/' + k] = mk(96, 48, U[k]);
  for (const k in E) sp['enemies/' + k] = mk(96, 48, E[k]);

  A.keys = Object.keys(sp).concat(['oak','ridge','pine','rock','vein','forest','hill','ore'].map(k => 'detail/' + k)); A.real = {};
  A.get = k => sp[k];
  A.put = (k, i) => { sp[k] = i; A.real[k] = 1; };
  A.load = () => { for (const k of A.keys) { const i = new Image(); i.onload = () => { sp[k] = i; A.real[k] = 1; A.onload && A.onload(k); }; i.src = 'assets/' + k + '.png'; } };
  A.icon = (cv, k) => { const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.imageSmoothingQuality = 'high'; x.drawImage(sp[k], 0, 0, cv.width, cv.height); };
})(globalThis.MS);
