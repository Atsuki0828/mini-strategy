/* ゲームのルール本体。画面には一切触らないので node でもテストできる。 */
(function (G) {
  const D = G.D, T = D.TILE, W = D.W, H = D.H, DT = D.DT;
  const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  class Sim {
    constructor(opt = {}) {
      const s = opt.save;
      this.events = [];
      this.s = s ? JSON.parse(JSON.stringify(s.state)) : {
        v: D.SAVE_VERSION, seed: opt.seed ?? (Math.random() * 1e9 | 0), diff: opt.diff || 'normal',
        t: 0, wave: 0, timer: D.FIRST_WAVE, res: { ...D.START }, blds: [], units: [], foes: [], spawn: [],
        tech: { done: {}, queue: [], prog: 0 }, boons: [], offer: null, id: 1, over: null, endless: false, stat: { kills: 0, built: 0, trained: 0, lost: 0 },
      };
      this.s.v = D.SAVE_VERSION;
      this.s.command ??= { kind: null, until: 0, ready: 0 };
      this.shots = s?.shots ? JSON.parse(JSON.stringify(s.shots)) : [];
      this.map = G.makeMap(this.s.seed);
      this.grid = new Int32Array(W * H);
      this.byId = new Map();
      this.fields = new Map();
      this.dirty = true;
      if (!s) { const b = this.addBuilding('hq', D.HQ.x, D.HQ.y); b.build = 0; }
      this.reindex();
    }
    save() { return { v: D.SAVE_VERSION, state: JSON.parse(JSON.stringify(this.s)), shots: JSON.parse(JSON.stringify(this.shots)) }; }
    ev(type, o) { this.events.push({ type, ...o }); if (this.events.length > 400) this.events.shift(); }

    reindex() {
      this.byId.clear(); this.grid.fill(0);
      for (const k of ['blds', 'units', 'foes']) for (const e of this.s[k]) { this.byId.set(e.id, e); if (k === 'blds') this.mark(e, e.id); e.px = e.x; e.py = e.y; }
      this.hq = this.s.blds.find(b => b.k === 'hq'); this.dirty = true;
    }
    mark(b, v) { const n = D.BUILD[b.k].size; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) this.grid[(b.ty + y) * W + b.tx + x] = v; }

    // ---- 研究効果 -----------------------------------------------------
    // 完了した研究から毎回計算するので、ロードしても二重にかからない
    mod(target, stat) { let m = 1; for (const id in this.s.tech.done) for (const e of D.TECH[id].eff || []) if (e[0] === target && e[1] === stat) m *= e[2];
      for (const id of this.s.boons) for (const e of D.BOON[id].eff || []) if (e[0] === target && e[1] === stat) m *= e[2];
      return m; }
    chooseBoon(id) {
      const s = this.s; if (!s.offer || !s.offer.includes(id)) return; s.offer = null; const B = D.BOON[id];
      this.keepHp(() => s.boons.push(id)); if (B.gain) this.gain(B.gain); this.ev('boon', { id });
    }
    /* 最大体力が変わる処理を、体力の割合を保ったまま行う */
    keepHp(fn) { const m = e => e.tx !== undefined ? this.maxHp(e) : this.unitMaxHp(e), l = [...this.s.blds, ...this.s.units].map(e => [e, e.hp / m(e)]); fn(); for (const [e, r] of l) e.hp = r * m(e); }
    has(need) { return !need || !!this.s.tech.done[need]; }

    // ---- 費用 ---------------------------------------------------------
    can(c) { return D.RES.every((r, i) => this.s.res[r] >= c[i]); }
    pay(c) { if (!this.can(c)) return false; D.RES.forEach((r, i) => this.s.res[r] -= c[i]); return true; }
    gain(c, k = 1) { D.RES.forEach((r, i) => this.s.res[r] += Math.floor(c[i] * k)); }
    /* 交易所。木だけ足りない、といった手詰まりを防ぐ */
    trade(from, to) { const r = this.s.res, n = D.TRADE; if (from === to || r[from] < n[0]) return '資源が足りません'; r[from] -= n[0]; r[to] += n[1]; return null; }
    buildCost(k) { const d = D.BUILD[k], n = this.s.blds.filter(b => b.k === k).length; return d.cost.map(c => Math.round(c * Math.pow(d.scale || 1, n) * this.mod('build', 'cost'))); }
    upCost(b) { return b.k === 'hq' || b.k === 'wall' || b.lv >= 3 ? null : D.BUILD[b.k].cost.map(c => Math.round(c * D.UPGRADE_COST[b.lv])); }

    // ---- 建物 ---------------------------------------------------------
    coverage(k, tx, ty) {
      const d = D.BUILD[k]; if (!d.prod) return 0;
      let s = 0; for (let y = 0; y < d.size; y++) for (let x = 0; x < d.size; x++) s += D.TERRAIN[this.map[(ty + y) * W + tx + x]].d[d.prod];
      return s / (d.size * d.size);
    }
    yieldAt(k, tx, ty, lv = 1) { const d = D.BUILD[k]; return d.base * this.coverage(k, tx, ty) * D.LV_PROD[lv - 1] * this.mod('prod', d.prod); }
    placeError(k, tx, ty) {
      const d = D.BUILD[k], n = d.size;
      if (!this.has(d.need)) return '研究が必要です';
      if (tx < 0 || ty < 0 || tx + n > W || ty + n > H) return '地図の外です';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const i = (ty + y) * W + tx + x;
        if (!D.TERRAIN[this.map[i]].pass) return '水の上には建てられません';
        if (this.grid[i]) return '建物と重なっています';
        if (D.LANES.some(l => Math.hypot(l.x - tx - x, l.y - ty - y) < 5)) return '敵の出現地点に近すぎます';
      }
      const x0 = tx * T, y0 = ty * T, z = n * T;
      if (this.s.foes.some(e => e.x > x0 - 8 && e.y > y0 - 8 && e.x < x0 + z + 8 && e.y < y0 + z + 8)) return '敵がいます';
      return null;
    }
    build(k, tx, ty) {
      const err = this.placeError(k, tx, ty); if (err) return err;
      if (!this.pay(this.buildCost(k))) return '資源が足りません';
      const b = this.addBuilding(k, tx, ty); this.s.stat.built++;
      // 建物の下にいた味方は外へ出す
      for (const u of this.s.units) if (this.blocked(u.x, u.y)) this.eject(u);
      this.ev('build', { x: b.x, y: b.y }); return null;
    }
    addBuilding(k, tx, ty) {
      const d = D.BUILD[k], c = d.size * T / 2;
      const b = { id: this.s.id++, k, tx, ty, x: tx * T + c, y: ty * T + c, lv: 1, hp: 1, build: d.time || 0, cd: 0, hit: -99, spent: k === 'hq' ? [0, 0, 0] : this.buildCost(k) };
      if (k === 'barracks') { b.queue = []; b.prog = 0; b.rally = null; }
      b.hp = this.maxHp(b); this.s.blds.push(b); this.byId.set(b.id, b); this.mark(b, b.id); this.dirty = true; this.fields.clear(); return b;
    }
    maxHp(b) { return D.BUILD[b.k].hp * D.LV_HP[b.lv - 1] * this.mod('build', 'hp'); }
    upgrade(id) {
      const b = this.byId.get(id), c = b && this.upCost(b); if (!c) return 'これ以上強化できません';
      if (b.build > 0) return '建設中です'; if (!this.pay(c)) return '資源が足りません';
      const r = b.hp / this.maxHp(b); b.lv++; b.hp = this.maxHp(b) * r; b.spent = b.spent.map((v, i) => v + c[i]); this.ev('up', { x: b.x, y: b.y }); return null;
    }
    sell(id) {
      const b = this.byId.get(id); if (!b || b.k === 'hq') return '壊せません';
      if (b.queue) while (b.queue.length) this.untrain(id);
      this.gain(b.spent, D.REFUND * clamp(b.hp / this.maxHp(b), 0, 1)); this.removeBuilding(b); this.ev('sell', { x: b.x, y: b.y }); return null;
    }
    removeBuilding(b) { this.mark(b, 0); this.byId.delete(b.id); this.s.blds.splice(this.s.blds.indexOf(b), 1); this.dirty = true; this.fields.clear(); }
    towerStat(b) {
      const d = D.BUILD[b.k]; let hill = 0; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) if (this.map[(b.ty + y) * W + b.tx + x] === 'hill') hill++;
      return { range: d.range * D.LV_RANGE[b.lv - 1] * this.mod('tower', 'range') * (hill >= 2 ? D.HILL_RANGE : 1), dmg: d.dmg * D.LV_DMG[b.lv - 1] * this.mod('tower', 'dmg') * (this.active('assault') ? D.COMMAND.assault.power : 1), rate: d.rate / this.mod('tower', 'speed'), hill: hill >= 2 };
    }
    income() {
      const o = { gold: D.HQ_INCOME, wood: D.HQ_INCOME, stone: D.HQ_INCOME };
      for (const b of this.s.blds) { const p = D.BUILD[b.k].prod; if (p && b.build <= 0) o[p] += this.yieldAt(b.k, b.tx, b.ty, b.lv); }
      return o;
    }

    // ---- 兵 -----------------------------------------------------------
    popCap() { let c = D.POP_BASE; for (const b of this.s.blds) if (b.k === 'house' && b.build <= 0) c += D.BUILD.house.pop[b.lv - 1]; return Math.min(D.POP_MAX, c); }
    popUsed() { let n = 0; for (const u of this.s.units) n += D.UNIT[u.k].pop; for (const b of this.s.blds) if (b.queue) for (const k of b.queue) n += D.UNIT[k].pop; return n; }
    train(id, k) {
      const b = this.byId.get(id), d = D.UNIT[k]; if (!b || !b.queue) return '兵舎を選んでください';
      if (b.build > 0) return '建設中です'; if (!this.has(d.need)) return '研究が必要です';
      if (b.queue.length >= 5) return '訓練待ちがいっぱいです';
      if (this.popUsed() + d.pop > this.popCap()) return '人口が足りません。家を建てましょう';
      if (!this.pay(d.cost)) return '資源が足りません'; b.queue.push(k); return null;
    }
    untrain(id) { const b = this.byId.get(id); if (!b || !b.queue || !b.queue.length) return; const k = b.queue.pop(); if (!b.queue.length) b.prog = 0; this.gain(D.UNIT[k].cost); }
    unitMaxHp(u) { return D.UNIT[u.k].hp * this.mod('unit', 'hp'); }
    spawnUnit(k, b) {
      const p = this.freeSpot(b.x, b.y + T * 1.5);
      const u = { id: this.s.id++, k, x: p.x, y: p.y, hp: 1, cd: 0, f: 1, post: p, order: null, focus: 0, hold: false, hit: -99, stuck: 0 };
      u.hp = this.unitMaxHp(u); u.px = u.x; u.py = u.y; this.s.units.push(u); this.byId.set(u.id, u); this.s.stat.trained++;
      const r = b.rally || { x: b.x + T * 2.2, y: b.y }, n = this.s.units.length; this.command([u.id], r.x + (n % 4) * 18 - 27, r.y + (n % 3) * 18 - 18);
      this.ev('train', { x: u.x, y: u.y }); return u;
    }
    /* 移動命令。attack=true なら途中の敵と戦いながら進む */
    command(ids, x, y, attack = true) {
      const us = ids.map(i => this.byId.get(i)).filter(Boolean); if (!us.length) return;
      us.sort((a, b) => D.UNIT[a.k].range - D.UNIT[b.k].range);
      us.forEach((u, i) => {
        const a = i * 2.4, r = i ? 13 * Math.sqrt(i) + 8 : 0;
        const p = this.freeSpot(clamp(x + Math.cos(a) * r, 8, W * T - 8), clamp(y + Math.sin(a) * r, 8, H * T - 8));
        u.order = { x: p.x, y: p.y, attack }; u.post = p; u.focus = 0; u.hold = false; u.stuck = 0;
      });
    }
    focus(ids, foe) { for (const i of ids) { const u = this.byId.get(i); if (u) { u.focus = foe; u.order = null; u.hold = false; } } }
    stop(ids) { for (const i of ids) { const u = this.byId.get(i); if (u) { u.order = null; u.focus = 0; u.post = { x: u.x, y: u.y }; } } }
    hold(ids, on) { this.stop(ids); for (const i of ids) { const u = this.byId.get(i); if (u) u.hold = on; } }
    dismiss(ids) { for (const i of ids) { const u = this.byId.get(i); if (u) { this.gain(D.UNIT[u.k].cost, .5); this.s.units.splice(this.s.units.indexOf(u), 1); this.byId.delete(i); } } }

    // ---- 研究 ---------------------------------------------------------
    techState(id) {
      const t = this.s.tech; if (t.done[id]) return 'done'; if (t.queue[0] === id) return 'now'; if (t.queue.includes(id)) return 'queued';
      return (D.TECH[id].pre || []).every(p => t.done[p] || t.queue.includes(p)) ? 'open' : 'lock';
    }
    research(id) { const st = this.techState(id); if (st === 'lock') return '前の研究が必要です'; if (st !== 'open') return '研究済みか予約済みです'; if (!this.pay(D.TECH[id].cost)) return '資源が足りません'; this.s.tech.queue.push(id); return null; }
    unresearch(id) { // 取り消すと、それを前提にした予約も取り消して全額返す
      const q = this.s.tech.queue; if (!q.includes(id)) return; if (q[0] === id) this.s.tech.prog = 0;
      q.splice(q.indexOf(id), 1); this.gain(D.TECH[id].cost);
      for (const o of [...q]) if ((D.TECH[o].pre || []).includes(id)) this.unresearch(o);
    }

    // ---- 経路 ---------------------------------------------------------
    pass(x, y) { return x >= 0 && y >= 0 && x < W && y < H && D.TERRAIN[this.map[y * W + x]].pass; }
    blocked(px, py) { const x = px / T | 0, y = py / T | 0; return px < 0 || py < 0 || !this.pass(x, y) || this.grid[y * W + x] !== 0; }
    freeSpot(px, py) {
      if (!this.blocked(px, py)) return { x: px, y: py };
      const cx = clamp(px / T | 0, 0, W - 1), cy = clamp(py / T | 0, 0, H - 1); let best = null, bd = 1e9;
      for (let r = 1; r < 12 && !best; r++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
        if (Math.max(Math.abs(x), Math.abs(y)) !== r || !this.pass(cx + x, cy + y) || this.grid[(cy + y) * W + cx + x]) continue;
        const X = (cx + x + .5) * T, Y = (cy + y + .5) * T, d = Math.hypot(X - px, Y - py); if (d < bd) { bd = d; best = { x: X, y: Y }; }
      }
      return best || { x: px, y: py };
    }
    eject(u) { const p = this.freeSpot(u.x, u.y); u.x = p.x; u.y = p.y; if (!u.order) u.post = p; }
    /* 目標から広げるダイクストラ。foe=true のとき建物は「壊して通れる高い道」になる */
    field(goals, foe) {
      const d = new Float64Array(W * H).fill(1e9), heap = []; // [距離, 番号] の二分ヒープ
      const push = (c, i) => { let k = heap.length; heap.push([c, i]); while (k) { const p = k - 1 >> 1; if (heap[p][0] <= c) break; heap[k] = heap[p]; k = p; } heap[k] = [c, i]; };
      const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= l[0]) break; heap[k] = heap[c]; k = c; } heap[k] = l; } return r; };
      for (const g of goals) { d[g] = 0; push(0, g); }
      const hq = this.hq ? this.hq.id : -1;
      while (heap.length) {
        const [c, i] = pop(); if (c > d[i]) continue; const x = i % W, y = i / W | 0;
        for (let k = 0; k < 8; k++) {
          const X = x + DIR[k][0], Y = y + DIR[k][1]; if (!this.pass(X, Y)) continue; const j = Y * W + X, b = this.grid[j];
          if (b && !foe) continue;
          if (k > 3) { const a = y * W + X, e = Y * W + x; if (!this.pass(X, y) || !this.pass(x, Y) || this.grid[a] || this.grid[e] || b || this.grid[i]) continue; }
          let w = D.TERRAIN[this.map[j]].cost; if (b && b !== hq) w += this.byId.get(b)?.k === 'wall' ? 14 : 18;
          const n = c + w * (k > 3 ? 1.414 : 1); if (n < d[j]) { d[j] = n; push(n, j); }
        }
      }
      return d;
    }
    foeField() { if (this.dirty) { const g = [], b = this.hq; if (b) for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) g.push((b.ty + y) * W + b.tx + x); this._ff = this.field(g, true); this.dirty = false; } return this._ff; }
    unitField(tx, ty) { const k = ty * W + tx; let f = this.fields.get(k); if (!f) { if (this.fields.size > 60) this.fields.clear(); f = this.field([k], false); this.fields.set(k, f); } return f; }
    next(f, x, y) {
      let b = null, bd = f[y * W + x];
      for (let k = 0; k < 8; k++) {
        const X = x + DIR[k][0], Y = y + DIR[k][1]; if (!this.pass(X, Y)) continue;
        if (k > 3 && (!this.pass(X, y) || !this.pass(x, Y) || this.grid[y * W + X] || this.grid[Y * W + x] || this.grid[Y * W + X])) continue;
        const v = f[Y * W + X]; if (v < bd) { bd = v; b = [X, Y]; }
      }
      return b;
    }
    /* 敵の予想進路（描画用） */
    route(lane) { const f = this.foeField(), l = D.LANES[lane], o = [[l.x, l.y]]; let x = l.x, y = l.y; for (let i = 0; i < 300; i++) { const n = this.next(f, x, y); if (!n) break; [x, y] = n; o.push(n); if (f[y * W + x] === 0) break; } return o; }
    clear(x0, y0, x1, y1) { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 10); for (let i = 1; i <= n; i++) if (this.blocked(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false; return true; }

    move(e, dx, dy, sp) {
      const l = Math.hypot(dx, dy); if (l < .01) return; const c = D.TERRAIN[this.map[clamp(e.y / T | 0, 0, H - 1) * W + clamp(e.x / T | 0, 0, W - 1)]].cost;
      const v = Math.min(l, sp * DT / c), mx = dx / l * v, my = dy / l * v; if (Math.abs(dx) > 2) e.f = dx > 0 ? 1 : -1; this.slide(e, mx, my);
    }
    slide(e, mx, my) { const inB = this.blocked(e.x, e.y); if (inB || !this.blocked(e.x + mx, e.y)) e.x += mx; if (inB || !this.blocked(e.x, e.y + my)) e.y += my; e.x = clamp(e.x, 2, W * T - 2); e.y = clamp(e.y, 2, H * T - 2); }
    walk(u, x, y, sp) {
      if (this.clear(u.x, u.y, x, y)) return this.move(u, x - u.x, y - u.y, sp);
      const f = this.unitField(clamp(x / T | 0, 0, W - 1), clamp(y / T | 0, 0, H - 1)), n = this.next(f, u.x / T | 0, u.y / T | 0);
      if (n) this.move(u, (n[0] + .5) * T - u.x, (n[1] + .5) * T - u.y, sp);
    }

    // ---- 戦闘 ---------------------------------------------------------
    edge(e, b) { const h = D.BUILD[b.k].size * T / 2; return Math.hypot(Math.max(0, Math.abs(e.x - b.x) - h), Math.max(0, Math.abs(e.y - b.y) - h)); }
    near(list, x, y, r, ok) { let b = null, bd = r; for (const e of list) { const d = Math.hypot(e.x - x, e.y - y); if (d <= bd && (!ok || ok(e))) { bd = d; b = e; } } return b; }
    fire(src, tgt, o) { this.shots.push({ x: src.x, y: src.y - (src.tx !== undefined ? 18 : 4), px: src.x, py: src.y, id: tgt.id, tx: tgt.x, ty: tgt.y, ...o }); this.ev('shot', { x: src.x, y: src.y, k: o.kind }); }
    hurt(e, dmg, foe) {
      if (e.hp <= 0) return; e.hp -= dmg; e.hit = this.s.t;
      if (e.hp > 0) return;
      this.ev('die', { x: e.x, y: e.y, foe, k: e.k, b: e.tx !== undefined });
      if (foe) { this.s.stat.kills++; this.s.res.gold += D.ENEMY[e.k].gold * this.mod('kill', 'gold'); }
      else if (e.tx !== undefined) { if (e.k === 'hq') this.s.over = 'lose'; else { this.removeBuilding(e); this.s.stat.lost++; } }
    }
    active(kind) { const c = this.s.command; return c.kind === kind && c.until > this.s.t; }
    commandError(kind) {
      const s = this.s, d = D.COMMAND[kind];
      if (!Object.hasOwn(D.COMMAND, kind) || s.over || s.offer) return '今は発令できません';
      if (s.command.ready > s.t) return '軍令を準備中です';
      if (kind === 'repair') {
        if (!s.blds.some(b => b.build <= 0 && b.hp < this.maxHp(b))) return '修復する建物がありません';
      } else if (!s.foes.some(e => e.hp > 0)) return '敵の出現後に使えます';
      if (!this.can(d.cost)) return '資源が足りません';
      return null;
    }
    issueCommand(kind) {
      const err = this.commandError(kind); if (err) return err;
      const s = this.s, d = D.COMMAND[kind];
      this.pay(d.cost);
      s.command = { kind, until: s.t + (d.duration || 0), ready: s.t + D.COMMAND_CD };
      if (d.heal) for (const b of s.blds) {
        if (b.build > 0 || b.hp <= 0) continue;
        const max = this.maxHp(b);
        b.hp = Math.min(max, b.hp + max * d.heal);
      }
      return null;
    }
    setPriority(id, key) {
      const b = this.byId.get(id);
      if (!b || b.tx === undefined || !D.BUILD[b.k].dmg || !Object.hasOwn(D.PRIORITY, key)) return false;
      b.priority = key;
      return true;
    }
    slowed(e) { return e.slowT > 0 || this.active('snare'); }
    impact(s) {
      const hit = (e, k = 1) => { let d = s.dmg * k; if (s.foe) { if ((s.kind === 'cannon' || s.kind === 'u_cannon') && this.slowed(e)) d *= D.SHATTER; if (s.pierce && D.ENEMY[e.k].heavy) d *= s.pierce; if (s.slow) { e.slow = s.slow; e.slowT = s.slowT; } } this.hurt(e, d, s.foe); };
      if (s.aoe) { this.ev('boom', { x: s.tx, y: s.ty, r: s.aoe, k: s.kind }); for (const e of [...this.s.foes]) { const d = Math.hypot(e.x - s.tx, e.y - s.ty); if (d <= s.aoe + D.ENEMY[e.k].r) hit(e, d < s.aoe * .5 ? 1 : .65); } }
      else { const e = this.byId.get(s.id); if (e && e.hp > 0) hit(e); }
    }

    // ---- Wave ---------------------------------------------------------
    waveDef(n) {
      const r = G.rng(this.s.seed ^ n * 7919), df = D.DIFF[this.s.diff], out = {}; let p = D.wavePoints(n) * df.pt * (1 + (df.late || 0) * Math.min(1, Math.max(0, n - 8) / 12));
      const ks = Object.keys(D.ENEMY).filter(k => D.ENEMY[k].pt > 0 && D.ENEMY[k].from <= n); const w = ks.map(k => k === 'grunt' ? 1.6 : .5 + r() * 1.2);
      // 2,3波に一度は特定の敵が多い「偏った波」にして、対策を考えさせる
      if (n > 3 && n % 3 === 0) w[1 + (r() * (ks.length - 1) | 0)] += 2.5;
      const raid = D.RAIDS[n];
      if (raid) {
        const i = ks.indexOf(raid.unit);
        w[i] = 0;
        out[raid.unit] = Math.max(1, Math.round(p * raid.share / D.ENEMY[raid.unit].pt));
        p -= out[raid.unit] * D.ENEMY[raid.unit].pt;
      }
      const sum = w.reduce((a, b) => a + b); ks.forEach((k, i) => { const c = Math.round(p * w[i] / sum / D.ENEMY[k].pt); if (c) out[k] = c; });
      if (n === 1) { for (const k in out) delete out[k]; out.grunt = df.pt < 1 ? 3 : 5; }
      if (n % 10 === 0) out.boss = n / 10;
      const lanes = n < 5 ? [0] : n < 8 ? [n % 2 ? 1 : 2] : n < 13 ? [0, 1 + n % 2] : [0, 1, 2];
      return { n, foes: out, lanes, raid, flank: raid ? lanes[r() * lanes.length | 0] : null };
    }
    startWave() {
      const w = this.waveDef(++this.s.wave), list = []; for (const k in w.foes) for (let i = 0; i < w.foes[k]; i++) list.push(k);
      const r = G.rng(this.s.seed ^ this.s.wave * 31); for (let i = list.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0;[list[i], list[j]] = [list[j], list[i]]; }
      const gap = Math.min(.9, 14 / list.length); list.forEach((k, i) => this.s.spawn.push({ k, lane: k === w.raid?.unit ? w.flank : w.lanes[i % w.lanes.length], at: this.s.t + i * gap, n: this.s.wave }));
      const n = this.s.wave; if (n % D.BOON_EVERY === 0 && (n < D.WIN_WAVE || this.s.endless)) {
        const p = Object.keys(D.BOON).filter(k => D.BOON[k].gain || !this.s.boons.includes(k)), o = []; while (o.length < 3 && p.length) o.push(p.splice(r() * p.length | 0, 1)[0]); this.s.offer = o;
      }
      this.s.timer = D.WAVE_GAP; this.ev('wave', { n: this.s.wave });
    }
    finalWave() { return !this.s.endless && this.s.wave >= D.WIN_WAVE; }
    earlyGold() { return Math.round(Math.min(this.s.timer, D.WAVE_GAP) * D.EARLY_GOLD); }
    callEarly() { if (this.s.over || this.s.offer || this.finalWave()) return 0; const g = this.earlyGold(); this.s.res.gold += g; this.startWave(); return g; }
    spawnFoe(k, lane, n) {
      const d = D.ENEMY[k], l = D.LANES[lane], hp = d.hp * D.waveHp(n) * D.DIFF[this.s.diff].hp;
      const j = (this.s.id % 5 - 2) * 9, p = this.freeSpot(clamp((l.x + .5) * T + (l.x === 63 ? 0 : j), 4, W * T - 4), clamp((l.y + .5) * T + (l.x === 63 ? j : 0), 4, H * T - 4));
      const e = { id: this.s.id++, k, x: p.x, y: p.y, px: p.x, py: p.y, hp, max: hp, cd: 0, f: -1, hit: -99, slow: 1, slowT: 0 }; this.s.foes.push(e); this.byId.set(e.id, e); return e;
    }

    // ---- 1ステップ ----------------------------------------------------
    tick() {
      const s = this.s; if (s.over) return; s.t += DT;
      for (const l of [s.units, s.foes, this.shots]) for (const e of l) { e.px = e.x; e.py = e.y; }
      if (!this.finalWave()) { s.timer -= DT; if (s.timer <= 0) this.startWave(); }
      if (s.spawn.length) s.spawn = s.spawn.filter(q => q.at > s.t || (this.spawnFoe(q.k, q.lane, q.n), false));
      const q = s.tech; if (q.queue.length) { q.prog += DT; const id = q.queue[0]; if (q.prog >= D.TECH[id].time) { this.keepHp(() => { q.done[id] = 1; }); q.queue.shift(); q.prog = 0; this.ev('tech', { id }); } }
      for (const b of [...s.blds]) this.tickBuilding(b);
      for (const r of D.RES) s.res[r] += D.HQ_INCOME * DT;
      const ud = this.mod('unit', 'dmg') * (this.active('assault') ? D.COMMAND.assault.power : 1); for (const u of s.units) this.tickUnit(u, ud);
      const ff = this.foeField(); for (const e of s.foes) { if (e.hp > 0) this.tickFoe(e, this.dirty ? this.foeField() : ff); if (s.over) return this.ev('over', {}); }
      this.separate();
      for (const p of this.shots) { const t = this.byId.get(p.id); if (t && t.hp > 0) { p.tx = t.x; p.ty = t.y; } const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), v = p.v * DT; if (d <= v + 4) { p.dead = true; this.impact(p); } else { p.x += dx / d * v; p.y += dy / d * v; } }
      this.shots = this.shots.filter(p => !p.dead);
      const alive = e => e.hp > 0 || (this.byId.delete(e.id), false);
      s.units = s.units.filter(alive); s.foes = s.foes.filter(alive);
      if (s.over) return this.ev('over', {});
      if (this.finalWave() && !s.foes.length && !s.spawn.length) { s.over = 'win'; this.ev('over', {}); }
    }
    tickBuilding(b) {
      const d = D.BUILD[b.k]; if (b.build > 0) { b.build -= DT; if (b.build <= 0) this.ev('done', { x: b.x, y: b.y }); return; }
      const m = this.maxHp(b); if (b.hp < m && this.s.t - b.hit > 8) b.hp = Math.min(m, b.hp + m * (b.k === 'hq' ? .003 : .015) * this.mod('build', 'regen') * DT);
      if (d.prod) this.s.res[d.prod] += this.yieldAt(b.k, b.tx, b.ty, b.lv) * DT;
      if (b.queue && b.queue.length) { b.prog += DT * D.LV_TRAIN[b.lv - 1] * this.mod('train', 'speed'); if (b.prog >= D.UNIT[b.queue[0]].time) { b.prog = 0; this.spawnUnit(b.queue.shift(), b); } }
      if (d.dmg) {
        b.cd -= DT; if (b.cd > 0) return; const st = this.towerStat(b), ff = this.foeField(); let best = null, bv = 1e9;
        // 指定した敵が射程にいなければ、従来の先頭優先に戻る。
        let preferred = false;
        for (const e of this.s.foes) {
          if (e.hp <= 0 || Math.hypot(e.x - b.x, e.y - b.y) > st.range) continue;
          const match = b.priority === 'heavy' ? !!D.ENEMY[e.k].heavy : b.priority === 'fast' && e.k === 'runner';
          const v = ff[(e.y / T | 0) * W + (e.x / T | 0)] + (d.slow && e.slowT > .6 ? 500 : 0);
          if (!best || (match !== preferred ? match : v < bv)) { preferred = match; bv = v; best = e; }
        }
        if (best) { b.cd = st.rate; this.fire(b, best, { v: d.shot, dmg: st.dmg, aoe: d.aoe, slow: d.slow, slowT: d.slowT, foe: true, kind: b.k }); }
      }
    }
    tickUnit(u, dm) {
      if (u.hp <= 0) return; const d = D.UNIT[u.k], s = this.s; u.cd -= DT;
      const mh = this.unitMaxHp(u); if (u.hp < mh && s.t - u.hit > 6) u.hp = Math.min(mh, u.hp + mh * .03 * DT);
      let t = null; if (u.focus) { t = this.byId.get(u.focus); if (!t || t.hp <= 0) { t = null; u.focus = 0; u.post = { x: u.x, y: u.y }; } }
      const run = u.order && !u.order.attack;
      if (!t && !run) { const aggro = u.hold ? d.range + 20 : Math.max(d.range + 45, 130); t = this.near(s.foes, u.x, u.y, aggro, e => e.hp > 0 && (u.order || u.hold || Math.hypot(e.x - u.post.x, e.y - u.post.y) < aggro + 90)); }
      if (t) {
        const er = D.ENEMY[t.k].r, dist = Math.hypot(t.x - u.x, t.y - u.y) - er;
        if (dist <= d.range) { if (Math.abs(t.x - u.x) > 2) u.f = t.x > u.x ? 1 : -1; if (u.cd <= 0) { u.cd = d.rate; if (d.shot) this.fire(u, t, { v: d.shot, dmg: d.dmg * dm, aoe: d.aoe, pierce: d.pierce, foe: true, kind: 'u_' + u.k }); else { this.ev('melee', { x: t.x, y: t.y }); this.hurt(t, d.dmg * dm, true); } } return; }
        if (!u.hold) return this.walk(u, t.x, t.y, d.speed);
        return;
      }
      const g = u.order || u.post, dist = Math.hypot(g.x - u.x, g.y - u.y);
      if (dist < 6) { u.order = null; return; }
      if (!u.order && (u.hold || dist < 14)) return;
      const ox = u.x, oy = u.y; this.walk(u, g.x, g.y, d.speed);
      if (Math.hypot(u.x - ox, u.y - oy) < d.speed * DT * .2) { if ((u.stuck += DT) > 1.2) { u.order = null; u.post = { x: u.x, y: u.y }; u.stuck = 0; } } else u.stuck = 0;
    }
    tickFoe(e, ff) {
      const d = D.ENEMY[e.k], s = this.s; e.cd -= DT; if (e.slowT > 0) e.slowT -= DT; const sp = d.speed * Math.min(e.slowT > 0 ? e.slow : 1, this.active('snare') ? D.COMMAND.snare.speed : 1);
      const hitB = b => { if (e.cd <= 0) { e.cd = d.rate; if (d.shot) this.fire(e, b, { v: d.shot, dmg: d.dmg, foe: false, kind: 'foe' }); else { this.ev('melee', { x: e.x + (b.x - e.x) * .5, y: e.y + (b.y - e.y) * .5 }); this.hurt(b, d.dmg, false); } } if (Math.abs(b.x - e.x) > 2) e.f = b.x > e.x ? 1 : -1; };
      if (!d.siege) { const u = this.near(s.units, e.x, e.y, Math.max(70, d.range + 14), u => u.hp > 0); if (u) { const g = Math.hypot(u.x - e.x, u.y - e.y) - D.UNIT[u.k].r; if (g <= d.range) return hitB(u); if (this.clear(e.x, e.y, u.x, u.y)) return this.move(e, u.x - e.x, u.y - e.y, sp); } }
      let b = null, bd = 1e9; for (const o of s.blds) { if (o.k === 'wall') continue; const g = this.edge(e, o); if (g < bd) { bd = g; b = o; } }
      if (b && bd <= (d.shot ? Math.min(d.range, b.k === 'hq' ? d.range : 70) : d.r + 10)) return hitB(b);
      const x = clamp(e.x / T | 0, 0, W - 1), y = clamp(e.y / T | 0, 0, H - 1), n = this.next(ff, x, y); if (!n) return;
      const wid = this.grid[n[1] * W + n[0]]; if (wid) { const w = this.byId.get(wid); if (w && this.edge(e, w) <= d.r + 10) return hitB(w); }
      this.move(e, (n[0] + .5) * T - e.x, (n[1] + .5) * T - e.y, sp);
    }
    separate() {
      const cell = new Map(), all = [...this.s.units, ...this.s.foes], R = e => (D.UNIT[e.k] && !e.max ? D.UNIT[e.k].r : D.ENEMY[e.k].r);
      for (const e of all) { const k = (e.x / 48 | 0) + (e.y / 48 | 0) * 100; (cell.get(k) || cell.set(k, []).get(k)).push(e); }
      for (const a of all) for (let oy = -1; oy < 2; oy++) for (let ox = -1; ox < 2; ox++) { const l = cell.get((a.x / 48 | 0) + ox + ((a.y / 48 | 0) + oy) * 100); if (l) for (const b of l) { if (b.id <= a.id) continue; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = (R(a) + R(b)) * .85; if (d >= m) continue; if (d < .1) { dx = (a.id % 3 - 1) || .5; dy = .7; d = 1; } const p = Math.min(1.6, (m - d) * .25); this.slide(a, -dx / d * p, -dy / d * p); this.slide(b, dx / d * p, dy / d * p); } }
    }
  }
  G.Sim = Sim;
})(globalThis.MS);
