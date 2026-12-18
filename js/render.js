/* 描画。ゲームの状態は読むだけで、書き換えない */
(function (G) {
  const D = G.D, T = D.TILE, W = D.W, H = D.H, TAU = Math.PI * 2;
  class View {
    constructor(cv, mini) { this.cv = cv; this.c = cv.getContext('2d'); this.mini = mini; this.cam = { x: 0, y: 0, z: 1 }; this.fx = []; this.ground = document.createElement('canvas'); this.ground.width = W * T * 2; this.ground.height = H * T * 2; this.miniG = document.createElement('canvas'); this.miniG.width = W; this.miniG.height = H; this.shake = 0; this.pad = { top: 0, bottom: 0 }; }
    resize() { const r = Math.min(2, devicePixelRatio || 1), w = this.cv.clientWidth, h = this.cv.clientHeight; this.r = r; this.w = w; this.h = h; this.cv.width = w * r; this.cv.height = h * r; this.clampCam(); }
    minZ() { return Math.max(this.w / (W * T), this.h / (H * T), .38); }
    clampCam() { const c = this.cam; c.z = Math.min(5, Math.max(this.minZ(), c.z)); const hw = this.w / 2 / c.z, hh = this.h / 2 / c.z, pt = this.pad.top / c.z, pb = this.pad.bottom / c.z; c.x = Math.min(W * T - hw, Math.max(hw, c.x)); c.y = Math.min(H * T - hh + pb, Math.max(hh - pt, c.y)); }
    toWorld(x, y) { return { x: (x - this.w / 2) / this.cam.z + this.cam.x, y: (y - this.h / 2) / this.cam.z + this.cam.y }; }
    /* HUDに隠れていない範囲の中央へ寄せる */
    look(x, y) { this.cam.x = x; this.cam.y = y + (this.pad.bottom - this.pad.top) / 2 / this.cam.z; this.clampCam(); }
    zoomAt(x, y, k) { const a = this.toWorld(x, y); this.cam.z *= k; this.clampCam(); const b = this.toWorld(x, y); this.cam.x += a.x - b.x; this.cam.y += a.y - b.y; this.clampCam(); }

    drawGround(sim) {
      const g = this.ground.getContext('2d'), m = this.miniG.getContext('2d');
      g.setTransform(2,0,0,2,0,0);
      g.imageSmoothingQuality = 'high';
      const r = G.rng(sim.s.seed), props = [], details = { forest: 'pine', hill: 'rock', ore: 'vein' };
      const at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? null : sim.map[y * W + x];
      // Blend textures only at the edge. Resource coverage still uses the exact grid.
      const ground = {};
      for (const t in D.TERRAIN) {
        const layered = G.art.get('detail/' + t) && G.art.get('detail/' + details[t]);
        ground[t] = G.art.get((layered ? 'detail/' : 'tiles/') + t);
      }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const t = at(x, y), X = x * T, Y = y * T;
        m.fillStyle = D.TERRAIN[t].color;
        m.fillRect(x, y, 1, 1);
        g.save();
        g.translate(X + T/2, Y + T/2);
        if (r() < .5) g.scale(-1, 1);
        if (r() < .5 && t !== 'plain') g.scale(1, -1);
        g.drawImage(ground[t], -T/2, -T/2, T, T);
        g.restore();
        if (details[t] && ground[t] === G.art.get('detail/' + t)) {
          const trees = t === 'forest';
          const count = trees ? 3 + Math.floor(r()*2) : 1 + Math.floor(r()*1.65);
          for (let i = 0; i < count; i++) {
            const size = trees ? 22+r()*23 : 11+r()*19;
            const px = X + (count === 1 ? 7+r()*18 : (i%2)*14+1+r()*16);
            const py = Y + (trees ? 8 + 14*(i>>1) : 8 + i*10) + r()*15;
            props.push({ px, py, size, t });
          }
        }
      }
      // Break up the square coastline with small irregular banks and shallow water.
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const t = at(x, y), X = x*T, Y = y*T;
        if (t === 'plain') continue;
        for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const other = at(x+dx,y+dy);
          if (!other || other === t || other === 'water') continue;
          g.save();
          g.translate(X + T*(1+dx)/2, Y + T*(1+dy)/2);
          g.rotate(Math.atan2(dy,dx));
          g.beginPath();
          g.moveTo(0,-T/2);
          for (let i = 1; i <= 7; i++) g.lineTo((r()-.5)*5,i*4-T/2);
          g.lineTo(0,T/2);
          g.lineJoin = 'round';
          const coast = t === 'water';
          g.lineWidth = 9;
          g.strokeStyle = coast ? '#93b6a480' : '#75804488';
          g.stroke();
          g.lineWidth = coast ? 3 : 4;
          g.strokeStyle = coast ? '#e0d5aeaa' : '#63532d47';
          g.stroke();
          for (let i = 0; i < 12; i++) {
            const u = r()*10-5, v = r()*T - T/2;
            g.fillStyle = coast ? (u<0 ? '#d2eee779' : '#bcab8377') : (r()<.5 ? '#82613266' : '#bfbb7966');
            g.fillRect(u,v,r()*3+.6,r()*3+.6);
          }
          g.restore();
        }
      }
      // Broad mottling keeps open areas readable without an obvious repeating tile.
      for (let i = 0; i < W*H*.7; i++) {
        const x = r()*W*T, y = r()*H*T, size = 24+r()*65;
        const shade = g.createRadialGradient(x,y,0,x,y,size);
        const col = r()<.5 ? '#ffdb71' : '#122e1e';
        shade.addColorStop(0,col+'22');
        shade.addColorStop(1,col+'00');
        g.fillStyle = shade;
        g.fillRect(x-size,y-size,2*size,2*size);
      }
      // Scatter dry grass, gravel and tiny wildflowers between resource patches.
      for (let i = 0; i < W*H*1.65; i++) {
        const x = r()*W*T, y = r()*H*T;
        if (at(Math.floor(x/T),Math.floor(y/T)) !== 'plain') continue;
        const flower = r()<.1;
        for (let j = 0; j < 5; j++) {
          const px = x+r()*11, py = y+r()*6;
          g.fillStyle = '#38421e60'; g.fillRect(px,py,2,1.4);
          g.fillStyle = flower ? (j%2 ? '#f1d592' : '#ffefd1') : (j%2 ? '#dbcb7570' : '#43532975');
          g.fillRect(px,py-r()*2,1+r(),1.5);
        }
      }
      props.sort((a,b) => a.py-b.py);
      for (const {px,py,size,t} of props) {
        g.save();
        g.translate(px,py);
        g.scale(r()<.5 ? -1 : 1,1);
        g.globalAlpha = .8 + .2*r();
        const width = size * (.8 + .35*r());
        const oak = t === 'forest' && Math.sin(px*53+py*77) > .34 && G.art.get('detail/oak');
        g.drawImage(oak || G.art.get('detail/' + details[t]),-width/2,-size*.84,width,size);
        g.restore();
      }
      // The stone apron is scenery. The keep still occupies its original four cells.
      const cx = (D.HQ.x+1)*T, cy = (D.HQ.y+1)*T;
      g.save();
      g.translate(cx,cy+9);
      g.scale(1,.76);
      const dirt = g.createRadialGradient(0,0,14,0,0,57);
      dirt.addColorStop(0,'#443a29'); dirt.addColorStop(.6,'#735d3fd9'); dirt.addColorStop(1,'#92734b00');
      g.fillStyle = dirt;
      g.fillRect(-58,-58,116,116);
      for (let y = -6; y <= 6; y++) for (let x = -5; x <= 5; x++) {
        const px = x*8+(y%2)*4, py = y*6;
        if (Math.hypot(px,py) > 34+r()*10) continue;
        g.fillStyle = ['#91846a','#9e8f75','#b7a585','#796c56'][Math.floor(r()*4)];
        g.fillRect(px-3,py-2,7,5);
        g.fillStyle = '#e1c89888'; g.fillRect(px-3,py-2,6,1);
      }
      g.restore();
    }
    event(e) {
      const p = (n, c, v, l, s) => { if (this.fx.length < 260) for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = v * (.4 + Math.random() * .6); this.fx.push({ t: 0, l: l * (.6 + Math.random() * .5), x: e.x, y: e.y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - v * .3, c, s }); } };
      if (e.type === 'melee') p(3, '#fff2c4', 70, .2, 2.5); else if (e.type === 'die') p(e.b ? 24 : 7, e.b ? '#b7a98a' : e.foe ? '#b8452f' : '#3e8a90', e.b ? 130 : 80, e.b ? .8 : .45, e.b ? 5 : 3.5);
      else if (e.type === 'boom') { this.fx.push({ ring: e.r, t: 0, l: .32, x: e.x, y: e.y, c: e.k === 'frost' ? '#a9e6f2' : '#ffb14d' }); p(6, e.k === 'frost' ? '#d8f6fb' : '#ffcf7a', 100, .35, 4); } else if (e.type === 'build') p(12, '#d9c79c', 80, .5, 4); else if (e.type === 'up') { p(16, '#f3d06a', 110, .6, 3.5); this.fx.push({ ring: 46, t: 0, l: .45, x: e.x, y: e.y, c: '#f3d06a' }); }
      if (e.type === 'die' && e.b) this.shake = .3;
    }
    text(x, y, s, c = '#fff') { this.fx.push({ txt: s, t: 0, l: 1.1, x, y, vx: 0, vy: -24, c }); }

    draw(sim, ui, a, dt) {
      const c = this.c, cam = this.cam, s = sim.s, z = cam.z; this.shake = Math.max(0, this.shake - dt); const sh = this.shake * 12, r = this.r;
      c.setTransform(r, 0, 0, r, 0, 0); c.fillStyle = '#141a17'; c.fillRect(0, 0, this.w, this.h);
      c.setTransform(r * z, 0, 0, r * z, r * (this.w / 2 - cam.x * z + (Math.random() - .5) * sh), r * (this.h / 2 - cam.y * z + (Math.random() - .5) * sh));
      c.drawImage(this.ground, 0, 0, W*T, H*T);
      const x0 = cam.x - this.w / 2 / z - 50, x1 = cam.x + this.w / 2 / z + 50, y0 = cam.y - this.h / 2 / z - 50, y1 = cam.y + this.h / 2 / z + 50, vis = e => e.x > x0 && e.x < x1 && e.y > y0 && e.y < y1;
      const lx = e => e.px + (e.x - e.px) * a, ly = e => e.py + (e.y - e.py) * a;
      // 次の敵の進路
      if (!sim.finalWave() || s.foes.length) {
        c.strokeStyle = '#f2e3bd'; c.fillStyle = '#f2e3bd'; c.lineWidth = 3; c.setLineDash([3, 13]); c.lineCap = 'round'; c.lineDashOffset = performance.now() / 45; c.globalAlpha = .95;
        // Anchor dashes at the keep so merged lanes share a single moving pattern.
        c.beginPath();
        for (const l of ui.lanes(sim)) {
          const p = ui.route(sim,l);
          for (let i = p.length-1; i >= 0; i--) {
            const x = (p[i][0]+.5)*T, y = (p[i][1]+.5)*T;
            if (i === p.length-1) c.moveTo(x,y); else c.lineTo(x,y);
          }
        }
        c.save(); c.lineWidth = 5; c.strokeStyle = '#3f2a17ad'; c.stroke(); c.restore(); c.stroke();
        c.setLineDash([]); c.globalAlpha = 1;
        for (const l of ui.lanes(sim)) { const q = D.LANES[l], k = 16 + Math.sin(performance.now() / 250) * 3; c.fillStyle = 'rgba(217,84,43,.35)'; c.strokeStyle = '#d9542b'; c.beginPath(); c.arc((q.x + .5) * T, (q.y + .5) * T, k, 0, TAU); c.fill(); c.stroke(); }
      }
      if (ui.place) this.drawPlacing(sim, ui, x0, x1, y0, y1);
      const sel = new Set(ui.sel), ents = [];
      for (const b of s.blds) if (vis(b)) ents.push([b.y + (b.k === 'wall' ? 8 : 22), 0, b]); for (const u of s.units) if (vis(u)) ents.push([ly(u) + 10, 1, u]); for (const e of s.foes) if (vis(e)) ents.push([ly(e) + 10, 2, e]); ents.sort((p, q) => p[0] - q[0]);
      for (const b of s.blds) if (sel.has(b.id) && D.BUILD[b.k].dmg) { c.beginPath(); c.arc(b.x, b.y, sim.towerStat(b).range, 0, TAU); c.fillStyle = 'rgba(240,225,170,.13)'; c.fill(); c.strokeStyle = 'rgba(250,235,180,.7)'; c.lineWidth = 1.5; c.stroke(); }
      for (const u of s.units) if (sel.has(u.id) && u.order) { c.strokeStyle = u.order.attack ? 'rgba(255,214,110,.6)' : 'rgba(150,220,255,.7)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(lx(u), ly(u)); c.lineTo(u.order.x, u.order.y); c.stroke(); c.beginPath(); c.arc(u.order.x, u.order.y, 4, 0, TAU); c.stroke(); }
      for (const [, t, e] of ents) {
        if (t === 0) {
          const n = D.BUILD[e.k].size * T, f = e.hit === s.t || s.t - e.hit < .08;
          if (sel.has(e.id)) { c.strokeStyle = '#f3d06a'; c.lineWidth = 2.5; c.strokeRect(e.x - n / 2 - 2, e.y - n / 2 - 2, n + 4, n + 4); }
          const height = e.k === 'hq' ? n*1.18 : n;
          c.globalAlpha = e.build > 0 ? .45 : 1;
          c.drawImage(G.art.get('buildings/' + e.k), e.x-n/2, e.y+n/2-height, n, height);
          c.globalAlpha = 1;
          if (f) { c.fillStyle = 'rgba(255,90,60,.28)'; c.fillRect(e.x - n / 2 + 4, e.y - n / 2 + 6, n - 8, n - 10); }
          for (let i = 1; i < e.lv; i++) { c.fillStyle = '#f3d06a'; c.strokeStyle = '#1b1f1c'; c.lineWidth = 1.2; c.beginPath(); c.arc(e.x - n / 2 + 8 + (i - 1) * 10, e.y + n / 2 - 5, 3.6, 0, TAU); c.fill(); c.stroke(); }
          if (e.build > 0) this.bar(e.x, e.y + 4, n * .7, 1 - e.build / D.BUILD[e.k].time, '#f3d06a'); else if (e.queue && e.queue.length) this.bar(e.x, e.y + n / 2 + 4, n * .7, e.prog / D.UNIT[e.queue[0]].time, '#7fd0d6');
          const m = sim.maxHp(e); if (e.hp < m - .5 && e.build <= 0) this.bar(e.x, e.y + n/2 - height - 5, n * .8, e.hp / m);
          if (sel.has(e.id) && e.rally) { c.strokeStyle = '#7fd0d6'; c.lineWidth = 2; c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.rally.x, e.rally.y); c.stroke(); c.fillStyle = '#7fd0d6'; c.beginPath(); c.moveTo(e.rally.x, e.rally.y); c.lineTo(e.rally.x, e.rally.y - 20); c.lineTo(e.rally.x + 13, e.rally.y - 15); c.lineTo(e.rally.x, e.rally.y - 10); c.fill(); }
        } else {
          const d = t === 1 ? D.UNIT[e.k] : D.ENEMY[e.k], n = d.r * 4.4, x = lx(e), y = ly(e), mv = Math.hypot(e.x - e.px, e.y - e.py) > .15, bob = mv ? Math.abs(Math.sin(s.t * 11 + e.id)) * 2.4 : 0;
          if (sel.has(e.id)) { c.strokeStyle = t === 1 ? '#f3d06a' : '#ff8a66'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + d.r * .95, d.r * 1.25, d.r * .6, 0, 0, TAU); c.stroke(); }
          c.save(); c.translate(x, y - n * .18 - bob); if (e.f < 0) c.scale(-1, 1); if (mv) c.rotate(Math.sin(s.t * 11 + e.id) * .05); c.drawImage(G.art.get((t === 1 ? 'units/' : 'enemies/') + e.k), -n / 2, -n / 2, n, n); c.restore();
          if (e.slowT > 0) { c.fillStyle = 'rgba(150,225,245,.35)'; c.beginPath(); c.arc(x, y - 3, d.r * 1.2, 0, TAU); c.fill(); }
          const m = t === 1 ? sim.unitMaxHp(e) : e.max; if (e.hp < m - .5) this.bar(x, y - n * .62 - 3, d.r * 2.2, e.hp / m, t === 2 ? '#e2683f' : null);
        }
      }
      for (const p of sim.shots) { const x = lx(p), y = ly(p), g = Math.atan2(p.ty - p.y, p.tx - p.x); if (p.aoe) { c.fillStyle = p.kind === 'frost' ? '#c6f1f9' : '#26282a'; c.strokeStyle = p.kind === 'frost' ? '#6fc1d4' : '#ffcf7a'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 4.5, 0, TAU); c.fill(); c.stroke(); } else { c.strokeStyle = p.foe ? '#fff3cf' : '#ff9a5c'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x - Math.cos(g) * 10, y - Math.sin(g) * 10); c.stroke(); } }
      for (const f of this.fx) { f.t += dt; const k = 1 - f.t / f.l; if (k <= 0) continue; c.globalAlpha = Math.min(1, k * 1.6); if (f.ring) { c.strokeStyle = f.c; c.lineWidth = 5 * k + 1; c.beginPath(); c.arc(f.x, f.y, f.ring * (1 - k * k * .7), 0, TAU); c.stroke(); } else { f.x += f.vx * dt; f.y += f.vy * dt; if (f.txt) { c.font = `700 ${14 / Math.min(1, z)}px system-ui,sans-serif`; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(20,24,20,.85)'; c.strokeText(f.txt, f.x, f.y); c.fillStyle = f.c; c.fillText(f.txt, f.x, f.y); } else { f.vy += 160 * dt; c.fillStyle = f.c; c.fillRect(f.x - f.s / 2, f.y - f.s / 2, f.s, f.s); } } c.globalAlpha = 1; }
      this.fx = this.fx.filter(f => f.t < f.l);
      if (ui.box) { const b = ui.box; c.strokeStyle = '#f3d06a'; c.fillStyle = 'rgba(243,208,106,.15)'; c.lineWidth = 1.5 / z; c.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); c.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); }
    }
    bar(x, y, w, k, col) { const c = this.c; k = Math.max(0, Math.min(1, k)); c.fillStyle = 'rgba(18,22,18,.85)'; c.fillRect(x - w / 2 - 1, y - 1, w + 2, 6); c.fillStyle = col || (k > .5 ? '#8fcf6a' : k > .25 ? '#f0b945' : '#e2533a'); c.fillRect(x - w / 2, y, w * k, 4); }
    drawPlacing(sim, ui, x0, x1, y0, y1) {
      const c = this.c, d = D.BUILD[ui.place.k], g = ui.place;
      // The construction grid reveals the true footprint underneath the foliage.
      c.fillStyle = 'rgba(20,28,20,.22)';
      for (let x = Math.max(0, Math.ceil(x0/T)); x <= Math.min(W,x1/T); x++) c.fillRect(x*T,0,1,H*T);
      for (let y = Math.max(0, Math.ceil(y0/T)); y <= Math.min(H,y1/T); y++) c.fillRect(0,y*T,W*T,1);
      if (d.prod) for (let y = Math.max(0, y0 / T | 0); y < Math.min(H, y1 / T); y++) for (let x = Math.max(0, x0 / T | 0); x < Math.min(W, x1 / T); x++) { const v = D.TERRAIN[sim.map[y * W + x]].d[d.prod]; if (v >= .5) { c.fillStyle = `rgba(255,226,120,${.16 + v * .17})`; c.fillRect(x * T + 1, y * T + 1, T - 2, T - 2); } }
      const z = T * d.size, X = g.tx * T, Y = g.ty * T, err = sim.placeError(g.k, g.tx, g.ty), ok = !err && sim.can(sim.buildCost(g.k));
      if (d.dmg) { const st = sim.towerStat({ k: g.k, lv: 1, tx: g.tx, ty: g.ty }); c.beginPath(); c.arc(X + z / 2, Y + z / 2, st.range, 0, TAU); c.fillStyle = 'rgba(240,225,170,.16)'; c.fill(); c.strokeStyle = 'rgba(250,235,180,.8)'; c.lineWidth = 1.5; c.stroke(); }
      c.fillStyle = ok ? 'rgba(130,220,120,.4)' : 'rgba(230,80,50,.45)'; c.fillRect(X, Y, z, z); c.globalAlpha = .8; c.drawImage(G.art.get('buildings/' + g.k), X, Y, z, z); c.globalAlpha = 1; c.strokeStyle = ok ? '#b6f29c' : '#ff8566'; c.lineWidth = 2.5; c.strokeRect(X, Y, z, z);
    }
    drawMini(sim) {
      const m = this.mini, c = m.getContext('2d'), k = m.width / W; c.imageSmoothingEnabled = false; c.drawImage(this.miniG, 0, 0, m.width, m.height); c.imageSmoothingEnabled = true;
      for (const b of sim.s.blds) { c.fillStyle = b.k === 'hq' ? '#fff' : '#f3d06a'; const n = D.BUILD[b.k].size * k; c.fillRect(b.tx * k, b.ty * k, n, n); }
      c.fillStyle = '#7fe3ea'; for (const u of sim.s.units) c.fillRect(u.x / T * k - 1.5, u.y / T * k - 1.5, 3, 3); c.fillStyle = '#ff4b2b'; for (const e of sim.s.foes) c.fillRect(e.x / T * k - 2, e.y / T * k - 2, 4, 4);
      const z = this.cam.z * T / k; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.strokeRect(this.cam.x / T * k - this.w / 2 / z, this.cam.y / T * k - (this.h / 2 - this.pad.top) / z, this.w / z, (this.h - this.pad.top - this.pad.bottom) / z);
    }
  }
  G.View = View;
})(globalThis.MS);
