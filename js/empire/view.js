/* 世界地図の描画。状態は読むだけ */
(function (G) {
  const E = G.E; let PW = 960, PH = 640, K = 2, MW = 1920, MH = 1280; const pix = (x, y) => Math.min(PH - 1, Math.max(0, y / K | 0)) * PW + Math.min(PW - 1, Math.max(0, x / K | 0)), TAU = Math.PI * 2, hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // Static atlas shading is seeded independently of the simulation.
  function atlas(g, heights, regions, map, seed) {
    const r = G.rng(seed ^ 0x731cb);
    const w = MW, h = MH;
    g.save();
    g.lineWidth = 1;
    g.strokeStyle = '#baddde20';
    g.beginPath();
    for (let x = 0; x < w; x += 128) {
      for (let y = 0; y < h; y += 2) {
        if (heights[pix(x,y)] < -.04) {
          g.moveTo(x,y); g.lineTo(x,y+2);
        }
      }
    }
    for (let y = 0; y < h; y += 128) {
      for (let x = 0; x < w; x += 2) {
        if (heights[pix(x,y)] < -.04) {
          g.moveTo(x,y); g.lineTo(x+2,y);
        }
      }
    }
    g.stroke();
    for (let i = 0; i < 18000; i++) {
      const x = r()*w, y = r()*h, j = pix(x,y);
      if (heights[j] <= 0) {
        if (r() > .31) continue;
        const l = 2 + r()*11;
        g.strokeStyle = r()<.65 ? '#d3f4e222' : '#0d21302e';
        g.beginPath(); g.moveTo(x,y);
        g.quadraticCurveTo(x+l*.5,y-2,x+l,y);
        g.stroke();
      } else if (regions[j] !== 255 && regions[j] !== undefined) {
        const land = map.regs[regions[j]].land;
        if (land === 'marsh' || land === 'desert') {
          g.strokeStyle = land === 'marsh' ? '#315f6280' : '#f6dc976e';
          g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+7,y-4,x+15,y); g.stroke();
        } else {
          g.fillStyle = r()>.48 ? '#66582845' : '#f2e09847';
          g.fillRect(x,y,1+r()*3,1.5);
        }
      }
    }
    g.restore();
  }

  class WorldView {
    constructor(cv) { this.cv = cv; this.c = cv.getContext('2d'); this.cam = { x: 960, y: 640, z: .8 }; this.pad = { top: 0, bottom: 0 }; this.ground = document.createElement('canvas'); this.pol = document.createElement('canvas'); this.mini = document.createElement('canvas'); this.mode = 'pol'; this.fx = []; }
    resize() { this.r = Math.min(2, devicePixelRatio || 1); this.w = this.cv.clientWidth; this.h = this.cv.clientHeight; this.cv.width = this.w * this.r; this.cv.height = this.h * this.r; this.clamp(); }
    clamp() { const c = this.cam, v = this.h - this.pad.top - this.pad.bottom; c.z = Math.min(2.4, Math.max(Math.max(this.w / MW, v / MH), .3, c.z)); const hw = this.w / 2 / c.z, t = this.pad.top / c.z, b = this.pad.bottom / c.z, hh = this.h / 2 / c.z; if (this.wrap) c.x = ((c.x % MW) + MW) % MW; else c.x = Math.min(MW - hw + (this.pad.right || 0) / c.z, Math.max(hw, c.x)); c.y = Math.max(hh - t, Math.min(MH - hh + b, c.y)); }
    toWorld(x, y) { return { x: (x - this.w / 2) / this.cam.z + this.cam.x, y: (y - this.h / 2) / this.cam.z + this.cam.y }; }
    /* 東西につながる地図での x の差（短い向き） */
    dx(a, b) { const d = a - b; return this.wrap ? d - MW * Math.round(d / MW) : d; }
    look(x, y) { this.cam.x = x + (this.pad.right || 0) / 2 / this.cam.z; this.cam.y = y + (this.pad.bottom - this.pad.top) / 2 / this.cam.z; this.clamp(); }
    zoomAt(x, y, k) { const a = this.toWorld(x, y); this.cam.z *= k; this.clamp(); const b = this.toWorld(x, y); this.cam.x += a.x - b.x; this.cam.y += a.y - b.y; this.clamp(); }

    /* 地形の下絵。重いので世界ごとに一度だけ作る */
    build(w) {
      MW = w.map.W; MH = w.map.H; this.wrap = !!w.map.wrap; K = Math.max(2, MW / 1200); PW = Math.round(MW / K); PH = Math.round(MH / K); this.ground.width = MW; this.ground.height = MH; this.pol.width = PW; this.pol.height = PH; this.cam.x = Math.min(this.cam.x, MW); this.cam.y = Math.min(this.cam.y, MH);
      const m = w.map, N = PW * PH, hs = new Float32Array(N), id = this.id = new Uint8Array(N).fill(255), id2 = this.id2 = new Uint8Array(N).fill(255), id3 = this.id3 = new Uint8Array(N).fill(255), e1 = this.e1 = new Float32Array(N), e2 = this.e2 = new Float32Array(N), o = [];
      for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const X = (x + .5) * K, Y = (y + .5) * K, i = y * PW + x, h = hs[i] = m.height(X, Y); if (h <= 0) continue; let c = -1; const cx = Math.min(m.CW - 1, X / m.S | 0), cy = Math.min(m.CH - 1, Y / m.S | 0); for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = m.comp[Math.max(0, Math.min(m.CH - 1, cy + b)) * m.CW + Math.max(0, Math.min(m.CW - 1, cx + a))]; if (q >= 0) { c = q; break; } } if (c < 0) continue; m.near(X, Y, c, o); if (o[0] < 0) continue; id[i] = o[0]; id2[i] = o[1] < 0 ? 255 : o[1]; id3[i] = o[2] < 0 ? 255 : o[2]; e1[i] = (o[4] - o[3]) / 2 / K; e2[i] = (o[5] - o[3]) / 2 / K; }
      const im = new ImageData(PW, PH), p = im.data, r = G.rng(w.seed + 3), LC = { plain: [150, 158, 92], forest: [92, 122, 70], hill: [164, 147, 100], mountain: [140, 130, 115], desert: [206, 180, 122], marsh: [112, 128, 88] };
      const grain = G.rng(w.seed ^ 517);
      const GW = Math.ceil(PW / 8) + 3, GH = Math.ceil(PH / 8) + 3, field = Float32Array.from({length: GW*GH}, () => grain() - .5);
      function grainAt(x,y,scale) {
        const u = x/scale, v = y/scale, j = Math.floor(v)*GW+Math.floor(u);
        const a = u%1, b = v%1;
        return (field[j]*(1-a)+field[j+1]*a)*(1-b) + (field[j+GW]*(1-a)+field[j+GW+1]*a)*b;
      }
      for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
        const i = y * PW + x, h = hs[i]; let c; const l = hs[y * PW + Math.max(0, x - 2)], u = hs[Math.max(0, y - 2) * PW + x], n = (r()-.5)*15 + grainAt(x,y,8)*13 + grainAt(x,y,32)*22;
        if (h <= 0) {
          const d = Math.max(0,1+h*3.2);
          c = mix([17,48,67], [67,137,147], d*d);
          if (d > .93) c = mix(c,[218,222,190],(d-.93)*10);
          const shelf = d > .4 && Math.abs((d*7)%1-.5)<.055 ? 12 : 0;
          c = c.map(v => v + n*.55 + shelf);
        }
        else { const base = id[i] === 255 ? LC.plain : mix(LC[m.regs[id[i]].land], id2[i] === 255 ? LC.plain : LC[m.regs[id2[i]].land], Math.max(0, .5 - e1[i] / 22)); c = mix(base, [118, 110, 100], Math.min(1, Math.max(0, h - .5) * 1.5)); c = mix(c, [226, 228, 224], Math.min(.8, Math.max(0, h - .9) * 6)); const s = Math.max(-.34, Math.min(.34, ((h - Math.max(0, l)) + (h - Math.max(0, u))) * 3.6)); c = c.map(v => v * (1 + s) + n); if (h < .035) c = mix([226, 209, 160], c, h / .035); }
        p[i * 4] = c[0]; p[i * 4 + 1] = c[1]; p[i * 4 + 2] = c[2]; p[i * 4 + 3] = 255;
      }
      const t = document.createElement('canvas'); t.width = PW; t.height = PH; t.getContext('2d').putImageData(im, 0, 0); const g = this.ground.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(t, 0, 0, MW, MH);
      atlas(g,hs,id,m,w.seed);
      const pr = []; for (let k = 0; k < 5200 * MW * MH / 2457600; k++) { const X = r() * MW, Y = r() * MH, i = pix(X, Y); if (hs[i] < .05 || id[i] === 255) continue; const L = m.regs[id[i]].land, R = m.regs[id[i]]; if (Math.hypot(R.x - X, R.y - Y - 4) < 30) continue; const q = r(), tree = L === 'forest' ? .95 : L === 'marsh' ? .3 : L === 'plain' ? .13 : L === 'hill' ? .16 : .04, rock = L === 'mountain' ? .7 : L === 'hill' ? .3 : L === 'desert' ? .12 : .02; if (q < tree) pr.push([X, Y, 'pine', 15 + r() * 13]); else if (q < tree + rock) pr.push([X, Y, 'rock', (L === 'mountain' ? 20 : 12) + r() * 14]); }
      pr.sort((a, b) => a[1] - b[1]); for (const [X, Y, k, s] of pr) { const i = G.art.get('detail/' + k); if (i) { g.globalAlpha = .92; g.drawImage(i, X - s / 2, Y - s * .85, s, s); } } g.globalAlpha = 1;
      this.mini.width = 192; this.mini.height = Math.round(192 * MH / MW); const q = this.mini.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(this.ground, 0, 0, this.mini.width, this.mini.height); this.paint(w);
    }
    key(w, r) { // 塗り分けの区分。同じ値どうしの間には国境を引かない
      const g = w.s.reg[r]; if (this.mode === 'good') return 0; return g.own < 0 ? -1 : g.own;
    }
    color(w, r) {
      const g = w.s.reg[r], me = Math.max(0, w.s.me); if (this.mode === 'good') { const k = w.map.regs[r].good; return w.unlocked(me, k) ? [E.GOOD[k].color, .62] : ['#30363a', .5]; } if (this.mode === 'calm') { if (g.own < 0) return ['#e8dcc0', .05]; if (g.own !== me) return ['#3a4248', .5]; const u = g.reb ? 100 : g.un; return [u > 70 ? '#c5301f' : u > 40 ? '#d9772e' : u > 18 ? '#d8bb45' : '#4fa565', .62]; }
      if (g.own < 0) return ['#e8dcc0', this.mode === 'dip' ? .1 : .06]; if (this.mode === 'dip') { if (g.own === me) return ['#eac37d', .6]; const n = w.s.nat[me]; if (w.hos[me]?.[g.own]) return ['#c5301f', .68]; if (w.friendly(me, g.own)) return ['#3d82d0', .62]; if (n.truce[g.own] > w.s.t) return ['#8c7aa8', .5]; const v = n.rel[g.own]; return v >= 25 ? ['#4fa565', .55] : v > -25 ? ['#9aa19a', .5] : ['#cf7a35', .58]; } return [w.s.nat[g.own].color, .42];
    }
    paint(w) { // 国の色と国境
      const N = PW * PH, im = new ImageData(PW, PH), p = im.data, R = w.s.reg.map((g, r) => { const [c, a] = this.color(w, r); return { c: hex(c), a, k: this.key(w, r), occ: g.occ >= 0 && this.mode === 'pol' ? hex(w.s.nat[g.occ].color) : null }; });
      for (let i = 0; i < N; i++) {
        const a = this.id[i]; if (a === 255) continue; const A = R[a], b = this.id2[i], d = this.id3[i]; let e = 99; if (b !== 255 && R[b].k !== A.k) e = this.e1[i]; else if (d !== 255 && R[d].k !== A.k) e = this.e2[i]; const x = i % PW, y = i / PW | 0; if (x > 1 && x < PW - 2 && y > 1 && y < PH - 2 && A.k !== -1 && (this.id[i - 2] === 255 || this.id[i + 2] === 255 || this.id[i - PW * 2] === 255 || this.id[i + PW * 2] === 255)) e = Math.min(e, 2.2);
        let c = A.c, al = A.a; if (A.k !== -1 && al) al = Math.min(.92, al + .42 * Math.exp(-e / 4.5)); if (A.occ && ((x + y) % 9 < 4)) { c = A.occ; al = .72; } if (e < .75 && (A.k !== -1 || this.mode === 'pol')) { c = A.k === -1 ? [60, 48, 30] : c.map(v => v * .35); al = A.k === -1 ? .35 : .95; } else if (b !== 255 && this.e1[i] < .5) { c = [30, 24, 16]; al = this.mode === 'good' ? .6 : Math.max(al, .42); }
        const j = i * 4; p[j] = c[0]; p[j + 1] = c[1]; p[j + 2] = c[2]; p[j + 3] = al * 255;
      }
      this.pol.getContext('2d').putImageData(im, 0, 0);
    }
    regionAt(w, x, y) { if (this.wrap) x = ((x % MW) + MW) % MW; const X = x / K | 0, Y = y / K | 0; if (X < 0 || Y < 0 || X >= PW || Y >= PH) return -1; const i = this.id[Y * PW + X]; if (i !== 255) return i; let b = -1, bd = 34; w.map.regs.forEach((g, k) => { const d = Math.hypot(this.dx(g.x, x), g.y - y); if (d < bd) { bd = d; b = k; } }); return b; }
    /* 部隊の表示位置。移動中は2地域の間を補間し、同じ場所の部隊は横に並べる */
    place(w, frac = 0) {
      const by = {}, out = []; for (const a of w.s.arm) { if (a.gar) continue; const g = w.map.regs[a.r]; if (a.path.length && a.go > 0 && !a.bat) { const t = w.map.regs[a.path[0]], q = Math.min(1, (a.go + frac) / a.tot); out.push({ a, x: g.x - 36 * (1 - q) + this.dx(t.x, g.x) * q, y: g.y + 12 + (t.y - g.y) * q }); } else (by[a.r] = by[a.r] || []).push(a); }
      for (const r in by) { const l = by[r], g = w.map.regs[r], b = w.s.bat.find(b => b.r === +r); if (b) { let i = 0, j = 0; for (const a of l) { const at = b.a.includes(a.id); out.push({ a, x: g.x + (at ? -30 - i++ * 12 : 30 + j++ * 12), y: g.y + 30 }); } } else l.forEach((a, i) => out.push({ a, x: g.x + (i % 2 ? 1 : -1) * (36 + (i >> 1) * 30), y: g.y + 12 + (i >> 1) * 8 })); } return out.sort((p, q) => p.y - q.y);
    }
    draw(w, ui, frac, dt) {
      const c = this.c, z = this.cam.z, r = this.r, s = w.s, M = w.map.regs, me = s.me, inv = 1 / Math.max(.62, Math.min(1.25, z)), now = performance.now() / 1000; c.setTransform(r, 0, 0, r, 0, 0); c.fillStyle = '#16303f'; c.fillRect(0, 0, this.w, this.h); const wrap = this.wrap, hw = this.w / 2 / z, offs = wrap ? [-1, 0, 1].filter(k => this.cam.x - hw < (k + 1) * MW && this.cam.x + hw > k * MW) : [0]; this.pos = this.place(w, frac);
      // 東西がつながる地図は、画面にかかる分だけ左右にずらして描き重ねる
      for (const ox of offs) { c.setTransform(r * z, 0, 0, r * z, r * (this.w / 2 - (this.cam.x - ox * MW) * z), r * (this.h / 2 - this.cam.y * z)); c.imageSmoothingQuality = 'high'; c.drawImage(this.ground, 0, 0); c.drawImage(this.pol, 0, 0, MW, MH);
      c.setLineDash([4, 9]); c.lineCap = 'round'; c.strokeStyle = 'rgba(240,226,190,.5)'; c.lineWidth = 2.4; const eraMe = me >= 0 ? s.nat[me].era : 4; for (const g of M) for (const a of g.adj) if (a.sea && a.id > g.id) { const t = M[a.id]; c.strokeStyle = a.ocean ? (eraMe >= 3 ? 'rgba(160,210,240,.55)' : 'rgba(160,210,240,.18)') : 'rgba(240,226,190,.5)'; c.beginPath(); if (wrap) { const tx = g.x + this.dx(t.x, g.x); c.moveTo(g.x, g.y); c.quadraticCurveTo((g.x + tx) / 2, (g.y + t.y) / 2 - 26, tx, t.y); } else if (Math.abs(t.x - g.x) > MW / 2) { const [L, R] = g.x < t.x ? [g, t] : [t, g], my = (L.y + R.y) / 2; c.moveTo(L.x, L.y); c.quadraticCurveTo(L.x / 2, my - 20, 0, my); c.moveTo(R.x, R.y); c.quadraticCurveTo((R.x + MW) / 2, my - 20, MW, my); } else { c.moveTo(g.x, g.y); c.quadraticCurveTo((g.x + t.x) / 2, (g.y + t.y) / 2 - 26, t.x, t.y); } c.stroke(); } c.setLineDash([]);
      if (ui.sel >= 0) { const g = M[ui.sel]; c.strokeStyle = '#fff3d9'; c.lineWidth = 3 * inv; c.beginPath(); c.ellipse(g.x, g.y + 8, 34 + Math.sin(now * 4) * 1.5, 22, 0, 0, TAU); c.stroke(); }
      for (const t of ui.targets || []) { const g = M[t]; c.fillStyle = 'rgba(255,224,140,.25)'; c.strokeStyle = '#ffe08c'; c.lineWidth = 2 * inv; c.beginPath(); c.ellipse(g.x, g.y + 8, 30, 19, 0, 0, TAU); c.fill(); c.stroke(); }
      const city = M.map((g, i) => i).sort((a, b) => M[a].y - M[b].y); c.textAlign = 'center';
      for (const i of city) {
        const g = M[i], q = s.reg[i], o = q.own; if (o >= 0) { const n = s.nat[o], cap = n.cap === i, v = cap ? 66 : 30 + Math.min(12, q.pop * .6); const im = cap ? G.eart.city(Math.max(0, n.era), n.color) : G.eart.city(q.pop > 9 && n.era > 0 ? 1 : 0, n.color); c.fillStyle = 'rgba(20,18,10,.28)'; c.beginPath(); c.ellipse(g.x, g.y + v * .3, v * .5, v * .16, 0, 0, TAU); c.fill(); if (im) c.drawImage(im, g.x - v / 2, g.y - v * .62, v, v); if (w.count(i, 'fort')) { const f = G.art.get('buildings/tower'); if (f) c.drawImage(f, g.x + v * .28, g.y - 14, 24, 24); } }
        else if (q.wild) { const t = G.eart.unit('inf', 0, '#8a7a5c'); c.drawImage(t, g.x - 15, g.y - 20, 30, 30); }
        if (q.reb) { const b = 5 + Math.abs(Math.sin(now * 5 + i)) * 3; c.fillStyle = '#e2502b'; c.beginPath(); c.moveTo(g.x + 14, g.y - 16); c.quadraticCurveTo(g.x + 12, g.y - 30 - b, g.x + 21, g.y - 36 - b); c.quadraticCurveTo(g.x + 31, g.y - 26, g.x + 27, g.y - 16); c.fill(); c.fillStyle = '#ffd36b'; c.beginPath(); c.ellipse(g.x + 21, g.y - 19, 3.6, 5, 0, 0, TAU); c.fill(); }
        if (q.set) this.ring(g.x, g.y, 24, 1 - q.set.left / q.set.tot, s.nat[q.set.by].color); if (q.siege) this.ring(g.x, g.y, 30, q.siege.p, '#ff6b3d');
        if (this.mode === 'good') { const k = M[i].good, kn = w.unlocked(Math.max(0, me), k); c.fillStyle = 'rgba(14,22,28,.82)'; c.beginPath(); c.arc(g.x, g.y - 6, 19 * inv, 0, TAU); c.fill(); if (kn) c.drawImage(G.eart.good(k), g.x - 15 * inv, g.y - 6 - 15 * inv, 30 * inv, 30 * inv); else { c.fillStyle = '#cfc6ab'; c.font = `700 ${18 * inv}px Georgia,serif`; c.fillText('?', g.x, g.y); } }
      }
      if (z > .5) for (const i of city) { const g = M[i], q = s.reg[i], cap = q.own >= 0 && s.nat[q.own].cap === i; if (z < .75 && !cap) continue; c.font = `${cap ? 700 : 600} ${(cap ? 14 : 12) * inv}px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif`; c.lineWidth = 3.4 * inv; c.strokeStyle = 'rgba(14,20,24,.82)'; const t = g.name, y = g.y + (cap ? 35 : 25);
        if (cap) {
          const width = c.measureText(t).width+18*inv;
          c.fillStyle = '#101e2beb'; c.strokeStyle = q.own===me ? '#efca79' : s.nat[q.own].color;
          c.lineWidth = 1.5*inv;
          c.beginPath(); c.roundRect(g.x-width/2,y-15*inv,width,21*inv,4*inv);
          c.fill(); c.stroke(); c.strokeStyle='#101e2b';
        }
         c.strokeText(t, g.x, y); c.fillStyle = cap ? '#ffe9b8' : '#f4ecd6'; c.fillText(t, g.x, y); }
      if (z <= .75) for (let n = 0; n < s.nat.length; n++) { const N = s.nat[n]; if (N.dead) continue; const g = M[N.cap]; c.font = `700 ${17 / z * .8}px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif`; c.lineWidth = 4 / z * .8; c.strokeStyle = 'rgba(14,20,24,.85)'; c.strokeText(N.name, g.x, g.y - 38); c.fillStyle = '#fff3d9'; c.fillText(N.name, g.x, g.y - 38); }
      for (const { a } of this.pos) if (a.path.length && (a.own === me || a.id === ui.arm)) { c.strokeStyle = a.id === ui.arm ? '#ffe08c' : 'rgba(255,240,200,.55)'; c.lineWidth = 3.5 * inv; c.setLineDash([9, 7]); c.lineDashOffset = -now * 24; c.beginPath(); const p0 = this.pos.find(p => p.a === a); c.moveTo(p0.x, p0.y - 8); let px = p0.x; for (const x of a.path) { px += this.dx(M[x].x, px); c.lineTo(px, M[x].y + 12); } c.stroke(); c.setLineDash([]); }
      for (const p of this.pos) this.token(w, p, ui, inv, now);
      for (const b of s.bat) { const g = M[b.r], y = g.y - 4, k = 15 + Math.sin(now * 7) * 2; c.strokeStyle = '#1b120c'; c.lineCap = 'round'; for (const [wd, col] of [[7, '#1b120c'], [3.6, '#ffd9a0']]) { c.lineWidth = wd; c.strokeStyle = col; c.beginPath(); c.moveTo(g.x - k, y - k); c.lineTo(g.x + k, y + k); c.moveTo(g.x + k, y - k); c.lineTo(g.x - k, y + k); c.stroke(); } if (!b.hold) { const o = w.odds(b), A = w.sides(b)[0][0], D = w.sides(b)[1][0]; if (A && D) { c.fillStyle = '#10181d'; c.fillRect(g.x - 27, g.y - 31, 54, 7); c.fillStyle = A.own < 0 ? '#8a7a5c' : s.nat[A.own].color; c.fillRect(g.x - 26, g.y - 30, 52 * o, 5); c.fillStyle = D.own < 0 ? '#8a7a5c' : s.nat[D.own].color; c.fillRect(g.x - 26 + 52 * o, g.y - 30, 52 * (1 - o), 5); } } }
      for (const f of this.fx) { const k = 1 - (f.t + dt) / f.l; if (k <= 0) continue; const g = M[f.r]; c.globalAlpha = k; c.strokeStyle = f.c; c.lineWidth = 5 * k + 1; c.beginPath(); c.ellipse(g.x, g.y + 6, 20 + 60 * (1 - k), 13 + 38 * (1 - k), 0, 0, TAU); c.stroke(); c.globalAlpha = 1; }
      }
      for (const f of this.fx) f.t += dt; this.fx = this.fx.filter(f => f.t < f.l);
    }
    ring(x, y, r, k, col) { const c = this.c; c.lineCap = 'butt'; c.lineWidth = 6; c.strokeStyle = 'rgba(14,20,24,.75)'; c.beginPath(); c.arc(x, y - 4, r, 0, TAU); c.stroke(); c.lineWidth = 3.6; c.strokeStyle = col; c.beginPath(); c.arc(x, y - 4, r, -TAU / 4, -TAU / 4 + TAU * Math.min(1, k)); c.stroke(); }
    token(w, p, ui, inv, now) {
      const c = this.c, a = p.a, own = a.own, col = own < 0 ? '#8a7a5c' : w.s.nat[own].color, era = own < 0 ? 0 : w.s.nat[own].era, k = inv * .95, n = Math.max(1, Math.round(G.World.sum(a.u))), role = E.ROLES.reduce((b, r) => a.u[r] > a.u[b] ? r : b, 'inf'), bob = a.path.length && !a.bat ? Math.abs(Math.sin(now * 6 + a.id)) * 2 : 0; c.save(); c.translate(p.x, p.y); c.scale(k, k);
      c.fillStyle = 'rgba(12,14,10,.35)'; c.beginPath(); c.ellipse(0, 3, 19, 6, 0, 0, TAU); c.fill(); c.fillStyle = col; c.strokeStyle = a.id === ui.arm ? '#ffe08c' : '#10181d'; c.lineWidth = a.id === ui.arm ? 3 : 1.6; c.beginPath(); c.ellipse(0, 0, 18, 7, 0, 0, TAU); c.fill(); c.stroke(); const im = G.eart.unit(role, era, col); const left = a.path.length && w.map.regs[a.path[0]].x < w.map.regs[a.r].x; c.save(); if (left) c.scale(-1, 1); c.drawImage(im, -22, -38 - bob, 44, 44); c.restore();
      c.fillStyle = '#10181d'; c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.roundRect(-13, 5, 26, 14, 4); c.fill(); c.stroke(); c.fillStyle = '#fff3d9'; c.font = '700 11px Georgia,serif'; c.textAlign = 'center'; c.fillText(n, 0, 15.6); if (a.mor < .95) { c.fillStyle = '#10181d'; c.fillRect(-13, 21, 26, 4); c.fillStyle = a.mor > .5 ? '#9fd07a' : '#ee804f'; c.fillRect(-12, 22, 24 * a.mor, 2); } c.restore();
    }
    armyAt(x, y, own) { let b = null, bd = 1e9; const R = Math.max(24, 24 / this.cam.z); for (const p of this.pos || []) { const d = Math.hypot(this.dx(p.x, x), (p.y - 12 - y) * .9) - (p.a.own === own ? 5 : 0); if (d < R && d < bd) { bd = d; b = p.a; } } return b; }
    drawMini(w, cv) { const c = cv.getContext('2d'); c.drawImage(this.mini, 0, 0, cv.width, cv.height); c.drawImage(this.pol, 0, 0, cv.width, cv.height); const k = cv.width / MW, z = this.cam.z; for (const b of w.s.bat) { const g = w.map.regs[b.r]; c.fillStyle = '#ff5a36'; c.beginPath(); c.arc(g.x * k, g.y * k, 4, 0, TAU); c.fill(); } c.strokeStyle = '#fff'; c.lineWidth = 1.5; const rx = (this.cam.x - this.w / 2 / z) * k, ry = (this.cam.y - this.h / 2 / z + this.pad.top / z) * k, rw = (this.w - (this.pad.right || 0)) / z * k, rh = (this.h - this.pad.top - this.pad.bottom) / z * k; for (const o of this.wrap ? [-cv.width, 0, cv.width] : [0]) if (rx + o < cv.width && rx + o + rw > 0) c.strokeRect(rx + o, ry, rw, rh); }
  }
  G.WorldView = WorldView;

  /* 戦闘画面。下絵・粒子・体力バーは防衛モードの View をそのまま使う */
  class BattleView extends G.View {
    minZ() { return Math.max(.42, (this.h - this.pad.top - this.pad.bottom) / (48 * 32)); }
    draw(b, ui, a, dt) {
      const c = this.c, cam = this.cam, z = cam.z, r = this.r, w = b.world, s = b.s, sel = new Set(ui.sel); this.shake = Math.max(0, this.shake - dt); const sh = this.shake * 8; c.setTransform(r, 0, 0, r, 0, 0); c.fillStyle = '#141a17'; c.fillRect(0, 0, this.w, this.h); c.setTransform(r * z, 0, 0, r * z, r * (this.w / 2 - cam.x * z + (Math.random() - .5) * sh), r * (this.h / 2 - cam.y * z + (Math.random() - .5) * sh)); c.drawImage(this.ground, 0, 0);
      const lx = e => e.px + (e.x - e.px) * a, ly = e => e.py + (e.y - e.py) * a, col = o => o < 0 ? '#8a7a5c' : w.s.nat[o].color, owner = w.s.reg[b.b.r].own; for (const u of s.units) if (sel.has(u.id) && u.order) { c.strokeStyle = u.order.attack ? 'rgba(255,214,110,.45)' : 'rgba(150,220,255,.6)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(lx(u), ly(u)); c.lineTo(u.order.x, u.order.y); c.stroke(); c.beginPath(); c.arc(u.order.x, u.order.y, 3, 0, TAU); c.stroke(); }
      const l = s.blds.map(e => [e.y + 22, 0, e]).concat(s.units.map(e => [ly(e) + 10, 1, e]), s.foes.map(e => [ly(e) + 10, 2, e])).sort((p, q) => p[0] - q[0]);
      for (const [, t, e] of l) { if (!t) { const im = e.k === 'hq' ? G.eart.city(Math.max(1, w.s.nat[owner].era), col(owner)) : G.art.get('buildings/' + e.k), q = e.k === 'hq' ? 84 : 64; c.drawImage(im, e.x - q / 2, e.y + 32 - q, q, q); if (e.hp < e.max) this.bar(e.x, e.y - 38, 50, e.hp / e.max, e.side ? '#e2683f' : null); continue; }
        const x = lx(e), y = ly(e), d = e.st, n = d.r * 4.6, mv = Math.hypot(e.x - e.px, e.y - e.py) > .12, bob = mv ? Math.abs(Math.sin(s.t * 11 + e.id)) * 2.4 : 0; c.globalAlpha = .85; c.fillStyle = col(e.own); c.beginPath(); c.ellipse(x, y + d.r * .95, d.r * 1.1, d.r * .45, 0, 0, TAU); c.fill(); c.globalAlpha = 1; c.lineWidth = sel.has(e.id) ? 2.4 : 1; c.strokeStyle = sel.has(e.id) ? '#ffe08c' : t === 2 ? '#8d1f10' : 'rgba(10,16,20,.6)'; c.stroke(); c.save(); c.translate(x, y - n * .2 - bob); if (e.f < 0) c.scale(-1, 1); if (mv) c.rotate(Math.sin(s.t * 11 + e.id) * .05); c.drawImage(G.eart.unit(e.k, e.era, col(e.own)), -n / 2, -n / 2, n, n); c.restore(); if (e.hp < e.max * .98) this.bar(x, y - n * .62 - 2, d.r * 2.1, e.hp / e.max, t === 2 ? '#e2683f' : null); }
      for (const p of b.shots) { const x = lx(p), y = ly(p), g = Math.atan2(p.ty - p.y, p.tx - p.x); if (p.aoe) { c.fillStyle = '#26282a'; c.strokeStyle = '#ffcf7a'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill(); c.stroke(); } else { c.strokeStyle = p.side ? '#ff9a5c' : '#fff3cf'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - Math.cos(g) * 9, y - Math.sin(g) * 9); c.stroke(); } }
      for (const f of this.fx) { f.t += dt; const k = 1 - f.t / f.l; if (k <= 0) continue; c.globalAlpha = Math.min(1, k * 1.6); if (f.ring) { c.strokeStyle = f.c; c.lineWidth = 5 * k + 1; c.beginPath(); c.arc(f.x, f.y, f.ring * (1 - k * k * .7), 0, TAU); c.stroke(); } else { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 160 * dt; c.fillStyle = f.c; c.fillRect(f.x - f.s / 2, f.y - f.s / 2, f.s, f.s); } c.globalAlpha = 1; } this.fx = this.fx.filter(f => f.t < f.l); if (ui.box) { const q = ui.box; c.strokeStyle = '#f3d06a'; c.fillStyle = 'rgba(243,208,106,.15)'; c.lineWidth = 1.5 / z; c.fillRect(q.x0, q.y0, q.x1 - q.x0, q.y1 - q.y0); c.strokeRect(q.x0, q.y0, q.x1 - q.x0, q.y1 - q.y0); }
    }
  }
  G.BattleView = BattleView;
})(globalThis.MS);
