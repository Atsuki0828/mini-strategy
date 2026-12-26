/* 地域の中の経営：マス目・施設・働き手・距離による効率・代官。world.js の World に足す。画面には触らない */
(function (G) {
  const E = G.E, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const T = ['plain', 'forest', 'hill', 'mud', 'water', 'sand', 'dep', 'rock', 'town'], TI = Object.fromEntries(T.map((k, i) => [k, i]));
  const MIX = {
    plain: { plain: .6, forest: .15, hill: .08, mud: .07, water: .06, sand: .04 },
    forest: { forest: .46, plain: .28, hill: .1, mud: .08, water: .05, rock: .03 },
    hill: { hill: .4, plain: .27, forest: .15, sand: .06, water: .05, rock: .07 },
    mountain: { hill: .4, rock: .2, forest: .15, plain: .15, sand: .06, water: .04 },
    desert: { sand: .54, plain: .15, hill: .13, rock: .08, mud: .05, water: .05 },
    marsh: { mud: .4, water: .13, forest: .2, plain: .27 },
  };
  const SPEC = g => !['food', 'wood', 'stone'].includes(g);
  G.TILES = T;

  /* 地域のマス目。地図と地域番号だけで決まるので保存しない */
  G.regionGrid = function (map, r) {
    map.grids = map.grids || []; if (map.grids[r]) return map.grids[r];
    const R = map.regs[r], area = R.n * map.S * map.S, tiles = clamp(area / 75, 160, 460), W = Math.round(Math.sqrt(tiles * 1.4)), H = Math.round(tiles / W), rnd = G.rng(r * 7919 + R.name.length * 131 + 17);
    const mix = { ...MIX[R.land] }; if (R.good === 'food') mix.plain = (mix.plain || 0) + .14; if (R.good === 'wood') mix.forest = (mix.forest || 0) + .16; if (R.good === 'stone') mix.hill = (mix.hill || 0) + .16;
    const kinds = Object.keys(mix), tot = kinds.reduce((a, k) => a + mix[k], 0), noise = kinds.map(() => { const gw = Math.ceil(W / 3.4) + 3, gh = Math.ceil(H / 3.4) + 3, l = Float32Array.from({ length: gw * gh }, rnd); return (x, y) => { x /= 3.4; y /= 3.4; const ix = x | 0, iy = y | 0, fx = x - ix, fy = y - iy, i = iy * gw + ix; return l[i] * (1 - fx) * (1 - fy) + l[i + 1] * fx * (1 - fy) + l[i + gw] * (1 - fx) * fy + l[i + gw + 1] * fx * fy; }; });
    const t = new Uint8Array(W * H), bias = kinds.map(k => Math.log(mix[k] / tot) * .25), nv = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) nv.push(noise.map(f => f(x, y)));
    for (let it = 0; it < 8; it++) { const c = kinds.map(() => 0); for (let i = 0; i < W * H; i++) { let b = 0, bv = -9; for (let k = 0; k < kinds.length; k++) { const v = nv[i][k] + bias[k]; if (v > bv) { bv = v; b = k; } } t[i] = TI[kinds[b]]; c[b]++; } kinds.forEach((k, j) => bias[j] += (mix[k] / tot - c[j] / (W * H)) * .9); }
    if (R.coast) { const side = rnd() * 4 | 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = [x, W - 1 - x, y, H - 1 - y][side] + (rnd() < .3 ? 1 : 0); if (d < 1 || (d < 2 && rnd() < .5)) t[y * W + x] = TI.water; } }
    const cx = (W >> 1) - 1, cy = (H >> 1) - 1;
    for (let y = cy - 2; y <= cy + 3; y++) for (let x = cx - 2; x <= cx + 3; x++) { const i = y * W + x; if (t[i] === TI.water || t[i] === TI.rock) t[i] = TI.plain; }
    for (let y = cy; y < cy + 2; y++) for (let x = cx; x < cx + 2; x++) t[y * W + x] = TI.town;
    // 特産品の鉱脈・農園
    if (SPEC(R.good)) { const n = 2 + (tiles > 330 ? 1 : 0); let tries = 0; for (let k = 0; k < n && tries < 400; tries++) { const a = rnd() * Math.PI * 2, d = 3 + rnd() * 5, x = Math.round(cx + Math.cos(a) * d * 1.2), y = Math.round(cy + Math.sin(a) * d), s = rnd() < .35 ? 3 : 2; if (x < 0 || y < 0 || x + s > W || y + s > H) continue; let ok = true; for (let b = -1; b <= s && ok; b++) for (let c = -1; c <= s; c++) { const X = x + c, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H && (t[Y * W + X] === TI.town || t[Y * W + X] === TI.dep)) { ok = false; break; } } if (!ok) continue; for (let b = 0; b < s; b++) for (let c = 0; c < s; c++) t[(y + b) * W + x + c] = TI.dep; k++; } }
    return map.grids[r] = { W, H, t, cx, cy };
  };

  const add = o => { for (const k of Object.getOwnPropertyNames(o)) Object.defineProperty(G.World.prototype, k, Object.getOwnPropertyDescriptor(o, k)); };
  add({
    grid(r) { return G.regionGrid(this.map, r); },
    tile(r, x, y) { const q = this.grid(r); return T[q.t[y * q.W + x]]; },
    /* 2×2の施設が置けるか。置けないなら理由 */
    spotError(r, x, y, skip = -1) {
      const q = this.grid(r); if (x < 0 || y < 0 || x + 2 > q.W || y + 2 > q.H) return '地域の外です';
      for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const k = T[q.t[(y + b) * q.W + x + a]]; if (k === 'water') return '水の上には建てられません'; if (k === 'rock') return '岩山には建てられません'; if (k === 'town') return '町の上です'; }
      const F = this.s.reg[r].f; for (let j = 0; j < F.length; j++) if (j !== skip && Math.abs(F[j].x - x) < 2 && Math.abs(F[j].y - y) < 2) return '施設と重なっています'; return null;
    },
    /* マスの向き（0〜1）。特産施設は鉱脈・農園の上だけ */
    aff(r, k, x, y) { const A = E.FAC[k].aff; if (!A) return 1; let s = 0; for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) s += A[this.tile(r, x + a, y + b)] || 0; return s / 4; },
    /* 町と倉庫からの近さ（0.2〜1） */
    near(r, x, y, skip = -1) {
      const q = this.grid(r), g = this.s.reg[r], gap = a => Math.max(0, Math.abs(a.x - x) - 2, Math.abs(a.y - y) - 2); let d = gap({ x: q.cx, y: q.cy });
      g.f.forEach((f, j) => { if (j !== skip && f.k === 'store' && !f.b) d = Math.min(d, gap(f)); }); return d <= E.REACH ? 1 : Math.max(E.FLOOR, 1 - E.FALL * (d - E.REACH));
    },
    /* 施設ごとの効率の控え。施設が変わったら作り直す */
    fm(r) { const c = this.FM || (this.FM = []); if (c[r]) return c[r]; const g = this.s.reg[r], R = this.map.regs[r]; return c[r] = g.f.map(f => this.aff(r, f.k, f.x, f.y) * this.near(r, f.x, f.y) * (E.FAC[f.k].out === { food: 'food', wood: 'wood', stone: 'stone' }[R.good] ? 1.25 : 1)); },
    refit(r) { if (this.FM) this.FM[r] = null; },
    count(r, k, done = true) { return this.s.reg[r].f.reduce((a, f) => a + (f.k === k && (!done || !f.b) ? 1 : 0), 0); },
    staff(r) { return this.s.reg[r].f.reduce((a, f) => a + (E.FAC[f.k].staff && !f.b ? E.FAC[f.k].staff : 0), 0); },
    jobs(r) { return Math.max(0, Math.floor(this.s.reg[r].pop) - this.staff(r)); }, // 割り振れる働き手
    busy(r) { return this.s.reg[r].f.reduce((a, f) => a + f.w, 0); },
    /* 地域の効率：統治 × 首都からの隔たり × 代官 */
    hop(r) { const i = this.s.reg[r].own; if (i < 0) return 0; return this.hops?.[i]?.[r] ?? 0; },
    decay(r) { const i = this.s.reg[r].own; return i >= 0 && this.s.nat[i].cap === r ? 1 : Math.max(E.CAP_MIN, 1 - E.CAP_HOP * this.hop(r)); },
    governed(r) { const g = this.s.reg[r]; return !!g.gov && this.s.nat[g.own]?.cap !== r; },
    eff(r) { const g = this.s.reg[r]; return Math.max(E.MIN_EFF, g.ctl * this.decay(r) * (this.governed(r) ? E.GOV_EFF : 1)); },
    specOut(r) { const k = this.map.regs[r].good; return SPEC(k) ? k : null; },
    outKey(r, k) { const o = E.FAC[k].out; return o === '@' ? this.specOut(r) : o === '#' ? this.map.regs[r].well || null : o; },

    // ---- 施設の命令 ---------------------------------------------------
    facError(i, r, k) {
      const g = this.s.reg[r], n = this.s.nat[i], F = E.FAC[k]; if (!F) return 'ない施設です'; if (g.own !== i) return '自国の土地ではありません'; if (g.occ >= 0) return '占領されています';
      if (k === 'spec') { const o = this.specOut(r); if (!o) return 'この地域に鉱脈や農園はありません'; if (!this.unlocked(i, o)) return this.lockWhy(i, o); }
      if (k === 'well') { const o = this.map.regs[r].well; if (!o) return 'この地域に石油やゴムはありません'; if (!this.unlocked(i, o)) return this.lockWhy(i, o); } if (F.mill && !this.unlocked(i, F.out)) return this.lockWhy(i, F.out);
      if (F.max && this.count(r, k, false) >= F.max) return `${F.name}は${F.max}つまでです`; if (g.f.filter(f => f.b).length >= 2) return '同時に建てられるのは2つまでです'; return null;
    },
    facCost(i, r, k) { const g = this.s.reg[r], n = this.s.nat[i], c = E.FAC[k].cost, o = {}, q = E.FAC_ERA[n.era] * (1 + E.FAC_MORE * this.count(r, k, false)) * (1 + .02 * this.regsOf[i].length) * this.m(i, 'build'); for (const x in c) o[x] = Math.max(1, Math.round(c[x] * q)); return this.mix(i, o); },
    build(i, r, k, x, y) {
      const e = this.facError(i, r, k) || this.spotError(r, x, y); if (e) return e; if (E.FAC[k].aff && this.aff(r, k, x, y) <= 0) return k === 'spec' ? '鉱脈・農園のマスに建ててください' : 'このマスでは働けません';
      const c = this.facCost(i, r, k); if (!this.pay(i, c, 'build')) return this.lack(i, c); const g = this.s.reg[r]; g.f.push({ k, x, y, w: 0, b: E.FAC[k].time, c }); this.refit(r); return null;
    },
    demolish(i, r, j) { const g = this.s.reg[r]; if (g.own !== i || g.occ >= 0) return '自国の土地ではありません'; const f = g.f[j]; if (!f) return 'ありません'; if (f.b > 0 && f.c) for (const x in f.c) this.s.nat[i].stock[x] += f.c[x], this.booking(i, { [x]: f.c[x] }, 1, 'build'); /* 建設中なら払った分を返す */ g.f.splice(j, 1); this.refit(r); return null; },
    /* 働き手を d 人増やす（減らすなら負） */
    work(i, r, j, d) {
      const g = this.s.reg[r], f = g.f[j]; if (g.own !== i || g.occ >= 0) return '自国の土地ではありません'; if (!f) return 'ありません'; if (f.b) return '建設中です'; const S = E.FAC[f.k].slots;
      if (d > 0) { if (f.w >= S) return `働き手は${S}人までです`; if (this.busy(r) >= this.jobs(r)) return '手の空いた住民がいません'; } if (d < 0 && f.w <= 0) return '働き手がいません'; f.w = clamp(f.w + d, 0, S); f.m = 1; return null; // m: 手で決めた施設。自動配置は触らない
    },
    setGov(i, r, k) { const g = this.s.reg[r]; if (g.own !== i) return '自国の土地ではありません'; if (k && this.s.nat[i].cap === r && i === this.s.me) return '首都は自分で治めます'; g.gov = k || null; if (k) this.govern(r, true); return null; },
    /* 人口が減ったら、最後に割り振った所から働き手を外す */
    fitPop(r) { const g = this.s.reg[r]; let over = this.busy(r) - this.jobs(r); for (let j = g.f.length - 1; j >= 0 && over > 0; j--) { const t = Math.min(over, g.f[j].w); g.f[j].w -= t; over -= t; } },

    // ---- 産出 ---------------------------------------------------------
    /* 施設 j の毎刻の産出（原料は負）。F は地域全体の倍率 */
    facOut(r, j, F = this.regionMul(r)) {
      const g = this.s.reg[r], f = g.f[j], D = E.FAC[f.k], o = {}; if (f.b || !f.w || !D.out) return o; const i = g.own, k = this.outKey(r, f.k); if (!k || (k !== 'know' && !this.unlocked(i, k))) return o; if (D.mill) for (const x in D.use) if (this.s.nat[i].stock[x] < .5) return o; // 材料切れ
      let v = D.rate * f.w * this.fm(r)[j] * F; if (k === 'gold') v *= (1 + .03 * g.pop) * (this.map.regs[r].coast ? 1.12 : 1); if (k === 'know') v *= (1 + .5 * this.s.nat[i].era) * (1 + .45 * this.behind(i)) * this.tradeKnow(i);
      v *= (k === 'know' ? this.good_(i, 'edu') : f.k === 'market' ? this.chill(i, 'trade') : D.use ? this.chill(i, 'income') : this.chill(i, 'land')) * this.m(i, k === 'know' ? 'know' : f.k === 'spec' || f.k === 'well' || D.mill ? 'good' : k); if (k !== 'know' && k !== 'gold') v *= this.industry(i, f.k); if (f.k === 'spec' && ['gold', 'food'].includes(k)) v *= this.m(i, k); o[k] = v;
      if (D.use) for (const x in D.use) o[x] = -D.use[x] * f.w * this.fm(r)[j] * F; return o;
    },
    regionMul(r) { const g = this.s.reg[r], i = g.own; return this.eff(r) * (g.reb > 0 ? .25 : 1 - g.un / 180) * (this.besieged(r) ? .5 : 1) * (1 + E.FAC_ERA_OUT * this.s.nat[i].era) * (this.s.nat[i].def > 0 ? .85 : 1) * this.good_(i, 'works') * (g.auto ? E.FISCAL.AUTO.OUT : 1); },
    output(r, occ) {
      const g = this.s.reg[r], o = {}; if (g.own < 0 || (g.occ >= 0 && !occ)) return o; const i = g.own, F = this.regionMul(r), tr = g.ctl * (g.reb > 0 ? .25 : 1 - g.un / 180) * (this.besieged(r) ? .5 : 1), add = (k, v) => o[k] = (o[k] || 0) + v;
      for (let j = 0; j < g.f.length; j++) { const p = this.facOut(r, j, F); for (const k in p) if (k !== 'gold' || g.f[j].k !== 'market') add(k, p[k]); } const t = this.taxAt(r); // 市場のもうけは商税として入る
      for (const k in t) add('gold', t[k]); add('know', (E.KNOW_POP * g.pop + (this.s.nat[i].cap === r ? E.KNOW_TOWN : 0)) * tr * (1 + .5 * this.s.nat[i].era) * this.m(i, 'know') * this.good_(i, 'edu') * (1 + .45 * this.behind(i)) * this.tradeKnow(i)); return o;
    },
    /* 通商相手1国ごとに知識 +7%（交易で学問が伝わる） */
    tradeKnow(i) { const n = this.s.nat[i]; let k = 0; for (const j in n.trade) if (!this.s.nat[j].dead) k++; return 1 + .07 * k; },
    facUpkeep(i) { let c = 0; for (const r of this.regsOf[i]) c += this.s.reg[r].f.length; return c * E.FAC_UPKEEP * (1 + this.s.nat[i].era * .3); },

    // ---- 代官 ---------------------------------------------------------
    /* 物の値打ち。国の在庫と収支、重点の置き方で変わる */
    want(i, focus) {
      const n = this.s.nat[i], net = n.net || {}, st = n.stock, lim = n.lim || 600, pop = this.popOf(i), top = Math.max(...this.s.nat.map(x => x.dead ? 0 : x.era)), v = { know: 2.2 * (n.era < top ? 1.4 : 1) }; for (const k of E.GOODS) { const b = E.GOOD[k].price, q = k === 'gold' ? 1 : n.price[k] / n.infl / b; v[k] = b * (E.GOOD[k].node ? q : clamp(q, .45, 1.6)); }
      if ((net.food || 0) < 0) v.food *= 3; else if ((net.food || 0) < .05 * pop) v.food *= 1.8; if (st.food > lim * .8) v.food *= .3;
      if ((n.lux ?? 1) < .97) for (const k of E.LUX) v[k] *= k === 'ale' ? 5 : 2; else if (st.ale > 50 + pop * 2) v.ale *= .35;
      for (const k of ['wood', 'stone']) if (st[k] < 70 * (1 + n.era * .5)) v[k] *= 1.5; for (const k of E.GOODS) if (k !== 'gold' && st[k] > lim * .8) v[k] *= .3; if ((net.gold || 0) < 0) v.gold *= 2.4; else if (st.gold < 150) v.gold *= 1.6;
      const F = { food: { food: 1.6 }, prod: { wood: 1.5, stone: 1.5, '@': 1.6 }, gold: { gold: 1.8 }, know: { know: 1.3 } }[focus] || {};
      for (const k in F) if (k === '@') { for (const x of E.GOODS) if (!['food', 'wood', 'stone', 'gold', 'ale'].includes(x)) v[x] *= F[k]; } else v[k] *= F[k]; return v;
    },
    /* 1人あたりの値打ち */
    jobValue(r, k, m, V) { const D = E.FAC[k], o = this.outKey(r, k); if (!o || !D.rate) return 0; let v = D.rate * m * (V[o] || 0); if (o === 'gold') v *= 1 + .03 * this.s.reg[r].pop; if (o === 'know') v *= 1 + .5 * this.s.nat[this.s.reg[r].own].era; if (D.use) for (const x in D.use) v -= D.use[x] * m * (V[x] || 0); return v; },
    /* 一番よい置き場所 */
    bestSpot(r, k) { const q = this.grid(r); let b = null; for (let y = 0; y + 1 < q.H; y++) for (let x = 0; x + 1 < q.W; x++) { if (this.spotError(r, x, y)) continue; const a = this.aff(r, k, x, y); if (E.FAC[k].aff && a <= 0) continue; const m = a * this.near(r, x, y) - (k === 'fort' || k === 'camp' || k === 'store' ? 0 : 0) + (E.FAC[k].aff ? 0 : -Math.hypot(x - q.cx, y - q.cy) * .001); if (!b || m > b.m) b = { x, y, m }; } return b; },
    /* 倉庫の置き場所：遠くて効率の落ちた施設の近く */
    storeSpot(r) { const g = this.s.reg[r], fm = this.fm(r), l = g.f.map((f, j) => [f, j]).filter(([f, j]) => f.k !== 'store' && E.FAC[f.k].slots && this.near(r, f.x, f.y) < .85); if (l.length < 2) return null; const cx = l.reduce((a, [f]) => a + f.x, 0) / l.length, cy = l.reduce((a, [f]) => a + f.y, 0) / l.length, q = this.grid(r); let b = null; for (let y = 0; y + 1 < q.H; y++) for (let x = 0; x + 1 < q.W; x++) { if (this.spotError(r, x, y)) continue; const d = Math.hypot(x - cx, y - cy); if (!b || d < b.d) b = { x, y, d }; } return b; },
    /* 代官の仕事：足りなければ施設を建て、働き手を値打ちの高い順に割り振る */
    govern(r, now) {
      const s = this.s, g = s.reg[r], i = g.own; if (i < 0 || g.occ >= 0) return; const n = s.nat[i], V = this.want(i, g.gov), N = this.jobs(r), me = i === s.me, spare = me ? 2.2 : 1.15;
      const slots = g.f.reduce((a, f) => a + (E.FAC[f.k].out ? E.FAC[f.k].slots : 0), 0), building = g.f.filter(f => f.b).length;
      if (building < (me ? 1 : 2) && slots < N + 1) {
        let best = null; for (const k of ['farm', 'lumber', 'quarry', 'spec', 'well', 'brewery', 'mcloth', 'mpowder', 'mmachine', 'msteel', 'mfert', 'market', 'school']) { if (this.facError(i, r, k)) continue; const p = this.bestSpot(r, k); if (!p) continue; const o = this.outKey(r, k), same = g.f.filter(f => this.outKey(r, f.k) === o).length, v = this.jobValue(r, k, p.m * (E.FAC[k].out === { food: 'food', wood: 'wood', stone: 'stone' }[this.map.regs[r].good] ? 1.25 : 1), V) / (1 + .35 * same); if (v > 0 && (!best || v > best.v)) best = { k, ...p, v }; }
        if (best) { const c = this.facCost(i, r, best.k); if (Object.keys(c).every(x => n.stock[x] >= c[x] * spare)) this.build(i, r, best.k, best.x, best.y); }
      } else if (building < 1 && (n.lux ?? 1) < .9 && g.pop >= 5 && !this.count(r, 'brewery', false) && !this.regsOf[i].some(x => s.reg[x].f.some(f => f.k === 'brewery' && f.b))) { const p = this.bestSpot(r, 'brewery'), c = this.facCost(i, r, 'brewery'); if (p && Object.keys(c).every(x => n.stock[x] >= c[x] * spare)) this.build(i, r, 'brewery', p.x, p.y); }
      else if (building < 1 && g.pop >= 8 && this.count(r, 'store', false) < E.FAC.store.max) { const p = this.storeSpot(r); if (p) { const c = this.facCost(i, r, 'store'); if (Object.keys(c).every(x => n.stock[x] >= c[x] * spare * 1.2)) this.build(i, r, 'store', p.x, p.y); } }
      this.assign(r, V);
    },
    /* 働き手を値打ちの高い施設から順に割り振る */
    assign(r, V) {
      const g = this.s.reg[r], i = g.own; if (i < 0 || g.occ >= 0) return; V = V || this.want(i, g.gov || 'bal'); const F = this.fm(r), l = [], cnt = {};
      g.f.forEach((f, j) => { f.w = 0; delete f.m; if (f.b || !E.FAC[f.k].slots) return; const v = f.k === 'camp' ? (g.rq.length ? .3 : -1) : this.jobValue(r, f.k, F[j], V); if (v > 0) l.push({ v, j, o: this.outKey(r, f.k) || f.k }); });
      // 1人ずつ、いま一番値打ちのある所へ。同じ品物ばかりにならないよう、人が増えるほど値打ちを下げる
      for (let left = this.jobs(r); left > 0; left--) { let b = null, bv = 0; for (const c of l) { if (g.f[c.j].w >= E.FAC[g.f[c.j].k].slots) continue; const v = c.v / (1 + .12 * (cnt[c.o] || 0)); if (v > bv) { bv = v; b = c; } } if (!b) break; g.f[b.j].w++; cnt[b.o] = (cnt[b.o] || 0) + 1; } return null;
    },
    /* 自分で治める地域：増えた住民を、今の割り振りは変えずに空いている枠へ入れる */
    fill(r) {
      const g = this.s.reg[r]; let left = this.jobs(r) - this.busy(r); if (left <= 0) return; const V = this.want(g.own, 'bal'), F = this.fm(r);
      const l = g.f.map((f, j) => [f, j]).filter(([f]) => !f.b && !f.m && E.FAC[f.k].out && f.w < E.FAC[f.k].slots).map(([f, j]) => [this.jobValue(r, f.k, F[j], V), f]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]);
      for (const [, f] of l) { const t = Math.min(left, E.FAC[f.k].slots - f.w); f.w += t; left -= t; if (!left) break; }
    },
    /* 新しく手に入れた地域に最初の畑を置く */
    seedFarm(r) { const g = this.s.reg[r]; if (g.f.some(f => f.k === 'farm')) return; const p = this.bestSpot(r, 'farm'); if (p) { g.f.push({ k: 'farm', x: p.x, y: p.y, w: 0, b: 0 }); this.refit(r); } },
  });
})(globalThis.MS);
