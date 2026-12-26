/* 指揮する戦闘。戦略側の部隊を3D戦場の兵に変えて戦わせる。画面には触らない。
   team 0 = プレイヤー側、team 1 = 敵側。長さの単位は m */
(function (G) {
  const E = G.E, F = globalThis.MSF, D = F.DATA, Sim = F.Sim, AI = F.AI;
  const DT = 1 / 30, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const WALL = 8; // 数百〜数千人が相手なので、砦は兵の数に合わせて頑丈にする
  const FORMS = { line: '横陣', column: '縦陣', square: '方陣', skirmish: '散兵' };
  const FIRE = { far: '遠距離から', normal: '標準', close: '引きつける' };
  const ORDERS = { advance: '前進', hold: '待機', free: '自由攻撃' };
  const ALIAS = { 王国近衛騎兵: '王国近衛騎士' };
  const bare = (s) => s.replace(/[（(].*?[）)]/g, '').trim();
  const byName = {};
  for (const k in D.units) (byName[bare(D.units[k].name)] ??= []).push(k);

  /* 戦略側の兵種・兵科 → 3Dの兵の定義 */
  function unitKey(corps, role, era) {
    const spec = E.CORPS[corps];
    const name = bare(spec ? spec.name : E.ROLE[role].names[era] || E.ROLE[role].names[1]);
    const list = byName[ALIAS[name] || name] || byName[bare(E.ROLE[role].names[Math.max(1, era)])];
    const want = spec && spec.civ ? 6 : (spec ? spec.era : era) + 1;
    return list.find((k) => D.units[k].era === want) || list[0];
  }

  /* 支給した装備を、兵の武器や防具に置き換える。
     置き換えても何も良くならない品（同じ物・格下の物）は、戦略側と同じ性能の上乗せにする */
  const measure = (k) => [k.shot?.J || 0, k.shot?.range || 0, k.melee?.J || 0, [k.body, k.head, k.limb, k.shield, k.barding].reduce((v, a) => v + (a?.J || 0), 0), k.mm, k.hpMax, k.speed];
  const beats = (a, b) => a && (!b || a.J > b.J || (a.range || a.reach) > (b.range || b.reach) || a.reload < b.reload);
  /* 武器の持ち替え。飛び道具を渡せば撃ち、元の近接武器は予備に回す。射手に近接武器を渡せば、寄られたときに使う。
     hand: 自分で選んだ品。長所が1つでもあれば持ち替える。そうでない品は、すべての面で劣らないときだけ */
  function rearm(spec, base, w, hand) {
    if (base.veh || base.mm) return false;
    if (w.kind === 'ranged' && !base.shot) { spec.w = w.name; if (!spec.side && base.melee?.name) spec.side = base.melee.name; return true; }
    if (w.kind === 'melee' && base.shot) { if (!beats(w, base.melee) || w.J < base.melee.J) return false; spec.side = w.name; return true; }
    const now = base.shot || base.melee;
    if (!hand || !now || now.name === w.name || !beats(w, now)) return false;
    spec.w = w.name; return true;
  }
  function equip(spec, key, hand, ok = true, at = 0) {
    const g = E.GEAR[key], u = D.units[spec.key], name = bare(g.name), era = g.era + 1, base = Sim.resolve(Object.assign({}, spec, { mod: {} }));
    const w = D.find(D.weapons, era, name), a = D.find(D.armors, era, name), o = D.find(D.gear, era, name);
    if (at === 7) { if (w && w.kind === 'melee' && base.shot && !base.veh && w.J >= (base.melee?.J || 0)) { spec.side = w.name; return true; } return false; } // 副武器：射手は寄られたときに使う
    const tries = [];
    if (w && (w.kind !== 'ranged' || base.shot || hand || ok) && rearm(spec, base, w, hand)) return true;
    if (w && !base.veh && w.kind === (base.shot ? 'ranged' : 'melee')) tries.push(['w', w.name]);
    if (a) {
      const slot = { body: 'body', head: 'head', limb: 'limb', shield: 'sh', mount: 'barding' }[a.slot];
      if (slot && (slot !== 'barding' || base.mount) && !base.veh) tries.push([slot, a.name]);
      if (a.slot === 'hull' && base.mm) tries.push([a.add ? 'plate' : 'hull', a.name]);
    }
    for (const [slot, value] of tries) {
      const before = measure(base), after = measure(Sim.resolve(Object.assign({}, spec, { mod: {}, [slot]: value })));
      if (after.some((v, i) => v > before[i] + 1e-6) && after[0] >= before[0] && after[2] >= before[2] && after[3] >= before[3]) { spec[slot] = value; return true; }
    }
    if (o && !u.aura) { (spec.gear ??= []).push(o.name); return true; }
    return false;
  }

  /* 兵器1つを何名で動かすか。戦車・大砲・機関銃は、兵1体が乗員や砲班をまとめて表す */
  const crewMemo = {};
  function crewOf(key) {
    return crewMemo[key] ??= (() => {
      const u = D.units[key], C = E.CREW, r = Sim.resolve({ key });
      if (/機関銃/.test(u.name)) return C.gun;
      if (r.mm) return C.tank;
      return /砲/.test(u.name) && !/鉄砲/.test(u.name) ? C.cannon : 1;
    })();
  }

  const radiusOf = {};
  const spacing = (key) => { const r = (radiusOf[key] ??= Sim.resolve({ key }).radius); return r <= 0.5 ? 1.5 : r * 2 + 1; };
  function columns(form, n) {
    if (form === 'column') return Math.min(n, n > 400 ? 14 : n > 120 ? 9 : n > 40 ? 6 : 3);
    if (form === 'line') return Math.ceil(n / (n > 250 ? 8 : n > 120 ? 6 : n > 60 ? 4 : n > 8 ? 2 : 1)); // 大きな隊ほど列を深くする
    if (form === 'skirmish') return Math.min(n, Math.ceil(Math.sqrt(n * 2.5)));
    return Math.ceil(Math.sqrt(n));
  }
  /* 分隊の各兵の持ち場（中心からのずれ）。yaw の向きが正面 */
  function slots(key, n, form, yaw) {
    const loose = form === 'skirmish', s = spacing(key) * (loose ? 2.6 : 1), cols = Math.max(1, columns(form, n)), rows = Math.ceil(n / cols);
    const fx = Math.sin(yaw), fz = Math.cos(yaw), out = [];
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols);
      let side = (i % cols - (inRow - 1) / 2) * s, back = (row - (rows - 1) / 2) * s;
      if (loose) { side += (row % 2 ? 0.25 : -0.25) * s + Math.sin(i * 12.9) * 0.15 * s; back += Math.sin(i * 7.7) * 0.2 * s; }
      out.push({ x: -fx * back + fz * side, z: -fz * back - fx * side });
    }
    return out;
  }
  const extent = (q) => { const s = spacing(q.key) * (q.form === 'skirmish' ? 2.6 : 1), c = Math.max(1, columns(q.form, q.n)); return { w: c * s, d: Math.ceil(q.n / c) * s }; };

  class Battle {
    constructor(world, b, me, opts = {}) {
      this.world = world; this.b = b; this.me = me; this.cap = opts.cap || E.FIELD_CAP;
      const S = world.sides(b); this.mySide = S[0].some((a) => a.own === me) ? 0 : 1; this.attacker = this.mySide === 0;
      this.land = world.map.regs[b.r].land;
      this.own = [S[this.mySide].some((a) => a.own === me) ? me : S[this.mySide][0].own, S[1 - this.mySide][0].own];
      this.seed = (world.seed ^ (b.r * 991) ^ (b.id * 7919)) >>> 0;
      this.fort = b.fort ? world.count(b.r, 'fort') : 0;
      this.over = false; this.win = false; this.started = false; this.rallyReady = 0; this.think = 0;
      this.fx = []; this.lost = null;
      this.squads = [];
      [this.mySide, 1 - this.mySide].forEach((sd, team) => this.muster(team, S[sd]));
      let number = 0; for (const q of this.squads) if (q.team === 0) q.number = ++number;
      this.layout(); this.build();
    }

    /* 部隊と兵種ごとに分隊を作る。人数の上限を超える大軍は、兵1体が数名分になる */
    muster(team, armies) {
      const total = armies.reduce((v, a) => v + G.World.sum(a.u) * E.MEN, 0), weight = Math.max(1, total / this.cap);
      for (const a of armies) for (const role of E.ROLES) {
        const men = Math.round(a.u[role] * E.MEN);
        if (men < 1) continue;
        const era = this.world.unitEra(a, role);
        const key = unitKey(this.world.bodyOf(a.corps), role, era), n = Math.max(1, Math.round(men / weight / crewOf(key))), saved = a.dep?.[role] || {};
        const shot = this.armsOf(a, role, key);
        this.squads.push({
          id: this.squads.length, team, army: a.id, role, key, men, n, weight: men / n, own: a.own, name: this.world.squadName(a), unit: this.world.unitName(a, role), aim: clamp(Math.round(this.world.aimXp(a)), 0, 6),
          rank: clamp(Math.round(a.xp || 0), 0, 6), morale: 100 * clamp(a.mor, 0.3, 1),
          form: FORMS[saved.form] ? saved.form : shot && role === 'rng' ? 'line' : role === 'inf' ? 'line' : 'square',
          fireAt: FIRE[saved.fireAt] ? saved.fireAt : 'normal', order: saved.order === 'hold' || saved.order === 'free' ? saved.order : this.world.battleDig(this.b) >= 1 && (team === 0) !== this.attacker && role !== 'cav' ? 'hold' : 'advance',
          place: Number.isFinite(saved.back) ? { back: saved.back, z: saved.z } : null, shot,
        });
      }
    }

    /* 自分で選んだ品か、兵科に合う品か。どちらでもない飛び道具は、近接の兵には持ち替えさせない */
    picked(a, k) { const s = this.world.sl(a, k); return a.std?.[this.world.gr(a, k) + s] === k || this.world.C(a.corps)?.g?.[s] === k; }
    suits(a, k) { const g = E.GEAR[k]; return a.own >= 0 && this.world.fits(a.corps, this.world.unitEra(a, this.world.gr(a, k)), this.world.gr(a, k), k); }
    /* 支給品も含めて、この分隊の3割以上が持つ飛び道具。なければ null */
    armsOf(a, role, key) {
      let best = Sim.resolve({ key }).shot;
      for (const k in a.kit || {}) { if (this.world.gr(a, k) !== role || this.world.sl(a, k) === 7 || a.kit[k] < a.u[role] * 0.3) continue; const u = { key }; if (equip(u, k, this.picked(a, k), this.suits(a, k)) && u.w) best = Sim.resolve(u).shot || best; }
      return best;
    }

    /* 戦場の広さと開始位置。兵の数と飛び道具の射程に合わせる */
    layout() {
      const men = this.squads.reduce((v, q) => v + q.n, 0);
      const reach = Math.max(0, ...this.squads.map((q) => q.shot?.range || 0));
      this.gap = clamp(reach * 0.55, 35, 130);
      this.X = clamp(this.gap + 110 + men * 0.04, 170, 420);
      this.Z = clamp(180 + men * 0.03, 220, 340);
      for (const team of [0, 1]) {
        const dir = team ? 1 : -1, mine = this.squads.filter((q) => q.team === team);
        /* 横に並びきらない隊は、後ろの列に回す。返り値は [いちばん広い列の幅, 奥行き] */
        const rows = (list, back) => {
          const lines = [[]]; let w = 0; for (const q of list) { const e = extent(q).w + 4; if (w + e > this.Z * 1.7 && lines.at(-1).length) { lines.push([]); w = 0; } lines.at(-1).push(q); w += e; }
          let at = back, wide = 0; for (const l of lines) { wide = Math.max(wide, row(l, at)); at += Math.max(0, ...l.map((q) => extent(q).d)) + 6; } return [wide, at - back];
        };
        const row = (list, back) => {
          let width = list.reduce((v, q) => v + extent(q).w + 4, -4), z = -width / 2;
          const k = Math.min(1, (this.Z * 1.7) / Math.max(1, width));
          for (const q of list) { const w = extent(q).w; q.x = dir * (this.gap + back + extent(q).d / 2); q.z = (z + w / 2) * k * -dir; z += w + 4; }
          return width;
        };
        const gun = (q) => q.role === 'rng' && q.shot && q.shot.type === 'bullet' && !q.shot.splash && !/bow|sling/.test(q.shot.shape); // 銃は味方越しに撃てないので、前の列に並ぶ
        const [front, deep] = rows(mine.filter((q) => q.role === 'inf' || gun(q)), 0);
        const [, deep2] = rows(mine.filter((q) => q.role === 'rng' && !gun(q)), Math.max(14, deep + 2));
        rows(mine.filter((q) => q.role === 'sie'), Math.max(34, deep + deep2 + 6));
        const horse = mine.filter((q) => q.role === 'cav');
        let out = [Math.max(front, 20) / 2 + 8, Math.max(front, 20) / 2 + 8];
        horse.forEach((q, i) => { const s = i % 2, w = extent(q).w; q.x = dir * (this.gap + 6); q.z = (s ? -1 : 1) * Math.min(this.Z - 10, out[s] + w / 2); out[s] += w + 5; });
        for (const q of mine) {
          if (q.place) { q.x = dir * (this.gap + q.place.back); q.z = q.place.z; }
          q.x = clamp(q.x, -this.X + 5, this.X - 5); q.z = clamp(q.z, -this.Z + 5, this.Z - 5); q.yaw = team ? -Math.PI / 2 : Math.PI / 2;
        }
      }
      this.zones = [...this.works(), ...this.terrain()];
    }

    /* 塹壕・鉄条網・対戦車壕。守り手が陣地を築いていれば、歩兵の列に沿って掘られている */
    works() {
      const team = this.attacker ? 1 : 0, lv = this.dug = this.world.battleDig(this.b); if (lv < 1) return [];
      const dir = team ? 1 : -1, foot = this.squads.filter(q => q.team === team && (q.role === 'inf' || q.role === 'rng')); if (!foot.length) return [];
      const z0 = Math.min(...foot.map(q => q.z - extent(q).w / 2)), z1 = Math.max(...foot.map(q => q.z + extent(q).w / 2)), xs = foot.map(q => Math.abs(q.x)), near = Math.min(...foot.map((q, i) => xs[i] - extent(q).d / 2)), z = (z0 + z1) / 2, w = z1 - z0 + 8;
      const o = foot.map(q => { const e = extent(q); return { type: 'trench', x: q.x, z: q.z, d: e.d + 3, w: e.w + 5 }; }); // 分隊ごとに1本
      if (lv >= 2) o.push({ type: 'wire', x: dir * (near - 16), z, d: 5, w: w + 16 }); if (lv >= 3) o.push({ type: 'ditch', x: dir * (near - 26), z, d: 4, w: w + 20 }); return o;
    }

    terrain() {
      const r = G.rng(this.seed + 5), [type, count, size] = { forest: ['forest', 12, 26], hill: ['hill', 8, 30], mountain: ['hill', 12, 34], desert: ['hill', 4, 24], marsh: ['mud', 10, 26], plain: ['forest', 3, 18] }[this.land];
      return Array.from({ length: count }, () => ({ type, x: (r() - 0.5) * this.X * 1.4, z: (r() - 0.5) * this.Z * 1.5, r: size * (0.6 + r() * 0.7) }));
    }

    build() {
      const list = [], squads = [];
      for (const q of this.squads) {
        const a = this.world.arm(q.army), kit = a?.kit || {}, k = q.role;
        squads.push({ team: q.team, order: q.order, yaw: q.yaw, form: q.form, fireAt: q.fireAt, id: q.id, line: q.role === 'inf' });
        const mod = {};
        if (q.own >= 0) { const m = Math.sqrt(this.world.m(q.own, k)); mod.hp = m - 1; mod.power = m - 1; }
        /* 装備ごとに、何番目の兵が持つかを決める */
        const items = [], used = {};
        for (const key in kit) {
          const g = E.GEAR[key];
          if (this.world.gr(a, key) !== k) continue;
          const share = Math.min(1, kit[key] / Math.max(a.u[k], 0.1)), slot = this.world.sl(a, key), from = used[slot] || 0;
          used[slot] = from + share;
          items.push({ key, from, to: from + share, slot, hand: this.picked(a, key), ok: this.suits(a, key) });
        }
        items.sort((x, y) => (x.slot === 7) - (y.slot === 7) || x.slot - y.slot);
        const made = new Map(); // 同じ装備の兵は、組み立てた結果を使い回す
        slots(q.key, q.n, q.form, q.yaw).forEach((p, i) => {
          const at = (i + 0.5) / q.n, has = items.filter((it) => at >= it.from && at < it.to), sig = has.map((it) => it.key).join('|'), old = made.get(sig);
          if (old) { list.push(Object.assign({}, old, { x: q.x + p.x, z: q.z + p.z })); return; }
          const u = { key: q.key, team: q.team, rank: q.rank, aim: q.aim, squad: q.id, x: q.x + p.x, z: q.z + p.z, yaw: q.yaw, weight: q.weight, morale: q.morale, mod: Object.assign({}, mod) };
          for (const it of has) {
            if (equip(u, it.key, it.hand, it.ok, it.slot)) continue;
            const g = E.GEAR[it.key], part = it.slot === 7 ? E.SIDE_WEIGHT : 1;
            for (const [from, to] of [['atk', 'power'], ['hp', 'hp'], ['speed', 'speed'], ['guard', 'guard']]) if (g[from]) u.mod[to] = (u.mod[to] || 0) + g[from] * part;
            if (g.range) u.mod.range = (u.mod.range || 0) + g.range / 4;
          }
          list.push(u); made.set(sig, u);
        });
      }
      if (this.fort) this.walls(list);
      this.dt = list.length > 3400 ? 1 / 20 : DT; // とくに大きな戦いは、計算の間隔をあける
      this.sim = Sim.create(list, { squads, X: this.X, Z: this.Z, zones: this.zones, attacker: this.attacker ? 0 : 1, rand: G.rng(this.seed + 11), limit: 600, skill: E.SKILL });
      const table = (rank) => F.KNIGHTS && F.KNIGHTS[AI.GAMES[rank]];
      this.pilots = this.sim.f.map((f) => AI.soldier(table(f.rank)));
      this.controls = new Array(this.sim.f.length);
      this.byId = this.squads.map((q) => this.sim.f.filter((f) => f.squad === q.id));
      this.sim.squads.forEach((s, i) => { if (s.order === 'free') s.engaged = true; });
      this.hp0 = [this.strength(0), this.strength(1)];
    }

    /* 砦のある地域の守備側には、本拠地と塔が建つ */
    walls(list) {
      const team = this.attacker ? 1 : 0, dir = team ? 1 : -1, nat = this.own[team] >= 0 ? this.world.s.nat[this.own[team]] : null, era = nat ? nat.era : 0;
      const gun = (byName['要塞砲'] || [])[0], wood = (byName['攻城塔'] || [])[0];
      list.push({ key: wood, team, x: dir * Math.min(this.X - 15, this.gap + 55), z: 0, yaw: -dir * Math.PI / 2, squad: -1, structure: true, hq: true, hp: Math.round(5000 * WALL * (1 + era * 0.6)), radius: 6 });
      const spots = [-30, 30, -60, 60, 0];
      for (let i = 0; i < Math.min(5, this.fort); i++) list.push({ key: era >= 3 ? gun : wood, team, x: dir * (this.gap + (spots[i] ? -4 : 30)), z: spots[i], yaw: -dir * Math.PI / 2, squad: -1, structure: true, quick: 3, hp: Math.round(1200 * WALL * (1 + era * 0.6)), radius: 2.5 });
    }

    /* 布陣: 分隊の場所と陣形を変える。開戦後は使えない */
    deploy(id, change) {
      const q = this.squads[id];
      if (this.started || !q || q.team !== 0) return false;
      if (change.x !== undefined) {
        const x = clamp(change.x, -this.X + 5, -this.gap * 0.45), z = clamp(change.z, -this.Z + 5, this.Z - 5);
        q.x = x; q.z = z; q.place = { back: Math.round(-x - this.gap), z: Math.round(z) };
      }
      for (const k of ['form', 'fireAt', 'order']) if (change[k]) q[k] = change[k];
      const a = this.world.arm(q.army);
      if (a) (a.dep ??= {})[q.role] = Object.assign({ form: q.form, fireAt: q.fireAt, order: q.order }, q.place);
      this.build();
      return true;
    }

    /* 開戦後の命令。ids は分隊番号 */
    command(kind, ids, x, z) {
      const s = this.sim, t = s.time;
      const list = ids.filter((id) => this.squads[id]?.team === 0 && this.alive(id).length);
      if (!list.length) return '兵のいる分隊を選んでください';
      if (kind === 'rally') {
        if (t < this.rallyReady) return `再集結の準備中です（あと${Math.ceil(this.rallyReady - t)}秒）`;
        for (const id of list) for (const f of this.byId[id]) if (f.hp > 0) { f.morale = Math.min(100, f.morale + 32); f.broken = false; }
        this.rallyReady = t + 36;
        return null;
      }
      const centers = list.map((id) => this.center(id)), mx = centers.reduce((v, c) => v + c.x, 0) / list.length, mz = centers.reduce((v, c) => v + c.z, 0) / list.length;
      let done = 0;
      list.forEach((id, i) => {
        const q = this.squads[id], o = s.squads[id];
        if (kind === 'move') {
          o.order = 'move'; o.focus = -1; o.engaged = true;
          o.tx = clamp(x + centers[i].x - mx, -s.X, s.X); o.tz = clamp(z + centers[i].z - mz, -s.Z, s.Z);
          const men = this.alive(id), yaw = Math.hypot(x - mx, z - mz) > 1 ? Math.atan2(x - mx, z - mz) : q.yaw;
          slots(q.key, men.length, o.form, yaw).forEach((p, j) => { men[j].ox = p.x; men[j].oz = p.z; });
          done++;
        } else if (kind === 'attack') {
          o.order = 'free'; o.engaged = true; o.focus = x; for (const f of this.byId[id]) f.retarget = 0; done++;
        } else if (kind === 'hold') {
          o.order = 'hold'; o.engaged = false; o.focus = -1; done++;
        } else if (kind === 'free') {
          o.order = 'free'; o.engaged = true; o.focus = -1; done++;
        } else if (kind === 'charge') {
          if ((o.chargeReady || 0) > t) return;
          o.order = 'free'; o.engaged = true; o.chargeT = t + 6; o.chargeReady = t + 20; done++;
        } else if (kind === 'volley') {
          if (!q.shot || (o.volleyReady || 0) > t) return;
          o.volleyT = t + 3; o.volleyReady = t + 15; for (const f of this.byId[id]) f.cd = 0; done++;
        }
      });
      return done ? null : kind === 'volley' ? '射撃できる分隊の準備を待ってください' : '突撃の準備中です';
    }

    /* 分隊の1人を自分で動かす。もう一度呼ぶと任せる */
    possess(id) {
      if (this.hero) { this.hero.player = false; this.hero = null; }
      const live = id === null ? [] : this.alive(id);
      if (!live.length || this.squads[id].team !== 0) return null;
      const c = this.center(id);
      this.hero = live.reduce((a, f) => (Math.hypot(f.x - c.x, f.z - c.z) < Math.hypot(a.x - c.x, a.z - c.z) ? f : a));
      this.hero.player = true; this.input = {};
      return this.hero;
    }
    alive(id) { return this.byId[id].filter((f) => f.hp > 0); }
    center(id) {
      const l = this.alive(id), n = l.length || 1;
      return { x: l.reduce((v, f) => v + f.x, 0) / n, z: l.reduce((v, f) => v + f.z, 0) / n };
    }
    info(id) {
      const q = this.squads[id], l = this.alive(id), n = l.length || 1;
      return { men: Math.round(l.length * q.weight), broken: l.filter((f) => f.broken).length / n, morale: l.reduce((v, f) => v + f.morale, 0) / n, order: this.sim.squads[id].order, kills: Math.round(this.byId[id].reduce((v, f) => v + f.kills, 0)) };
    }
    strength(team) { return this.sim.f.reduce((v, f) => v + (f.team === team && !f.structure && f.hp > 0 ? f.weight : 0), 0); }
    ratio(team) { return this.hp0[team] ? this.strength(team) / this.hp0[team] : 0; }
    left() { return Math.max(0, this.sim.limit - this.sim.time); }

    /* 敵の作戦。攻め手なら前進、守り手なら引きつけて迎え撃ち、撃たれ続ければ打って出る */
    plan() {
      const s = this.sim, t = s.time, foes = s.f.filter((f) => f.team === 0 && f.hp > 0);
      if (!foes.length) return;
      for (const q of this.squads) {
        if (q.team !== 1 || !this.alive(q.id).length) continue;
        const o = s.squads[q.id], c = this.center(q.id);
        let near = null, bd = Infinity;
        for (const f of foes) { const d = Math.hypot(f.x - c.x, f.z - c.z); if (d < bd) { bd = d; near = f; } }
        const defend = this.attacker && !this.b.drill;
        if (this.dug && this.attacker && o.order === 'hold' && bd > 14) continue;
        if (o.order === 'hold' && (bd < 45 || (o.hurt && !q.shot && t > 6) || (!this.attacker && t > 8) || t > 150 && !this.fort)) { o.order = 'free'; o.engaged = true; }
        if (defend && t < 2) { o.order = 'hold'; o.engaged = false; }
        if (this.b.drill && t > 3 && o.order === 'hold') o.order = 'advance';
        if (bd < 35 && (q.role === 'cav' || q.role === 'inf') && (o.chargeReady || 0) <= t) { o.chargeT = t + 6; o.chargeReady = t + 20; o.order = 'free'; o.engaged = true; }
        if (q.shot && o.engaged && (o.volleyReady || 0) <= t) { o.volleyT = t + 3; o.volleyReady = t + 15; }
        if (q.role === 'cav' && t > 10 && near && o.focus < 0) {
          const soft = this.squads.find((p) => p.team === 0 && (p.role === 'rng' || p.role === 'sie') && this.alive(p.id).length);
          if (soft) { o.focus = soft.id; o.order = 'free'; o.engaged = true; }
        }
        if (o.focus >= 0 && !this.alive(o.focus).length) o.focus = -1;
      }
    }

    tick() {
      if (this.over) return;
      this.started = true;
      const s = this.sim;
      if (s.time >= this.think) { this.think = s.time + 1.5; this.plan(); }
      for (const f of s.f) this.controls[f.i] = this.pilots[f.i].act(s, f, this.dt);
      const hero = this.hero;
      if (hero) {
        if (hero.hp <= 0) this.possess(null);
        else {
          const i = this.input, o = s.f[hero.target], c = { mx: i.mx || 0, mz: i.mz || 0, heavy: !!i.heavy, dodge: !!i.dodge, guard: !!i.guard };
          const close = o && hero.atk && Math.hypot(o.x - hero.x, o.z - hero.z) < hero.atk.light.reach + o.radius + 0.5;
          if (hero.shot && !close) c.fire = !!i.attack; else c.light = !!i.attack;
          this.controls[hero.i] = c; i.heavy = i.dodge = false;
        }
      }
      Sim.step(s, this.controls, this.dt);
      if (this.fx.length < 300) this.fx.push(...s.events);
      if (s.over) this.end(s.winner === 0);
    }
    end(win) { this.over = true; this.win = win; }
    withdraw() { this.withdrawn = true; this.end(false); }
    reason() {
      if (this.withdrawn) return '部隊を撤退させました。';
      if (this.sim.reason === 'hq') return '本拠地が陥落しました。';
      if (this.sim.reason === 'time') return '守備側が持ちこたえました。';
      return this.win ? '敵は総崩れになりました。' : '味方は総崩れになりました。';
    }

    /* 分隊ごとの残存率を戦略側の形にする。逃げた兵は生き残る */
    keep(team) {
      const byArmy = {}, ratios = { byArmy };
      for (const k of E.ROLES) {
        let all = 0, left = 0;
        for (const q of this.squads) {
          if (q.team !== team || q.role !== k) continue;
          const live = this.alive(q.id).length / q.n;
          (byArmy[q.army] ??= {})[k] = live;
          all += q.men; left += q.men * live;
        }
        ratios[k] = all ? left / all : 0;
      }
      return ratios;
    }
    /* settleBattle に渡す形（win: 0 攻め手 / 1 守り手、keep は [攻め手, 守り手]） */
    result() {
      const k = [this.keep(0), this.keep(1)], me = this.win ? 0 : 1;
      return this.attacker ? { win: me, keep: k } : { win: 1 - me, keep: k.reverse() };
    }

    /* 演習は複製した世界で実施する。本国の資金・兵・乱数は変わらない。 */
    static practice(world, actual = false, opts) {
      const w = new G.World({ save: world.save() }), s = w.s, i = s.me, j = i ? 0 : 1, r = s.nat[i].cap;
      const add = (o, k, count, name) => { const a = w.addArmy(o, r, { [k]: count }); a.name = name; return a; };
      const b = { r, fort: false, drill: true, id: 0 };
      if (actual) {
        const l = s.arm.filter((a) => a.own === i && !a.gar && !a.bat);
        if (!l.length) return null;
        b.a = l.map((a) => a.id);
        s.nat[j].sd = { ...s.nat[i].sd }; s.nat[j].era = s.nat[i].era; w.remod(j);
        b.d = l.map((a) => w.addArmy(j, r, a.u).id);
      } else {
        w.grant(i, 2); w.grant(j, 2);
        const troop = (o) => [add(o, 'inf', 8, '近衛歩兵隊'), add(o, 'inf', 6, '槍兵隊'), add(o, 'rng', 6, '弩兵隊'), add(o, 'cav', 4, '遊撃騎兵隊')];
        const l = troop(i);
        l[0].kit = { plate: 8 }; l[1].kit = { spear: 6 }; l[2].kit = { bow: 6 }; l[3].kit = { lance: 4 };
        b.a = l.map((a) => a.id); b.d = troop(j).map((a) => a.id);
      }
      return new Battle(w, b, i, opts);
    }
  }
  Object.assign(Battle, { DT, FORMS, FIRE, ORDERS, unitKey, crewOf, slots, extent });
  /* 装備画面の説明：この武器を手で支給すると、指揮する戦闘でどう使うか */
  Battle.useOf = (corps, role, era, gear) => {
    const g = E.GEAR[gear]; if (g.slot !== 0 || !D.find(D.weapons, g.era + 1, bare(g.name))) return '';
    const s = { key: unitKey(corps, role, era) }, b = Sim.resolve(s), own = (b.shot || b.melee)?.name; if (own === bare(g.name)) return '元からの武器';
    equip(s, gear, true); return s.w ? (Sim.resolve(s).shot ? '持ち替えて撃つ' : '持ち替えて戦う') : s.side ? '接近戦で使う' : '持ち替えず、性能の補正だけ';
  };
  /* 兵科が元から使う飛び道具の形（弓・投石紐など）。支給品 gear があればその形 */
  const shapes = {};
  Battle.shapeOf = (corps, role, era, gear) => shapes[`${corps}|${role}|${era}|${gear}`] ??= (() => {
    const g = gear && E.GEAR[gear], w = g && D.find(D.weapons, g.era + 1, bare(g.name)); if (w) return w.kind === 'ranged' ? w.shape : '';
    const r = Sim.resolve({ key: unitKey(corps, role, Math.max(0, era)) }); return r.shot && !r.veh ? r.shot.shape : '';
  })();
  Battle.equip = equip; Battle.unitKey = unitKey;
  G.Battle = Battle;
})(globalThis.MS);
