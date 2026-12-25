/* 国家モードの絵。assets/empire/ に画像があればそれを、なければ既存の絵から合成した仮の絵を使う。
   国の色は青緑の部分を塗り替えて作るので、国ごとに絵を描く必要はない */
(function (G) {
  const E = G.E, A = G.art, real = {}, cache = {}; A.keys.push('../assets/ui/gold', '../assets/ui/wood', '../assets/ui/stone', '../assets/ui/pop');
  const cv = (n, box, fn) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.scale(n / box, n / box); x.lineJoin = x.lineCap = 'round'; fn(x); return c; }, ink = '#1b1f1c';
  const P = (x, pts, f, w = 1.8) => { x.beginPath(); pts.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.closePath(); x.fillStyle = f; x.fill(); if (w) { x.strokeStyle = ink; x.lineWidth = w; x.stroke(); } };
  const O = (x, a, b, rx, ry, f, w = 1.8) => { x.beginPath(); x.ellipse(a, b, rx, ry, 0, 0, 7); x.fillStyle = f; x.fill(); if (w) { x.strokeStyle = ink; x.lineWidth = w; x.stroke(); } };
  const L = (x, pts, c, w) => { x.beginPath(); pts.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.strokeStyle = c; x.lineWidth = w; x.stroke(); };
  const im = k => A.get(k), S = (x, k, a, b, w, h = w) => { const i = im(k); if (i) x.drawImage(i, a, b, w, h); };
  const horse = (x, col) => { x.fillStyle = 'rgba(15,20,12,.3)'; x.beginPath(); x.ellipse(24, 43, 17, 4, 0, 0, 7); x.fill(); for (const [a, b] of [[13, 11], [18, 19], [30, 29], [35, 38]]) { L(x, [[a, 32], [b, 42]], ink, 5); L(x, [[a, 32], [b, 41]], col, 2.8); } P(x, [[9, 25], [13, 22], [31, 22], [36, 27], [33, 34], [13, 34], [9, 31]], col); P(x, [[30, 25], [34, 13], [39, 11], [46, 18], [44, 22], [39, 21], [36, 30]], col); L(x, [[33, 15], [30, 23]], '#3a2417', 3); L(x, [[9, 25], [4, 35]], '#3a2417', 3.4); O(x, 40, 15.5, .9, .9, ink, 0); };
  const tank = x => { x.fillStyle = 'rgba(15,20,12,.35)'; x.beginPath(); x.ellipse(24, 42, 20, 4, 0, 0, 7); x.fill(); P(x, [[4, 33], [8, 27], [39, 27], [44, 33], [40, 41], [8, 41]], '#3d4244'); for (const a of [11, 19, 27, 35]) O(x, a, 35, 3.6, 3.6, '#70777a', 1.2); P(x, [[8, 27], [12, 20], [36, 20], [40, 27]], '#267881'); P(x, [[15, 20], [17, 13], [29, 13], [32, 20]], '#1f626a'); P(x, [[30, 15], [46, 14], [46, 17], [31, 18]], '#4c5356', 1.4); O(x, 22, 13, 3, 1.8, '#ecaa38', 1.2); };
  const UNIT = {
    inf0: x => { S(x, 'units/soldier', 0, 0, 48); }, inf1: x => S(x, 'units/soldier', 0, 0, 48), inf2: x => S(x, 'units/knight', 0, 0, 48), inf3: x => S(x, 'units/gunner', 0, 0, 48), inf4: x => S(x, 'units/gunner', 0, 0, 48),
    rng0: x => S(x, 'units/archer', 0, 0, 48), rng1: x => S(x, 'units/archer', 0, 0, 48), rng2: x => S(x, 'units/archer', 0, 0, 48), rng3: x => S(x, 'units/gunner', 0, 0, 48), rng4: x => { S(x, 'units/gunner', -3, -3, 44); P(x, [[25, 33], [45, 28], [45, 32], [27, 37]], '#4c5356', 1.4); L(x, [[33, 34], [29, 43]], ink, 2); L(x, [[33, 34], [39, 43]], ink, 2); },
    cav1: x => { horse(x, '#8a5a36'); S(x, 'units/soldier', 5, -6, 33); }, cav2: x => { horse(x, '#b9b2a2'); S(x, 'units/knight', 5, -6, 33); }, cav3: x => { horse(x, '#54382a'); S(x, 'units/gunner', 5, -6, 33); }, cav4: tank,
    sie1: x => S(x, 'enemies/ram', 0, 0, 48), sie2: x => { O(x, 13, 38, 6, 6, '#8a5f34'); O(x, 35, 38, 6, 6, '#8a5f34'); P(x, [[6, 35], [42, 35], [42, 30], [6, 30]], '#9b5a2e'); P(x, [[20, 30], [23, 16], [26, 16], [29, 30]], '#7f4624'); L(x, [[9, 26], [42, 9]], ink, 5); L(x, [[9, 26], [42, 9]], '#bf783d', 3); O(x, 42, 8, 4, 4, '#afa58f'); P(x, [[5, 23], [13, 21], [14, 29], [6, 31]], '#12818a'); }, sie3: x => S(x, 'units/cannon', 0, 0, 48), sie4: x => S(x, 'units/cannon', 0, 0, 48),
  };
  const GOODS = {
    gold: x => S(x, '../assets/ui/gold', 0, 0, 48), wood: x => S(x, '../assets/ui/wood', 0, 0, 48), stone: x => S(x, '../assets/ui/stone', 0, 0, 48),
    food: x => { for (const [a, r] of [[14, -.25], [24, 0], [34, .25]]) { x.save(); x.translate(24, 44); x.rotate(r); L(x, [[0, 0], [0, -24]], ink, 4.5); L(x, [[0, 0], [0, -24]], '#c99332', 2.5); for (let i = 0; i < 4; i++) { O(x, -3.6, -20 - i * 5, 3.4, 4, '#ecc04e', 1.3); O(x, 3.6, -20 - i * 5, 3.4, 4, '#f5d778', 1.3); } O(x, 0, -40, 3, 4.4, '#f5d778', 1.3); x.restore(); } P(x, [[17, 35], [31, 35], [32, 40], [16, 40]], '#b8452f', 1.4); },
    horse: x => { P(x, [[12, 44], [14, 26], [20, 12], [22, 5], [27, 11], [37, 18], [42, 28], [37, 33], [30, 28], [29, 36], [33, 44]], '#a4683c'); P(x, [[12, 44], [14, 26], [20, 12], [16, 14], [8, 28], [7, 42]], '#4a2d1c', 1.4); O(x, 28, 18, 1.6, 1.6, ink, 0); },
    spice: x => { P(x, [[10, 40], [8, 24], [15, 17], [33, 17], [40, 24], [38, 40], [32, 44], [16, 44]], '#b86b3c'); O(x, 24, 18, 11, 5, '#d9432f'); P(x, [[15, 17], [24, 6], [33, 17], [24, 21]], '#e8573a', 1.4); P(x, [[12, 28], [36, 28], [36, 33], [12, 33]], '#ecaa38', 1.2); },
    ale: x => { P(x, [[11, 14], [31, 14], [31, 42], [11, 42]], '#b9793a'); P(x, [[11, 14], [31, 14], [31, 19], [11, 19]], '#f4ead2', 1.4); for (const y of [24, 33]) L(x, [[11, y], [31, y]], '#6b4422', 2); x.beginPath(); x.arc(35, 28, 7, -1.4, 1.4); x.strokeStyle = ink; x.lineWidth = 5; x.stroke(); x.strokeStyle = '#b9793a'; x.lineWidth = 2.6; x.stroke(); O(x, 14, 11, 5, 4, '#fff8e6', 1.2); O(x, 22, 10, 6, 5, '#fff8e6', 1.2); O(x, 29, 12, 4, 3.5, '#fff8e6', 1.2); },
    sugar: x => { P(x, [[8, 22], [22, 15], [36, 22], [22, 29]], '#ffffff'); P(x, [[8, 22], [22, 29], [22, 43], [8, 36]], '#e6ddd0'); P(x, [[36, 22], [22, 29], [22, 43], [36, 36]], '#d0c5b4'); P(x, [[26, 9], [34, 5], [42, 9], [34, 13]], '#fffdf6', 1.2); },
    tea: x => { P(x, [[24, 44], [10, 30], [12, 14], [24, 5], [36, 14], [38, 30]], '#5f9a3e'); L(x, [[24, 44], [24, 9]], '#2f5a24', 2.4); for (const y of [17, 25, 33]) { L(x, [[24, y + 4], [15, y]], '#2f5a24', 1.6); L(x, [[24, y + 4], [33, y]], '#2f5a24', 1.6); } },
    cloth: x => { P(x, [[7, 16], [33, 9], [41, 17], [15, 25]], '#cdb8e8'); P(x, [[7, 16], [15, 25], [15, 39], [7, 30]], '#8d74b4'); P(x, [[15, 25], [41, 17], [41, 31], [15, 39]], '#a78bd0'); L(x, [[19, 28], [38, 22]], '#ecdffa', 1.6); L(x, [[19, 33], [38, 27]], '#ecdffa', 1.6); },
    powder: x => { P(x, [[12, 15], [36, 15], [40, 28], [36, 43], [12, 43], [8, 28]], '#7a5230'); for (const y of [21, 36]) L(x, [[10, y], [38, y]], '#c0a060', 3); O(x, 24, 15, 12, 4.5, '#24262a'); L(x, [[27, 13], [33, 6], [39, 8]], '#e8d9b0', 2); O(x, 40, 7, 2.6, 2.6, '#ff9a3c', 0); },
    steel: x => { for (const [a, b] of [[6, 30], [22, 30], [14, 18]]) { P(x, [[a, b + 10], [a + 3, b], [a + 17, b], [a + 20, b + 10]], '#a9bccd'); L(x, [[a + 5, b + 3], [a + 15, b + 3]], '#f2f8ff', 1.8); } },
    machine: x => { for (let k = 0; k < 8; k++) { x.save(); x.translate(24, 25); x.rotate(k * Math.PI / 4); P(x, [[-4, -20], [4, -20], [5, -12], [-5, -12]], '#b99a62', 1.4); x.restore(); } O(x, 24, 25, 14, 14, '#cdb077'); O(x, 24, 25, 5.5, 5.5, '#2b2f33'); },
    oil: x => { P(x, [[12, 10], [36, 10], [36, 42], [12, 42]], '#4b5b66'); O(x, 24, 10, 12, 4, '#6f818d'); for (const y of [20, 31]) L(x, [[12, y], [36, y]], '#27323a', 2.4); P(x, [[24, 21], [29, 29], [24, 34], [19, 29]], '#15181b', 1.2); },
    rubber: x => { O(x, 24, 25, 18, 18, '#33302d'); O(x, 24, 25, 11, 11, '#8f8577'); O(x, 24, 25, 4, 4, '#33302d'); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; L(x, [[24 + Math.cos(a) * 13, 25 + Math.sin(a) * 13], [24 + Math.cos(a) * 17, 25 + Math.sin(a) * 17]], '#7a7267', 1.6); } },
    fert: x => { P(x, [[12, 14], [18, 8], [30, 8], [36, 14], [39, 42], [9, 42]], '#d9c9a0'); L(x, [[14, 15], [34, 15]], '#8a6f42', 3); L(x, [[24, 37], [24, 24]], '#5f7a34', 2.6); O(x, 19, 24, 5, 3, '#8fae52', 1.2); O(x, 29, 22, 5, 3, '#8fae52', 1.2); },
    know: x => { P(x, [[6, 12], [23, 15], [23, 40], [6, 36]], '#f3e6c6'); P(x, [[42, 12], [25, 15], [25, 40], [42, 36]], '#fff3d9'); L(x, [[24, 15], [24, 41]], '#8a5f34', 3); for (const y of [20, 25, 30]) { L(x, [[10, y - 1], [19, y + 1]], '#a08a66', 1.6); L(x, [[38, y - 1], [29, y + 1]], '#a08a66', 1.6); } },
    army: x => { L(x, [[10, 40], [38, 9]], ink, 6.5); L(x, [[10, 40], [38, 9]], '#d7e0e4', 3.6); L(x, [[38, 40], [10, 9]], ink, 6.5); L(x, [[38, 40], [10, 9]], '#d7e0e4', 3.6); L(x, [[8, 31], [18, 41]], '#ecaa38', 4.4); L(x, [[40, 31], [30, 41]], '#ecaa38', 4.4); },
  };
  const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); let h = M === r ? (g - b) / d : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, s, l]; };
  const rgb = (h, s, l) => { const f = n => { const k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  /* 青緑・緑・紺の布だけを国の色へ。金属・肌・木はそのまま */
  function tint(src, color) { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0); try { const d = x.getImageData(0, 0, c.width, c.height), p = d.data, [H, Sx] = hsl(...hex(color)); for (let i = 0; i < p.length; i += 4) { if (p[i + 3] < 20) continue; const [h, s, l] = hsl(p[i], p[i + 1], p[i + 2]); if (h > 95 && h < 250 && s > .24 && l > .06 && l < .85) { const o = rgb(H, Math.min(1, Sx * (.65 + s * .5)), Math.min(.9, l * 1.08 + .02)); p[i] = o[0]; p[i + 1] = o[1]; p[i + 2] = o[2]; } } x.putImageData(d, 0, 0); } catch (e) { /* file:// では塗り替えられない。足元の輪で国を示す */ } return c; }
  function metal(src, h, s, k) { const c = cv(96, 96, x => x.drawImage(src, 0, 0, 96, 96)); try { const x = c.getContext('2d'), d = x.getImageData(0, 0, 96, 96), p = d.data; for (let i = 0; i < p.length; i += 4) if (p[i + 3]) { const l = hsl(p[i], p[i + 1], p[i + 2])[2], o = rgb(h, s, Math.min(1, l * k)); p[i] = o[0]; p[i + 1] = o[1]; p[i + 2] = o[2]; } x.putImageData(d, 0, 0); } catch (e) { /* 同上 */ } return c; }
  const memo = (k, f) => cache[k] || (cache[k] = f());
  // 色ごとの紋章。輪郭と金具は共通、意匠は国ごとに変える。
  const devices = [
    'M24 10l2.6 7 7-3-3 7 6 3-7 2 2 7-7-4-7 4 2-7-7-2 6-3-3-7 7 3z',
    'M24 10l11 11-11 12-11-12z M24 16l-5 5 5 6 5-6z',
    'M24 11q-7 6 0 16-2-12-11-12 0 13 11 15 11-2 11-15-9 0-11 12 7-10 0-16z',
    'M12 14h6l3 10 2-9-2-3h6l-2 3 2 9 3-10h6l-5 13h-5v6h-4v-6h-5z',
    'M22 11h4v7h7v5h-7v10h-4V23h-7v-5h7z',
    'M12 26h4v-5h4v-5h3v-5h3v5h3v5h4v5h3v4H12z',
    'M12 14l10 3 2-5 2 5 10-3-3 7-6 2-3 9-3-9-6-2z',
    'M14 15h20v4H14z M17 21h14v4H17z M21 27h6v4h-6z',
    'M21 10q-13 13 2 21 10 1 12-9-14 7-14-12z',
    'M33 21a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
    'M13 16q6-6 11 0t11 0v5q-6 6-11 0t-11 0z M13 24q6-6 11 0t11 0v4q-6 6-11 0t-11 0z'
  ];
  function arms(x, color) {
    const shield = new Path2D('M5 7Q17 8 24 3Q31 8 43 7L41 23Q40 36 24 45Q8 36 7 23Z');
    const metal = x.createLinearGradient(8,3,36,44);
    ['#a06628','#fff1ae','#a1682b','#ffe196','#825024'].forEach((c,i) => metal.addColorStop(i/4,c));
    x.fillStyle = color;
    x.fill(shield);
    x.save();
    x.clip(shield);
    const satin = x.createLinearGradient(4,0,44,0);
    ['#0d061380','#fff3c637','#33140133','#0e0a1659','#ffffdd30','#10091890'].forEach((c,i) => satin.addColorStop(i/5,c));
    x.fillStyle = satin;
    x.fillRect(0,0,48,48);
    x.restore();
    x.strokeStyle = '#231709';
    x.lineWidth = 5;
    x.stroke(shield);
    x.strokeStyle = metal;
    x.lineWidth = 2.8;
    x.stroke(shield);
    const i = G.EARTH.civs.findIndex(c => c.color === color);
    const emblem = new Path2D(devices[i] || devices[parseInt(color.slice(1),16) % devices.length] || devices[0]);
    x.strokeStyle = '#381e0b';
    x.lineWidth = 1.6;
    x.stroke(emblem);
    x.fillStyle = '#ffe5a1';
    x.fill(emblem,'evenodd');
  }
  const tiles = {nation:0, era:1, dip:2, market:3, army:4, gold:5, food:6, wood:7, stone:8, know:9, compass:10, menu:11};
  function insignia(name) {
    if (!real.regalia || !(name in tiles)) return null;
    return memo('regalia:'+name, () => cv(128,128,x => {
      const i = tiles[name], img = real.regalia, cell = img.width / 4;
      x.imageSmoothingQuality = 'high';
      x.drawImage(img, (i%4)*cell, Math.floor(i/4)*cell, cell, cell, 2,2,124,124);
    }));
  }

  const X = G.eart = {
    insignia,
    unit(role, era, color, look) { const k = look && real['units/' + look] ? look : role + era; return memo('u' + k + color, () => tint(real['units/' + k] || cv(96, 48, UNIT[k] || UNIT.inf0), color || '#777777')); },
    fieldUnit(role,era,color,side) {
      return memo('field'+role+era+color+side, () => cv(96,96,x=>{
        const sprite=X.unit(role,era,color);
        // ローカル起動で画素の読出しが制限されても、敵味方を区別できるようにする。
        x.drawImage(sprite,0,0,96,96);
        x.globalCompositeOperation='source-atop';
        x.fillStyle=side?'rgba(201,48,22,.34)':'rgba(4,99,133,.12)';
        x.fillRect(0,0,96,96);
      }));
    },
    good(g) { return insignia(g) || memo('g' + g, () => real['goods/' + g] || (g === 'copper' ? metal(im('../assets/ui/gold'), 20, .62, .88) : g === 'iron' ? metal(im('../assets/ui/gold'), 212, .16, .95) : g === 'coal' ? metal(im('../assets/ui/stone'), 225, .12, .38) : cv(96, 48, GOODS[g]))); },
    city(era, color) { return memo('c' + era + color, () => tint(real['city/era' + era] || cv(128, 64, x => S(x, 'buildings/' + ['house', 'barracks', 'hq', 'hq', 'hq'][era], 0, 0, 64)), color)); },
    /* 地域の施設。fac/ の絵がなければ、近い既存の絵を使う */
    fac(k) { const o = E.FAC[k]; if (o && (o.mill || k === 'well') && !real['fac/' + k]) return memo('fac' + k, () => cv(128, 128, x => { const b = real['bld/work'] || im('buildings/' + o.icon); if (b) x.drawImage(b, 0, 0, 128, 128); const q = o.mill && X.good(o.out); if (q) x.drawImage(q, 74, 70, 54, 54); })); return real['fac/' + k] || real[{ farm: 'bld/farm', spec: 'bld/work', market: 'bld/market', school: 'bld/school' }[k]] || im('buildings/' + (E.FAC[k]?.icon || 'house')); },
    bld(k) { return X.fac(k); },
    tile(k) { return real['tile/' + k] || null; },
    crest(color) { return memo('s'+color, () => cv(144,48,x => arms(x,color))); },
    paint(el) { const [t, a, b, c, d] = el.dataset.art.split('|'), i = X[t](a, t === 'unit' ? +b : b, c, d), x = el.getContext('2d'); x.clearRect(0, 0, el.width, el.height); x.imageSmoothingQuality = 'high'; if (i) x.drawImage(i, 0, 0, el.width, el.height); },
    all(root) { root.querySelectorAll('[data-art]').forEach(X.paint); },
    /* 既存の絵と追加の絵をすべて読み終えてから始める */
    load(done) { const jobs = A.keys.map(k => ['a', k, k.startsWith('../') ? k.slice(3) + '.png' : 'assets/' + k + '.png']).concat((G.EMPIRE_ART || []).filter(k => !k.startsWith('gear/') && !k.startsWith('battle/')).map(k => ['e', k, 'assets/empire/' + k + '.png'])); jobs.push(['e','regalia','assets/empire/regalia.webp']); let n = jobs.length; const end = () => { if (!--n) done(); }; for (const [t, k, src] of jobs) { const i = new Image(); i.onload = () => { if (t === 'a') { A.put(k, i); } else real[k] = i; end(); }; i.onerror = end; i.src = src; } },
  };
})(globalThis.MS);
