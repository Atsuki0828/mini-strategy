/* 指揮する戦闘。防衛モードの Sim から地形・経路・移動の計算だけを借りる。
   side 0 = プレイヤー (s.units)、side 1 = 敵 (s.foes) */
(function (G) {
  const E = G.E, D = G.D, T = D.TILE, DT = D.DT, W = D.W, H = D.H;
  const BASE = {
    inf: { hp: 92, speed: 62, range: 26, dmg: 11, rate: 1, r: 9 }, rng: { hp: 52, speed: 66, range: 135, dmg: 9, rate: 1.1, shot: 320, r: 8 },
    cav: { hp: 112, speed: 112, range: 28, dmg: 15, rate: 1, r: 11 }, sie: { hp: 80, speed: 40, range: 215, dmg: 27, rate: 2.5, shot: 230, aoe: 48, r: 12, wreck: 3.5 },
  };
  const SHAPE = { inf3: { range: 92, shot: 420, dmg: 9.5 }, inf4: { range: 112, shot: 480, dmg: 9.5 }, rng4: { range: 165, rate: .38, dmg: 4.4, shot: 520 }, cav4: { hp: 190, speed: 74, range: 120, shot: 420, aoe: 26, dmg: 22, rate: 1.7, r: 13 } };
  const LIMIT = 200, MAX = 30;

  class Battle extends G.Sim {
    constructor(world, b, me) {
      const seed = world.seed ^ b.r * 991; super({ save: { state: { seed, diff: 'normal', t: 0, wave: 0, timer: 0, res: {}, blds: [], units: [], foes: [], spawn: [], tech: { done: {}, queue: [], prog: 0 }, boons: [], id: 1, over: null, stat: {} } } });
      this.formation = 'line'; this.world = world; this.b = b; this.me = me; const S = world.sides(b); this.mySide = S[0].some(a => a.own === me) ? 0 : 1; this.attacker = this.mySide === 0; this.land = world.map.regs[b.r].land; this.shape(seed);
      this.own = [S[this.mySide].some(a => a.own === me) ? me : S[this.mySide][0].own, S[1 - this.mySide][0].own]; const g = world.s.reg[b.r]; this.fort = b.fort ? world.count(b.r, 'fort') : 0; this.count = [{}, {}]; this.full = [{}, {}];
      const camp = { x: (D.HQ.x + 1) * T, y: (D.HQ.y + 1) * T }; this.camp = camp; this.spots = this.attacker ? [{ x: 30 * T, y: camp.y }, { x: camp.x + (b.fort ? 130 : 90), y: camp.y }] : [{ x: camp.x + (b.fort ? 130 : 90), y: camp.y }, { x: 30 * T, y: camp.y }];
      [0, 1].forEach(sd => this.deploy(sd, S[sd === 0 ? this.mySide : 1 - this.mySide]));
      if (b.fort) { const sd = this.attacker ? 1 : 0, own = g.own, add = (k, x, y) => { const q = D.BUILD[k], c = q.size * T / 2, e = { id: this.s.id++, k, tx: x, ty: y, x: x * T + c, y: y * T + c, lv: 1, hp: q.hp * Math.sqrt(E.ERA[world.s.nat[own].era].pow) * (k === 'hq' ? 1.8 : 1.3), build: 0, cd: 0, hit: -99, side: sd }; e.max = e.hp; this.s.blds.push(e); return e; }; this.hqb = add('hq', D.HQ.x, D.HQ.y); const era = world.s.nat[own].era, spot = [[16, 19], [16, 28], [19, 22], [19, 26], [13, 18]]; for (let i = 0; i < Math.min(5, this.fort); i++) add(era >= 3 && i % 2 ? 'cannon' : 'tower', ...spot[i]); }
      for (const e of this.s.blds) { const n = D.BUILD[e.k].size; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) this.map[(e.ty + y) * W + e.tx + x] = 'plain'; }
      this.reindex(); for (const u of [...this.s.units, ...this.s.foes]) if (this.blocked(u.x, u.y)) { const p = this.freeSpot(u.x, u.y); u.x = u.px = p.x; u.y = u.py = p.y; } for (const u of this.s.units) u.post = { x: u.x, y: u.y };
      this.hp0 = [this.hpOf(0), this.hpOf(1)]; this.think = 0;
    }
    /* 地域の地形に合わせて戦場を塗り替える。中央は必ず通れるようにする */
    shape(seed) {
      const r = G.rng(seed + 5), m = this.map; for (let y = 10; y < 38; y++) for (let x = 6; x < 46; x++) if (m[y * W + x] === 'water') m[y * W + x] = this.land === 'marsh' ? 'mud' : 'plain';
      const fill = { forest: ['forest', 16, 3.2], hill: ['hill', 13, 3], mountain: ['hill', 20, 3.4], desert: ['hill', 6, 2.6], marsh: ['mud', 15, 3.2], plain: ['forest', 4, 2] }[this.land]; if (this.land === 'desert' || this.land === 'plain' || this.land === 'mountain') for (let i = 0; i < m.length; i++) if (m[i] === 'forest' && r() < (this.land === 'plain' ? .4 : .9)) m[i] = 'plain';
      for (let i = 0; i < fill[1]; i++) { const cx = 8 + r() * 42, cy = 8 + r() * 32, R = fill[2] * (.6 + r() * .7); for (let y = cy - R | 0; y <= cy + R; y++) for (let x = cx - R | 0; x <= cx + R; x++) if (x >= 0 && y >= 0 && x < W && y < H && Math.hypot(x - cx, y - cy) < R && m[y * W + x] !== 'water') m[y * W + x] = fill[0]; }
      for (let i = 0; i < m.length; i++) if (m[i] === 'ore') m[i] = 'plain';
    }
    deploy(sd, armies) {
      const cnt = { inf: 0, rng: 0, cav: 0, sie: 0 }; for (const a of armies) for (const k of E.ROLES) cnt[k] += a.u[k]; const tot = G.World.sum(cnt), q = Math.max(1, tot / MAX), own = armies[0].own, era = own < 0 ? 0 : this.world.s.nat[own].era, dir = this.spots[sd].x > this.camp.x + 200 ? 1 : -1; const mor = armies.reduce((s, a) => s + a.mor, 0) / armies.length;
      const rows = { cav: 0, inf: 0, rng: 46, sie: 90 }; for (const k of E.ROLES) { const n = cnt[k] > .4 ? Math.max(1, Math.round(cnt[k] / q)) : 0; this.full[sd][k] = n; for (let i = 0; i < n; i++) { const st = this.stat(own, era, k), col = k === 'cav' ? (i % 2 ? 1 : -1) * (150 + (i >> 1) * 26) : ((i % 9) - Math.min(8, n - 1) / 2) * 27, x = this.spots[sd].x + dir * (rows[k] + (k === 'cav' ? 0 : (i / 9 | 0) * 24)), y = this.spots[sd].y + col;
        const e = { id: this.s.id++, side: sd, own, k, era, st, x, y, px: x, py: y, hp: st.hp * (.6 + .4 * mor), max: st.hp, cd: Math.random() * .5, f: -dir, hit: -99, post: { x, y }, order: null, focus: 0, hold: false, stuck: 0 }; (sd ? this.s.foes : this.s.units).push(e); } }
    }
    stat(own, era, k) { const b = { ...BASE[k], ...(SHAPE[k + era] || {}) }, q = Math.sqrt(own < 0 ? .8 : E.ERA[era].pow) * (own < 0 ? 1 : Math.sqrt(this.world.m(own, k))); b.hp *= q * 3.6; b.dmg *= q; return b; }
    hpOf(sd) { return (sd ? this.s.foes : this.s.units).reduce((a, u) => a + Math.max(0, u.hp), 0); }
    ratio(sd) { return this.hp0[sd] ? this.hpOf(sd) / this.hp0[sd] : 0; }
    keep(sd) { const o = {}, l = sd ? this.s.foes : this.s.units; for (const k of E.ROLES) { const n = this.full[sd][k]; o[k] = n ? Math.min(1, l.filter(u => u.k === k).reduce((a, u) => a + .35 + .65 * u.hp / u.max, 0) / n) : 0; } return o; }
    /* 世界地図へ渡す結果 */
    result(win) { const k = [this.keep(0), this.keep(1)]; return this.attacker ? { win: win === 0 ? 0 : 1, keep: k } : { win: win === 0 ? 1 : 0, keep: [k[1], k[0]] }; }

    command(ids, x, y, attack = true) {
      const us = ids.map(i => this.byId.get(i)).filter(Boolean); if (!us.length) return; const cx = us.reduce((a, u) => a + u.x, 0) / us.length, cy = us.reduce((a, u) => a + u.y, 0) / us.length, l = Math.hypot(x - cx, y - cy) || 1, dx = (x - cx) / l, dy = (y - cy) / l; const ord = { inf: 0, cav: 1, rng: 2, sie: 3 }; us.sort((a, b) => ord[a.k] - ord[b.k]);
      // 進む向きに対して横列を組む。近接が前、射手と攻城が後ろ
      const form = E.FORMATION[us[0].side ? 'line' : this.formation];
      const n = Math.max(2, Math.ceil(Math.sqrt(us.length * form.width)));
      us.forEach((u, i) => {
        const row = Math.floor(i / n), count = Math.min(n, us.length - row * n);
        const side = (i % n - (count - 1) / 2) * form.gap, back = row * form.gap;
        const p = this.freeSpot(
          Math.max(8, Math.min(W * T - 8, x - dx * back - dy * side)),
          Math.max(8, Math.min(H * T - 8, y - dy * back + dx * side)));
        u.order = { ...p, attack }; u.post = p; u.focus = 0; u.hold = false; u.stuck = 0;
      });
    }
    tick() {
      const s = this.s; if (s.over) return; s.t += DT; for (const l of [s.units, s.foes, this.shots]) for (const e of l) { e.px = e.x; e.py = e.y; }
      if (s.t >= this.think) { this.think = s.t + 1.5; this.plan(); }
      for (const u of s.units) this.step(u, s.foes); for (const u of s.foes) this.step(u, s.units); for (const b of s.blds) this.tower(b); this.separate();
      for (const p of this.shots) { const t = this.byId.get(p.id); if (t && t.hp > 0) { p.tx = t.x; p.ty = t.y; } const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), v = p.v * DT; if (d <= v + 4) { p.dead = true; this.land2(p); } else { p.x += dx / d * v; p.y += dy / d * v; } } this.shots = this.shots.filter(p => !p.dead);
      const live = e => e.hp > 0 || (this.byId.delete(e.id), false); s.units = s.units.filter(live); s.foes = s.foes.filter(live); const a = this.ratio(0), b = this.ratio(1);
      if (this.hqb && this.hqb.hp <= 0) this.end(this.attacker ? 0 : 1);
      else if (a < .2 || !s.units.length) this.end(1); else if (b < .2 || !s.foes.length) this.end(0); else if (s.t > LIMIT) this.end(this.attacker ? 1 : 0);
    }
    end(win) { this.s.over = win === 0 ? 'win' : 'lose'; this.events.push({ type: 'over' }); }
    left() { return Math.max(0, LIMIT - this.s.t); }
    enemyB(e) { let b = null, bd = 1e9; for (const o of this.s.blds) if (o.side !== e.side) { const g = this.edge(e, o); if (g < bd) { bd = g; b = o; } } return [b, bd]; }
    step(u, foes) {
      const d = u.st; u.cd -= DT; let t = u.focus ? this.byId.get(u.focus) : null; if (u.focus && (!t || t.hp <= 0)) { u.focus = 0; t = null; u.post = { x: u.x, y: u.y }; } const run = u.order && !u.order.attack; if (!t && !run) { const ag = u.hold ? d.range + 14 : Math.max(d.range + 55, 165); t = this.near(foes, u.x, u.y, ag, e => e.hp > 0); if (t && d.range < 60 && !u.hold) { const c = this.near(foes, u.x, u.y, ag, e => e.hp > 0 && E.ROLE[u.k].beats === e.k); if (c && Math.hypot(c.x - u.x, c.y - u.y) < Math.hypot(t.x - u.x, t.y - u.y) + 50) t = c; } }
      let isB = t && t.tx !== undefined; if (!t && !run) { const [b, g] = this.enemyB(u); if (b && g < d.range + (u.hold ? 0 : 60)) { t = b; isB = true; } }
      if (t) { const g = isB ? this.edge(u, t) : Math.hypot(t.x - u.x, t.y - u.y) - t.st.r; if (g <= d.range) { if (Math.abs(t.x - u.x) > 2) u.f = t.x > u.x ? 1 : -1; if (u.cd <= 0) { u.cd = d.rate; let q = d.dmg * (!isB && E.ROLE[u.k].beats === t.k ? 1.5 : 1) * (isB ? d.wreck || .55 : 1); if (d.shot) this.fire(u, t, { v: d.shot, dmg: q, aoe: d.aoe, side: u.side, kind: 'u_' + u.k, isB }); else { this.ev('melee', { x: t.x, y: t.y }); this.hit(t, q); } } return; } if (!u.hold) return this.walk(u, t.x, t.y, d.speed); return; }
      const g = u.order || u.post, l = Math.hypot(g.x - u.x, g.y - u.y); if (l < 6) { u.order = null; return; } if (!u.order && (u.hold || l < 14)) return; const ox = u.x, oy = u.y; this.walk(u, g.x, g.y, d.speed); if (Math.hypot(u.x - ox, u.y - oy) < d.speed * DT * .15) { if ((u.stuck += DT) > 1.5) { u.order = null; u.post = { x: u.x, y: u.y }; u.stuck = 0; } } else u.stuck = 0;
    }
    tower(b) { const d = D.BUILD[b.k]; if (!d.dmg) return; b.cd -= DT; if (b.cd > 0) return; const t = this.near(b.side ? this.s.units : this.s.foes, b.x, b.y, d.range, e => e.hp > 0); if (!t) return; b.cd = d.rate; this.fire(b, t, { v: d.shot, dmg: d.dmg * Math.sqrt(b.max / d.hp / 1.3) * 1.2, aoe: d.aoe, side: b.side, kind: b.k }); }
    hit(e, q) { if (e.hp <= 0) return; e.hp -= q; e.hit = this.s.t; if (e.hp > 0) return; this.ev('die', { x: e.x, y: e.y, foe: e.side === 1, k: e.k, b: e.tx !== undefined }); if (e.tx !== undefined) { this.mark(e, 0); this.byId.delete(e.id); this.s.blds.splice(this.s.blds.indexOf(e), 1); this.fields.clear(); } }
    land2(p) { if (p.aoe) { this.ev('boom', { x: p.tx, y: p.ty, r: p.aoe, k: p.kind }); for (const e of (p.side ? this.s.units : this.s.foes)) { const d = Math.hypot(e.x - p.tx, e.y - p.ty); if (d < p.aoe + e.st.r) this.hit(e, p.dmg * (d < p.aoe * .5 ? 1 : .6)); } if (p.isB) { const e = this.byId.get(p.id); if (e) this.hit(e, p.dmg); } } else { const e = this.byId.get(p.id); if (e) this.hit(e, p.dmg); } }
    separate() { const l = [...this.s.units, ...this.s.foes]; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], dx = b.x - a.x, dy = b.y - a.y, m = (a.st.r + b.st.r) * .9; if (Math.abs(dx) > m || Math.abs(dy) > m) continue; const d = Math.hypot(dx, dy) || 1; if (d >= m) continue; const p = Math.min(1.6, (m - d) * .3); this.slide(a, -dx / d * p, -dy / d * p); this.slide(b, dx / d * p, dy / d * p); } }
    /* 敵の作戦。攻め手なら前進、守り手なら引きつけて迎え撃つ。優勢なら打って出る */
    plan() {
      const me = this.s.units, f = this.s.foes; if (!me.length || !f.length) return; const c = l => ({ x: l.reduce((a, u) => a + u.x, 0) / l.length, y: l.reduce((a, u) => a + u.y, 0) / l.length }), m = c(me), e = c(f), adv = this.attacker ? (this.s.t > 25 && this.hpOf(1) > this.hpOf(0) * (this.fort ? 1.9 : 1.15)) || this.s.t > 150 && !this.fort : this.s.t > 4, near = this.near(me, e.x, e.y, 330);
      if (this.charge || adv || near) { if (adv) this.charge = 1; const fr = f.filter(u => !u.order && !this.near(me, u.x, u.y, Math.max(u.st.range + 30, 165))); if (fr.length) { const g = near && !adv ? near : m, line = fr.filter(u => u.k !== 'cav'); if (line.length) this.command(line.map(u => u.id), g.x, g.y); const cav = fr.filter(u => u.k === 'cav'), back = me.filter(u => u.k === 'rng' || u.k === 'sie'); if (cav.length) { const t = back.length ? back[back.length * Math.random() | 0] : m; this.command(cav.map(u => u.id), t.x, t.y); } } }
    }
  }
  G.Battle = Battle;
})(globalThis.MS);
