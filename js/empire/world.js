/* 国家モードのルール本体。画面には触らないので node でもテストできる。
   命令系の関数は、成功なら null、失敗なら理由の文字列を返す */
(function (G) {
  const E = G.E, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sum = u => u.inf + u.rng + u.cav + u.sie, none = () => ({ inf: 0, rng: 0, cav: 0, sie: 0 });
  const r1 = v => Math.round(v * 10) / 10; // 品や補充は0.1単位。兵の損害は1名単位
  const REL_WORD = v => v >= 60 ? '盟友' : v >= 25 ? '友好的' : v > -25 ? '中立' : v > -60 ? '険悪' : '敵意';

  class World {
    constructor(o = {}) {
      const v = o.save; this.seed = v ? v.state.seed : o.seed ?? (Math.random() * 1e9 | 0); const mk = v ? v.state.mapk : o.map || 'rand', size = v ? v.state.size : o.size || 'm', wrap = v ? !!v.state.wrap : !!o.wrap; this.map = mk === 'earth' ? G.makeEarth() : G.makeWorld(this.seed, size, wrap); this.P = this.map.pace; this.KP = this.map.know || this.P; this.ev = [];
      if (v) { this.s = JSON.parse(JSON.stringify(v.state)); } else {
        const r = G.rng(this.seed ^ 77), N = this.map.nations, s = this.s = { v: E.VERSION, e: 0, acc: 0, seed: this.seed, mapk: mk, size, wrap: mk === 'earth' || wrap, rs: this.seed ^ 0x9e37, diff: o.diff || 'normal', me: o.spectate ? -1 : o.civ || 0, t: 0, over: null, id: 1, nat: [], reg: [], arm: [], war: [], bat: [], offer: [], price: {}, log: [], event: null, nextEvent: 260, stat: { battles: 0, taken: 0 }, cmd: 'big' };
        for (const g of E.GOODS) s.price[g] = E.GOOD[g].price;
        this.map.regs.forEach(g => s.reg.push({ own: -1, occ: -1, pop: 1.5 + r() * 1.5, ctl: 0, f: [], gov: null, rq: [], rp: 0, set: null, wild: G.EARTH.wildAt[g.name] && mk === 'earth' ? G.EARTH.wildAt[g.name] + (r() * 3 | 0) : g.newWorld ? G.EARTH.wildNew[0] + r() * (G.EARTH.wildNew[1] - G.EARTH.wildNew[0]) | 0 : r() < .45 ? 2 + r() * 4 | 0 : 0, siege: null, un: 0, ut: 0, reb: 0 }));
        N.forEach((d, i) => { const cap = this.map.caps[i], n = { type: o.types ? o.types[i] : d.type, ww: 0, gifts: {}, since: {}, expo: { stage: 0, left: 0, on: 0 }, vote: 0, vf: 0, hege: 0, sab: 0, name: d.name, color: d.color, cap, era: 0, sd: Object.fromEntries(E.STUDY.START.map(k => [k, 1])), sp: {}, st: {}, stock: Object.fromEntries(E.GOODS.map(k => [k, { gold: 60, food: 120, wood: 110, stone: 60, ale: 20 }[k] || 0])), lux: 1, tech: {}, cult: [], rel: N.map((_, j) => i === j ? 100 : Math.round(r() * 20 - 8) || 0), trust: 70, truce: {}, nap: {}, trade: {}, ally: {}, lord: -1, threat: 0, keep: {}, dead: false, net: {}, hungry: 0 }; this.initMarket(n); s.nat.push(n);
          Object.assign(s.reg[cap], { own: i, pop: 7, ctl: 1, wild: 0 }); this.addArmy(i, cap, { inf: 3, rng: 1, cav: 0, sie: 0 }); });
        this.recalc(); s.nat.forEach((n, i) => this.starter(n.cap, i));
        s.nat.forEach((a, i) => s.nat.forEach((b, j) => { if (j > i) b.rel[i] = a.rel[j]; }));
      }
      this.s.v = E.VERSION;
      for (const n of this.s.nat) { n.depot ??= {}; n.forge ??= []; for (const k of ['emb', 'made', 'flo', 'rs']) n[k] ??= {}; } this.s.con ??= []; this.s.div ??= []; this.s.tpl ??= [];
      // 指揮中に閉じた場合は、保存された開戦直前の状態から再開する。
      for (const b of this.s.bat) if (b.hold) b.hold = false;
      this.s.nat.forEach(n => this.initFiscal(n)); this.recalc(); this.fillPeople(); if (v && v.state.v < 14) this.adopt(); if (v && v.state.v < 15) this.adoptSlots(); if (!v) { if (this.s.me >= 0) for (const x of this.reco(this.s.me).slice(0, 4)) this.ensureTpl(this.s.me, x.t); this.s.nat.forEach((n, i) => { n.net = this.income(i); for (const f in E.STUDY.FIELD) n.st[f] = this.pickStudy(i, f); }); this.record(); }
    }
    /* 首都の最初の施設：畑2・伐採所・採石場・醸造所・兵営 */
    starter(r, i) { const g = this.s.reg[r]; for (const k of ['farm', 'farm', 'lumber', 'quarry', 'brewery', 'camp']) { const p = this.bestSpot(r, k); if (p) { g.f.push({ k, x: p.x, y: p.y, w: 0, b: 0 }); this.refit(r); } } if (i !== this.s.me) g.gov = this.focus(i); this.govern(r); }
    focus(i) { return { settle: 'food', war: 'bal', trade: 'gold', sage: 'bal' }[this.s.nat[i].type] || 'bal'; }
    /* 時代と技術の重さ。大きな地図ほど長く遊ぶので、必要な知識と期限が伸びる */
    get END() { return Math.round(E.END * this.P); }
    cross(i, a) { const e = this.s.nat[i].era; return (!a.sea || e >= 1) && (!a.ocean || e >= 3); }
    save() { return { v: E.VERSION, state: JSON.parse(JSON.stringify(this.s)) }; }
    /* 2地域の距離。東西がつながる地図では短い方を測る */
    rdist(a, b) { return this.map.dist(this.map.regs[a], this.map.regs[b]); }
    rnd() { this.s.rs = this.s.rs + 0x6D2B79F5 | 0; let a = this.s.rs, t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    note(text, o = {}) { const m = { t: this.s.t, text, ...o }; this.s.log.push(m); if (this.s.log.length > 120) this.s.log.shift(); this.ev.push({ type: 'note', ...m }); }
    /* 暦。経済の時間 e（0〜END）を、歴史が進むほど1年が短くなる曲線で西暦に直す */
    year(e = this.s.e) { const k = E.CAL_K, x = clamp(e / this.END, 0, 1), f = (Math.exp(-k * x) - Math.exp(-k)) / (1 - Math.exp(-k)); return Math.round(E.CAL[1] - (E.CAL[1] - E.CAL[0]) * f); }
    /* 経済の1刻が何年にあたるか */
    perStep(e = this.s.e) { const k = E.CAL_K, x = clamp(e / this.END, 0, 1); return (E.CAL[1] - E.CAL[0]) * k * Math.exp(-k * x) / (1 - Math.exp(-k)) / this.END; }
    /* 戦争中は時間の流れが1/4（同じ時間で3か月しか進まない）。経済・暦は遅く、軍は普段どおり動く */
    /* 刻数を「約N年／Nか月」に。mil なら軍・外交の刻（戦争中は1/4年ずつ進む） */
    span(n, mil) { const k = Math.max(0, n) * (mil && this.slow() ? .25 : 1), e = this.s.e || 0, end = this.END, q = Math.min(k, Math.max(0, end - e)); return this.yearAt(e + q) - this.yearAt(e) + (k - q) * this.perStep(end); }
    yrs(n, mil) { const y = this.span(n, mil); return y < 1 ? `${Math.max(1, Math.round(y * 12))}か月` : y < 10 ? `${Math.round(y * 10) / 10}年` : `${Math.round(y)}年`; }
    /* 小数つきの年（月を出すため） */
    yearF() { return this.yearAt((this.s.e || 0) + (this.s.acc || 0)); }
    yearAt(e) { const k = E.CAL_K, x = clamp(e / this.END, 0, 1), f = (Math.exp(-k * x) - Math.exp(-k)) / (1 - Math.exp(-k)); return E.CAL[1] - (E.CAL[1] - E.CAL[0]) * f; }
    slow() { const s = this.s; return s.me >= 0 && !s.nat[s.me]?.dead && this.inWar(s.me); }
    nname(i) { const n = this.s.nat[i]; return n.name + E.ERA[n.era].suffix; }
    rname(i) { return this.map.regs[i].name; }

    // ---- 集計 ---------------------------------------------------------
    /* 所有・戦争・技術が変わったら呼ぶ。毎刻の計算を軽くするための控え */
    recalc() {
      const s = this.s; this.regsOf = s.nat.map(() => []); s.reg.forEach((g, i) => { if (g.own >= 0) this.regsOf[g.own].push(i); });
      this.hos = s.nat.map(() => new Array(s.nat.length).fill(false)); for (const w of s.war) for (const a of w.a) for (const d of w.d) this.hos[a][d] = this.hos[d][a] = true;
      this.gens = s.nat.map(n => this.genOf(n.sd)); this.kits = {}; this.M = s.nat.map(n => { const m = this.mods(n); return m; }); this.supply();
      this.hops = s.nat.map((n, i) => { if (n.dead) return null; const d = new Array(s.reg.length).fill(99), q = [n.cap]; d[n.cap] = 0; for (let k = 0; k < q.length; k++) for (const a of this.map.regs[q[k]].adj) { const c = d[q[k]] + (a.ocean ? 3 : 1); if (c < d[a.id]) { d[a.id] = c; q.push(a.id); } } return d; });
    }
    /* 国の型・研究・方針・文化・文明の特性を掛け合わせた倍率 */
    mods(n) { const m = {}, ap = l => l.forEach(([k, v]) => m[k] = (m[k] || 1) * v); ap(E.TYPE[n.type]?.eff || []); for (const k in n.sd) ap(E.STUDY.NODE[k]?.eff || []); for (const k in n.tech) ap(E.TECH[k].eff); n.cult.forEach((c, i) => ap(E.CULTURE[i].find(x => x.k === c).eff)); if (this.s.mapk === 'earth') ap(G.EARTH.civs.find(c => c.name === n.name)?.eff || []); for (const f of n.fx || []) ap(f.b); return m; }
    /* 研究が増えたときの軽い更新 */
    remod(i) { const n = this.s.nat[i]; this.M[i] = this.mods(n); this.gens[i] = this.genOf(n.sd); this.kits = {}; }
    m(i, k) { return this.M[i]?.[k] || 1; }
    ctrl(r) { const g = this.s.reg[r]; return g.occ >= 0 ? g.occ : g.own; } // 実効支配者
    vassals(i) { return this.s.nat.map((n, j) => j).filter(j => this.s.nat[j].lord === i && !this.s.nat[j].dead); }
    cap(i) { const r = this.regsOf[i]; return Math.floor((6 + r.length * 1.5 + r.reduce((a, x) => a + this.count(x, 'camp') * 3, 0)) * this.m(i, 'army')); }
    army(i) { return this.s.arm.reduce((a, x) => a + (x.own === i ? sum(x.u) : 0), 0) + this.regsOf[i].reduce((a, r) => a + this.s.reg[r].rq.length, 0); }
    pow(i) { return this.s.arm.reduce((a, x) => a + (x.own === i ? this.strength(x) : 0), 0); }
    side(i) { let p = this.pow(i); const n = this.s.nat[i]; for (const j in n.ally) p += this.pow(+j) * .7; for (const j of this.vassals(i)) p += this.pow(j) * .7; if (n.lord >= 0) p += this.pow(n.lord) * .8; return p; }
    /* 1部隊の地力。数の2乗則に近づけるため、比較するときは ^1.5 して使う */
    strength(a, vs, land) { let p = 0; for (const k of E.ROLES) { if (!a.u[k]) continue; const R = E.ROLE[k]; let x = a.u[k] * (R.atk + R.hp) / 2 * (a.own < 0 ? 1 : this.m(a.own, k)); if (a.kit || a.xp) x *= this.gearPower(a, k); const unit = this.C(a.corps);
      x *= this.force(a, k) * (land ? this.footing(a, k, land) : 1); if (unit) x *= (unit.atk+unit.hp)*.5; x *= this.aimOf(a, k);
      if (vs) { const t = sum(vs.u) || 1; x *= 1 + .5 * (vs.u[unit?.beats || R.beats] || 0) / t; } p += x; } return p * (.4 + .6 * a.mor) * this.vet(a) * (a.own < 0 ? 1 : 1 + .08 * (this.s.nat[a.own].bud.army - 1)); }
    /* 弓や投石など、技術の要る飛び道具の熟練度の差 */
    aimOf(a, k) { if (a.own < 0) return 1; const s = E.SKILL[this.shape(a, k)]; return s ? s.auto[0] + (s.auto[1] - s.auto[0]) * Math.min(1, this.aimXp(a) / 6) : 1; }
    /* 1回の訓練にかかる時間。i は国、key は兵種か兵科 */
    trainTime(i, key) { return this.trainBase(i, key) / (1 + .15 * (this.s.nat[i].bud.army - 1)); }
    trainBase(i, key) { const c = this.C(key), role = c?.role || key, s = E.SKILL[G.Battle.shapeOf(this.bodyOf(c?.key), role, c ? c.era : Math.max(E.ROLE[role].era || 0, this.gen(i, role)), E.GEAR[c?.g?.[0]] ? c.g[0] : undefined)]; return (c?.train || E.TRAIN) * (s?.train || 1); }
    /* 訓練待ちに入れる。払った分を控えておき、取り消したときに返す */
    enqueue(r, key, cost) { const g = this.s.reg[r]; g.rc = (g.rc || []).slice(0, g.rq.length); while (g.rc.length < g.rq.length) g.rc.push(null); g.rq.push(key); g.rc.push(cost); }
    cancelTrain(i, r, j) {
      const g = this.s.reg[r], key = g?.rq[j]; if (!g || g.own !== i || g.occ >= 0) return '自国の地域を選んでください'; if (key === undefined) return 'この訓練は終わりました';
      const c = g.rc?.[j] || (this.C(key) ? this.specialistCost(i, key) : this.unitCost(i, key)), n = this.s.nat[i]; for (const k in c) n.stock[k] += c[k]; this.booking(i, c, 1, 'train'); g.pop += this.draftPop(r); g.rq.splice(j, 1); g.rc?.splice(j, 1); if (!j) g.rp = 0; return null;
    }
    /* 熟練度の差（熟練度1→7で約1.5倍の兵に相当） */
    vet(a) { return 1 + (a.xp || 0) * E.SUPPLY.veteran; }
    popOf(i) { return this.regsOf[i].reduce((a, r) => a + this.s.reg[r].pop, 0); }
    score(i) { const n = this.s.nat[i]; return n.dead ? 0 : Math.round(this.regsOf[i].length * 10 + this.weight(i) + n.era * 50 + this.vassals(i).reduce((a, v) => a + this.regsOf[v].length * 4, 0)); }
    share(i) { let c = this.regsOf[i].length; for (const v of this.vassals(i)) c += this.regsOf[v].length; return c / this.s.reg.length; }
    border(i, j) { return this.regsOf[i].some(r => this.map.regs[r].adj.some(a => this.s.reg[a.id].own === j)); }
    known(i, j) { // 国境を接するか、2地域以内なら外交できる
      const b = new Set([...this.regsOf[j], ...this.vassals(j).flatMap(v => this.regsOf[v])]); for (const r of this.regsOf[i]) for (const a of this.map.regs[r].adj) { if (b.has(a.id)) return true; for (const c of this.map.regs[a.id].adj) if (b.has(c.id)) return true; if (this.s.nat[i].era >= 2) for (const c of this.map.regs[a.id].adj) for (const d of this.map.regs[c.id].adj) if (b.has(d.id)) return true; } return this.s.nat[i].era >= 3;
    }

    // ---- 内政 ---------------------------------------------------------
    popCap(r) { const g = this.s.reg[r], L = E.LAND[this.map.regs[r].land]; const e = g.own >= 0 ? this.s.nat[g.own].era : 0; return L.cap * (this.map.regs[r].good === 'food' ? 1.1 : 1) * (1 + .3 * e) * (g.own >= 0 ? this.m(g.own, 'cap') * this.good_(g.own, 'works') * this.good_(g.own, 'health') : 1) * (g.own >= 0 && this.s.nat[g.own].cap === r ? 1.3 : 1); }
    /* 進んだ国と接していると知識が伝わる。遅れている時代の数を返す */
    behind(i) { const n = this.s.nat[i]; if (this.s.e % 20 === 0 || n.lag === undefined) n.lag = Math.max(0, ...this.s.nat.map((m, j) => j !== i && !m.dead && m.era > n.era && this.known(i, j) ? m.era - n.era : 0)); return n.lag; }
    income(i, keep) {
      const o = { know: 0 }; for (const g of E.GOODS) o[g] = 0; for (const r of this.regsOf[i]) { const p = this.output(r); for (const k in p) o[k] += p[k]; }
      if (keep) { const m = {}; for (const g of E.GOODS) if (o[g] > .001 && g !== 'gold') m[g] = Math.round(o[g] * 1000) / 1000; this.s.nat[i].made = m; }
      const n = this.s.nat[i], bill = this.armyBill(i); let rev = o.gold;
      o.food -= this.popOf(i) * .118 * (1 + n.era * .16) + bill.food;
      o.gold -= (bill.gold + this.adminCost(i)) * n.infl + this.interest(i); const full = this.storeLimit(i) * .4; for (const g in n.stock) if (g !== 'gold' && n.stock[g] > full) o[g] -= (n.stock[g] - full) * E.MARKET.ROT * (g === 'food' ? 1 : .6); // 蔵が満ちるほど傷む・失われる
      for (const g in n.use) o[g] -= Math.min(n.use[g], n.stock[g] + Math.max(0, o[g])); // 産業品の消費
      o.gold -= this.facUpkeep(i); const oc = this.occOut(i); for (const k in oc) o[k] = (o[k] || 0) + oc[k];
      for (const j in n.trade) if (!this.s.nat[j].dead) { const v = this.treatyGold(i, +j); o.gold += v; rev += v; } { const v = this.tollGold(i) + this.postIn(i); o.gold += v; rev += v; }
      n.rev = rev; o.gold += rev * (n.infl - 1) * .6;
      const hoard = n.stock.gold - E.FINANCE.HOARD[0] * (1 + n.era) * n.infl; if (hoard > 0) o.gold -= hoard * E.FINANCE.HOARD[1]; // 金庫が膨らむほど汚職で漏れる
      for (const v of this.vassals(i)) o.gold += .2 * Math.max(0, this.regsOf[v].reduce((x, r) => x + (this.output(r).gold || 0), 0)); if (n.lord >= 0) o.gold -= .2 * this.regsOf[i].reduce((x, r) => x + (this.output(r).gold || 0), 0);
      return o;
    }
    has(i, c) { const n = this.s.nat[i]; for (const k in c) if (n.stock[k] < c[k]) return false; return true; }
    pay(i, c, why) { if (!this.has(i, c)) return false; const n = this.s.nat[i]; for (const k in c) n.stock[k] -= c[k]; this.booking(i, c, -1, why); return true; }
    give(i, c, q = 1) { const n = this.s.nat[i]; for (const k in c) if (k === 'know') this.addKnow(i, c[k] * q); else n.stock[k] += c[k] * q; }
    lack(i, c) { const n = this.s.nat[i]; return Object.keys(c).filter(k => n.stock[k] < c[k]).map(k => E.GOOD[k].name).join('・') + 'が足りません'; }
    unitCost(i, role) { const c = E.ROLE[role].cost[Math.max(E.ROLE[role].era || 0, this.gen(i, role))], o = {}; for (const k in c) o[k] = Math.round(c[k] * this.m(i, 'recruit')); return this.mix(i, o); }
    recruit(i, r, role) {
      const g = this.s.reg[r], n = this.s.nat[i]; if (g.own !== i || g.occ >= 0) return 'ここでは徴兵できません'; if (this.besieged(r)) return '包囲されているので徴兵できません'; if (!this.count(r, 'camp')) return '兵営が必要です'; if (this.gen(i, role) < 0) return `「${E.STUDY.NODE[{ cav: 'cav11', sie: 'sie10' }[role]].name}」の研究が必要です`; if (g.rq.length >= 6) return '訓練待ちがいっぱいです'; if (this.army(i) >= this.cap(i)) return `兵力上限です（${this.cap(i) * E.MEN}名）。兵営か領土を増やしましょう`; if (g.pop < 2) return '人口が足りません';
      const c = this.unitCost(i, role); if (!this.pay(i, c, 'train')) return this.lack(i, c); g.pop -= this.draftPop(r); this.fitPop(r); this.enqueue(r, role, c); return null;
    }
    settleCost(i, r) { const k = this.regsOf[i].length - 1 + this.s.reg.filter(g => g.set && g.set.by === i).length, f = (1 + .3 * k) * (1 + .12 * this.s.reg[r].wild); return { food: Math.round(42 * f), wood: Math.round(32 * f), gold: Math.round(11 * f) }; }
    settle(i, r) {
      const g = this.s.reg[r]; if (g.own >= 0) return '他国の土地です'; if (g.set) return g.set.by === i ? '入植中です' : `${this.s.nat[g.set.by].name}が入植中です`; const b = this.map.regs[r].adj.find(a => this.s.reg[a.id].own === i && this.s.reg[a.id].occ < 0 && !this.besieged(a.id) && this.cross(i, a)); if (!b) { const x = this.map.regs[r].adj.find(a => this.s.reg[a.id].own === i); return x ? (x.ocean ? '大洋を渡る入植は火薬時代からできます' : '海を渡る入植は古代からできます') : '自国と隣り合っていません'; }
      if (this.at(r).some(a => a.own >= 0 && !this.friendly(i, a.own))) return '他国の部隊が確保しています'; const src = this.s.reg[b.id]; if (src.pop < 3) return `${this.rname(b.id)}の人口が足りません（3以上）`;
      const c = this.settleCost(i, r); if (!this.pay(i, c, 'settle')) return this.lack(i, c); src.pop -= .8; this.fitPop(b.id); g.set = { by: i, left: 40 + g.wild * 6, tot: 40 + g.wild * 6 }; return null;
    }
    take(r, i, ctl, un = 0) { const g = this.s.reg[r]; for (const a of this.at(r)) if (a.own < 0 && !a.bat) this.drop(a); g.own = i; g.un = un; g.ut = 0; g.reb = 0; g.occ = -1; g.ctl = ctl; g.set = null; g.siege = null; g.rq = []; g.rp = 0; g.wild = 0; for (const f of g.f) f.w = 0; g.gov = i === this.s.me ? (this.s.nat[i].cap === r ? null : 'bal') : this.focus(i); this.recalc(); this.refit(r); this.seedFarm(r); this.govern(r); this.ev.push({ type: 'land', r }); }

    // ---- 時代と技術 ---------------------------------------------------
    techDone(i, era) { return Object.keys(this.s.nat[i].tech).filter(k => E.TECH[k].era === era).length; }
    /* 二択の相手。すでに学んでいれば、この技術は選べない */
    rival(k) { const t = E.TECH[k]; return Object.keys(E.TECH).find(x => x !== k && E.TECH[x].era === t.era && E.TECH[x].pair === t.pair); }
    learn(i, k) { const n = this.s.nat[i], t = E.TECH[k], rv = this.rival(k); if (n.tech[rv]) return `「${E.TECH[rv].name}」を選んだため学べません`; if (n.tech[k]) return '習得済みです'; if (t.era > n.era) return 'まだ早すぎます'; const c = this.policyLeft(i, k); if (c) return `この時代の研究があと${c}つ必要です`; n.tech[k] = 1; this.remod(i); if (i === this.s.me) this.note(`国の方針「${t.name}」を定めました`, { good: 1 }); return null; }
    eraUp(i) {
      const n = this.s.nat[i]; n.era++; const e = E.ERA[n.era], place = this.s.nat.filter((m, j) => j !== i && m.era >= n.era).length + 1; this.recalc(); this.mark(`${n.name}が${e.name}に入る`, { i, era: n.era, big: place === 1 || i === this.s.me ? 1 : 0 });
      if (i === this.s.me) { this.note(`${e.name}に入りました`, { good: 1, r: n.cap }); this.ev.push({ type: 'era', i, place }); } else { if (this.s.me >= 0 && this.known(this.s.me, i)) this.note(`${n.name}が${e.name}に入りました`, { r: n.cap }); if (e.culture !== undefined) { const l = E.CULTURE[e.culture], pr = this.type(i).cult[e.culture], pref = pr[this.rnd() * pr.length | 0]; this.choose(i, (l.find(c => c.k === pref) || l[0]).k); } }
    }
    pending(i) { const n = this.s.nat[i]; for (let e = 1; e <= n.era; e++) { const c = E.ERA[e].culture; if (c !== undefined && !n.cult[c]) return c; } return -1; }
    choose(i, k) { const c = this.pending(i); if (c < 0 || !E.CULTURE[c].some(x => x.k === k)) return; this.s.nat[i].cult[c] = k; this.recalc(); }

    // ---- 市場 ---------------------------------------------------------
    margin(i) { return .32 * Math.pow(.86, this.links(i)) / this.m(i, 'trade') * (1 + (1 - this.outlet(i))); }
    buyPrice(i, g) { return this.s.price[g] * this.s.nat[i].infl * (1 + this.margin(i)) * (1 + E.TRADE.TIGHT * this.tight(i, g)); } sellPrice(i, g) { return this.s.price[g] * this.s.nat[i].infl / (1 + this.margin(i) * 1.4); }
    deal(i, g, q) { // q>0 で買い、q<0 で売り。取引するほど相場が動く
      const n = this.s.nat[i]; if (!E.GOODS.includes(g) || !Number.isFinite(q) || !q) return '取引内容が正しくありません'; if (g === 'gold') return '金は取引できません'; if (!this.unlocked(i, g)) return this.lockWhy(i, g); if (this.outlet(i) < .02) return '交易路がすべて断たれ、世界の市場と取引できません'; if (q > 0) { if (this.tight(i, g) > .98) return '売ってくれる国がありません（禁輸か戦争）'; if (this.barred(i, g)) return '旧大陸の国と接触するまで手に入りません'; if (n.stock[g]+q > this.storeLimit(i)) return '保管上限を超えます'; const c = this.buyPrice(i, g) * q; if (n.stock.gold < c) return '金が足りません'; n.stock.gold -= c; n.stock[g] += q; } else { if (n.stock[g] < -q) return `${E.GOOD[g].name}が足りません`; n.stock.gold += this.sellPrice(i, g) * -q; n.stock[g] += q; }
      this.s.price[g] = clamp(this.s.price[g] * (1 + q * E.MARKET.IMPACT / this.s.nat.length), E.GOOD[g].price * .35, E.GOOD[g].price * 4); return null;
    }

    /* まとめて売買する。20ずつ相場を動かすので、分けて取引するのと同じ値になる。q が ±Infinity なら買える（売れる）だけ */
    bulk(i, g, q) { const n = this.s.nat[i], lim = n.lim || 600; let left = Math.abs(q), err = null, done = 0; while (left > 0) { let k = Math.min(20, left); if (q > 0) { if (q === Infinity) k = Math.min(k, Math.floor(n.stock.gold / this.buyPrice(i, g)), Math.floor(lim - n.stock[g])); } else k = Math.min(k, Math.floor(n.stock[g])); if (k < 1) { err = q > 0 ? '金か倉の空きが足りません' : `${E.GOOD[g].name}が足りません`; break; } err = this.deal(i, g, q > 0 ? k : -k); if (err) break; left -= k; done += k; } return done ? null : err; }
    /* まとめ売買の見込み { n: 数, gold: 動く金 }。実際には動かさない */
    quote(i, g, q) { const s = this.s, n = s.nat[i], p = s.price[g], a = n.stock[g], b = n.stock.gold; this.bulk(i, g, q); const o = { n: Math.round(Math.abs(n.stock[g] - a)), gold: Math.abs(n.stock.gold - b) }; s.price[g] = p; n.stock[g] = a; n.stock.gold = b; return o; }

    /* 収支（毎刻）：生産と消費に、維持の自動売買の平均を足したもの */
    flow(i) { const n = this.s.nat[i], o = { ...(n.net || {}) }; for (const k in n.mk || {}) o[k] = (o[k] || 0) + n.mk[k]; for (const k in n.lx || {}) o[k] = (o[k] || 0) - n.lx[k]; return o; }
    knowPrice(i) { return Math.round(E.KNOW_PRICE * (1 + .7 * this.s.nat[i].era) * this.s.nat[i].infl * (this.s.nat[i].kp || 1) * (1 + this.margin(i))); }
    knowLot(i) { return Math.round(E.KNOW_LOT * Math.pow(1 + this.s.nat[i].era, 1.3)); }
    buyKnow(i) { const c = this.knowPrice(i), n = this.s.nat[i]; if (n.stock.gold < c) return '金が足りません'; n.stock.gold -= c; this.addKnow(i, this.knowLot(i)); n.kp = (n.kp || 1) * E.KNOW_UP; return null; }
    // ---- 軍 -----------------------------------------------------------
    addArmy(i, r, u) { const a = { id: this.s.id++, own: i, r, path: [], go: 0, tot: 0, u: { ...none(), ...u }, mor: 1, bat: 0 }; a.pk = { ...a.u }; this.s.arm.push(a); return a; }
    arm(id) { return this.s.arm.find(a => a.id === id); }
    at(r) { return this.s.arm.filter(a => a.r === r); }
    canEnter(i, r) { const c = this.ctrl(r), o = this.s.reg[r].own; if (c < 0 || c === i || this.hos[i][c]) return true; const n = this.s.nat[i]; if (n.ally[c] || n.lord === c || this.s.nat[c].lord === i) return true; return o >= 0 && this.hos[i][o]; }
    stepCost(a, adj) { let sp = 1.15 + (sum(a.u) && a.u.cav / sum(a.u) > .6 ? .5 : 0) - (a.u.sie ? .2 : 0); sp *= (this.C(a.corps)?.speed || 1) * this.m(a.own, 'move') * (this.ctrl(adj.id) === a.own ? 1.15 : 1); return Math.max(3, adj.d / 15 * E.LAND[this.map.regs[adj.id].land].move * (adj.sea ? 1.5 : 1) * (this.map.march || 1) / sp); }
    path(a, to) {
      const d = { [a.r]: 0 }, p = {}, q = new Set([a.r]), own = a.own; while (q.size) { let x = -1; for (const k of q) if (x < 0 || d[k] < d[x]) x = k; q.delete(x); if (x === to) break; for (const e of this.map.regs[x].adj) { if (!this.cross(own, e)) continue; if (!this.canEnter(a.own, e.id)) continue; const c = d[x] + this.stepCost(a, e) + (e.id !== to && this.s.arm.some(o => o.r === e.id && o.own >= 0 && this.hos[a.own][o.own]) ? 25 : 0); if (d[e.id] === undefined || c < d[e.id]) { d[e.id] = c; p[e.id] = x; q.add(e.id); } } }
      if (d[to] === undefined) return null; const l = []; for (let x = to; x !== a.r; x = p[x]) l.unshift(x); return l;
    }
    march(id, to) {
      const a = this.arm(id); if (!a) return '部隊がありません'; if (!a.div) return this.marchOne(a, to); const l = this.mates(a); if (l.some(x => x.bat)) return '戦闘中です。退却させてください';
      const e = this.map.regs[a.r].adj[0], slow = e ? l.reduce((b, x) => this.stepCost(x, e) > this.stepCost(b, e) ? x : b) : a, er = this.marchOne(slow, to); if (!er) this.follow(slow); return er; // 道は一番遅い分隊に合わせて選ぶ
    }
    marchOne(a, to) { if (a.bat) return '戦闘中です。退却させてください'; if (a.r === to) { a.path = []; a.go = 0; return null; } const p = this.path(a, to); if (!p) { const c = this.ctrl(to); return c >= 0 && c !== a.own && !this.hos[a.own][c] ? '平時は他国の領土に入れません' : this.s.nat[a.own].era < 1 ? 'たどり着けません（海路は古代から）' : this.s.nat[a.own].era < 3 && this.map.regs[a.r].adj.length ? 'たどり着けません（大洋は火薬時代から）' : 'たどり着けません'; } if (a.path[0] !== p[0]) { a.go = 0; } a.path = p; a.tot = this.paceOf(a, this.map.regs[a.r].adj.find(e => e.id === p[0])); return null; }
    setRein(id, on) { const a = this.arm(id); if (!a) return '部隊がありません'; for (const x of this.mates(a)) x.norein = on ? 0 : 1; return null; }
    merge(r, i, corps, div) {
      const l = this.at(r).filter(a => a.own === i && !a.bat && !a.path.length && !a.gar && a.corps===corps && !a.ref && (a.div||0)===(div||0));
      if (l.length < 2) return '同じ地域に同系統の待機分隊が2つ必要です';
      for (const b of l.slice(1)) this.fuse(l[0], b);
      return null;
    }
    /* b の兵と装備を a に移す */
    fuse(a, b) {
        const x = sum(a.u), y = sum(b.u);
        a.mor = (a.mor*x + b.mor*y) / (x+y);
        if (a.xp || b.xp) a.xp = ((a.xp||0)*x + (b.xp||0)*y) / (x+y);
        a.pk ??= {...a.u};
        for (const k of E.ROLES) {
          a.pk[k] = (a.pk[k] ?? a.u[k]) + (b.pk?.[k] ?? b.u[k]);
          a.u[k] += b.u[k];
        }
        for (const [k,v] of Object.entries(b.kit || {})) {
          a.kit ??= {};
          a.kit[k] = (a.kit[k] || 0) + v; if (b.side?.[k]) this.asSide(a, k, true);
        }
        if (b.green > (a.green || 0)) a.green = b.green;
        this.drop(b);
    }
    split(id) {
      const a = this.arm(id);
      if (!a || a.bat || a.path.length || a.gar) return '待機中の分隊を選んでください';
      if (sum(a.u) < .2 - 1e-9) return '兵が少なすぎます';
      const u = none();
      for (const k of E.ROLES) u[k] = Math.floor(a.u[k]*5 + 1e-6)/10;
      if (!sum(u)) u[E.ROLES.find(k => a.u[k])] = .1;
      return this.detach(a.own,id,u);
    }
    disband(id) {
      const a = this.arm(id);
      if (!a || a.bat || a.gar) return '今は解散できません';
      const g = this.s.reg[a.r];
      if (g.own === a.own && g.occ < 0) {
        g.pop += this.draftPop(a.r, sum(a.u));
        this.returnKit(a);
      }
      this.drop(a);
      return null;
    }
    drop(a) { const i = this.s.arm.indexOf(a); if (i >= 0) this.s.arm.splice(i, 1); if (a.div) this.trimDiv(a.div); }
    foes(a, r) { return this.at(r).filter(o => o !== a && (a.own < 0 ? o.own >= 0 : o.own >= 0 ? this.hos[a.own][o.own] : true)); }
    terrain(b) { const L = E.LAND[this.map.regs[b.r].land], g = this.s.reg[b.r]; return L.def * (b.fort ? 1 + .16 * this.count(b.r, 'fort') * (g.own >= 0 ? this.m(g.own, 'fort') : 1) : 1); }
    sides(b) { return [b.a.map(x => this.arm(x)).filter(Boolean), b.d.map(x => this.arm(x)).filter(Boolean)]; }
    sidePow(l, o, land) { const vs = { u: none() }; for (const x of o) for (const k of E.ROLES) vs.u[k] += x.u[k]; return l.reduce((a, x) => a + this.strength(x, vs, land), 0); }
    /* 攻め手の勝率。戦いごとの運（luck）のばらつきを含めた見込みで、自動戦闘の結果と一致するよう合わせてある */
    odds(b) { const [a, d] = this.sides(b); return this.oddsOf(a, d, b); }
    oddsOf(a, d, b) {
      if (!a.length || !d.length) return a.length ? 1 : 0; const mor = l => Math.max(.02, l.reduce((s, x) => s + x.mor * sum(x.u), 0) / (l.reduce((s, x) => s + sum(x.u), 0) || 1) - .26); const ld = this.map.regs[b.r].land, q = this.sidePow(a, d, ld) * this.sideHp(a) * mor(a) / (this.sidePow(d, a, ld) * this.terrain(b) * this.sideHp(d) * this.cover(b, a, d) * mor(d) || 1), z = (Math.log(q) - .05) / .24; return clamp(1 / (1 + Math.exp(-1.7 * z)), .01, .99);
    }
    sideHp(l) { return l.reduce((s, x) => s + E.ROLES.reduce((q, k) => q + (x.u[k] ? x.u[k] * E.ROLE[k].hp * this.force(x, k) : 0), 0) * this.vet(x), 0); }
    engage(a) {
      const s = this.s; let b = this.s.bat.find(b => b.r === a.r); const f = this.foes(a, a.r); if (!f.length) return;
      if (a.bat || a.flee>0) return;
      if (b) { const A = this.sides(b)[0][0], D = this.sides(b)[1][0]; if (A && (A.own === a.own || (a.own >= 0 && D && D.own >= 0 ? this.hos[a.own][D.own] : D && D.own < 0))) b.a.push(a.id); else if (D && A && this.hos[a.own]?.[A.own]) b.d.push(a.id); else return; a.path = []; a.go = 0; a.bat = b.id; b.n0[b.a.includes(a.id)?0:1] += sum(a.u); return; }
      const c = this.ctrl(a.r), def = f.filter(x => !x.bat), friends = this.at(a.r).filter(x => x !== a && !x.bat && x.own >= 0 && (x.own === a.own || def.length && def.every(d => d.own < 0 ? false : this.hos[x.own][d.own])) && !x.path.length); if (!def.length) return;
      const atkIsHost = a.own >= 0 && (c === a.own || this.friendly(a.own, c)); const A = atkIsHost ? def : [a, ...friends], D = atkIsHost ? [a, ...friends] : def; for (const x of [...A, ...D]) { x.path = []; x.go = 0; }
      b = { id: this.s.id++, r: a.r, a: A.map(x => x.id), d: D.map(x => x.id), t: 0, born: s.t, luck: Math.exp((this.rnd() + this.rnd() + this.rnd() - 1.5) * .4), fort: D[0].own >= 0 && (this.s.reg[a.r].own === D[0].own) && this.s.reg[a.r].occ < 0, n0: [A.reduce((s, x) => s + sum(x.u), 0), D.reduce((s, x) => s + sum(x.u), 0)] }; this.s.bat.push(b); for (const x of [...A, ...D]) x.bat = b.id; this.s.stat.battles++;
      this.ev.push({ type: 'battle', b: b.id, mine: [...A, ...D].some(x => x.own === this.s.me) });
    }
    /* 強襲：守備隊のいる砦へ直接攻め込む。勝てば包囲を待たずに占領できる */
    assaultOdds(i, r) { const c = this.ctrl(r), l = this.at(r).filter(a => a.own === i && !a.bat && !a.path.length); if (c < 0 || !l.length) return 0; return this.oddsOf(l, [{ own: c, mor: 1, u: { ...none(), ...this.garrison(r) } }], { r, fort: this.s.reg[r].own === c }); }
    assault(i, r) {
      const c = this.ctrl(r); if (c < 0 || !this.hos[i][c]) return '敵の土地ではありません'; const l = this.at(r).filter(a => a.own === i && !a.bat && !a.path.length); if (!l.length) return '部隊を敵地に進めてください'; if (this.s.bat.some(b => b.r === r)) return '戦闘中です';
      if (this.foes(l[0], r).length) return '先に敵の野戦部隊を退けてください';
      const q = this.addArmy(c, r, this.garrison(r)); q.gar = 1; q.n0=sum(q.u); this.engage(l[0]); const b = this.s.bat.find(b => b.id === l[0].bat); if (!b) { this.drop(q); return '攻められません'; } b.assault = i; b.fort = this.s.reg[r].own === c; b.n0 = this.sides(b).map(side => side.reduce((v,a) => v + sum(a.u),0)); return null;
    }
    /* 指揮した戦いの結果を反映する。keep = [攻め手, 守り手] の兵種ごとの残存率 */
    settleBattle(id, win, keep) { const b = this.s.bat.find(x => x.id === id); if (!b) return; b.hold = false; this.remember(b); this.sides(b).forEach((l, i) => { for (const x of l) { for (const k of E.ROLES) x.u[k] *= keep[i].byArmy?.[x.id]?.[k] ?? keep[i][k]; x.mor = i === win ? Math.max(.5, x.mor * .9) : .3; } }); this.endBattle(b, win); }
    friendly(i, j) { if (i === j) return true; if (i < 0 || j < 0) return false; const n = this.s.nat[i]; return !!n.ally[j] || n.lord === j || this.s.nat[j].lord === i; }
    tickBattle(b) {
      const [A, D] = this.sides(b); if (!A.length || !D.length) return this.endBattle(b, A.length ? 0 : 1); b.t++; this.remember(b);
      const ld = this.map.regs[b.r].land, cv = this.cover(b, A, D), pa = this.sidePow(A, D, ld) * (b.luck || 1) * (.85 + this.rnd() * .3), pd = this.sidePow(D, A, ld) * this.terrain(b) * (.85 + this.rnd() * .3), hp = l => this.sideHp(l);
      const hit = (l, p) => { const f = clamp(.055 * p / (hp(l) || 1), 0, .4); for (const x of l) { for (const k of E.ROLES) x.u[k] = x.u[k] * (1 - f); x.mor = clamp(x.mor - f * 1.5 - .004, 0, 1); } }; hit(A, pd); hit(D, pa / cv);
      const mor = l => l.reduce((s, x) => s + x.mor * sum(x.u), 0) / (l.reduce((s, x) => s + sum(x.u), 0) || 1), ma = mor(A), md = mor(D), na = A.reduce((s, x) => s + sum(x.u), 0), nd = D.reduce((s, x) => s + sum(x.u), 0);
      if (ma < .28 || na < .6) this.endBattle(b, 1); else if (md < .28 || nd < .6) this.endBattle(b, 0);
    }
    /* win: 0 なら攻め手、1 なら守り手の勝ち */
    endBattle(b, win) {
      const S = this.sides(b), gars = S.map(l => l.some(x => x.gar)), W = S[win], L = S[1 - win], wo = W[0]?.own ?? -1, lo = L[0]?.own ?? -1; this.s.bat.splice(this.s.bat.indexOf(b), 1);
      // 鹵獲の計算用に、敗者が戦い始めに持っていた装備と攻城兵器を控える
      const before = L.map(x => ({ x, kit: { ...(x.kit || {}) }, sie: b.sie0?.[x.id] ?? x.u.sie }));
      // 損失は分隊別。全滅した分隊が歩兵1で復活しないようにする。
      for (const [sd, list] of S.entries()) for (const x of list) {
        x.bat = 0;
        if (x.gar) {
          this.s.reg[b.r].gar = this.gar(b.r)*clamp(sum(x.u)/(x.n0 || this.gar(b.r) || 1),0,1);
          this.drop(x);
          continue;
        }
        const best = E.ROLES.reduce((a,k) => x.u[a] >= x.u[k] ? a : k);
        const left = sum(x.u);
        for (const k of E.ROLES) x.u[k] = Math.round(x.u[k] * (sd === win ? 1 : .85) * E.MEN) / E.MEN;
        if (sd === win && !sum(x.u) && left > 0) x.u[best] = .1;
        this.trimGear(x);
        if (!sum(x.u)) { this.drop(x); continue; }
        if (sd === win) {
          x.mor = Math.min(1, x.mor + .15);
          x.xp = Math.min(E.SUPPLY.maxXP, (x.xp || 0) + 1);
        } else this.retreat(x);
      }
      if (wo >= 0 && lo >= 0) { const wr = this.warOf(wo, lo); if (wr) { const st = this.warStat(wr); st.bat++; st[wr.a.includes(wo) ? 'a' : 'd'].win++; S.forEach((l, sd) => { const own = sd === win ? wo : lo, foe = sd === win ? lo : wo, left = l.reduce((v, x) => v + (this.s.arm.includes(x) ? sum(x.u) : 0), 0); this.hurt(own, foe, gars[sd] ? b.n0[sd] - (this.gar(b.r) || 0) : b.n0[sd] - left, gars[sd] ? 'gar' : 'lost'); }); } }
      if (wo >= 0) this.salvage(b, wo, W, before);
      if (wo >= 0 && lo >= 0) { const w = this.warOf(wo, lo); if (w) { const v = clamp((b.n0[1 - win]) * .7, 2, 14); w.sc += w.a.includes(wo) ? v : -v; w.sc = clamp(w.sc, -40, 40); } }
      if (lo >= 0) this.s.nat[lo].ww = Math.min(60, this.s.nat[lo].ww + 2); if (wo >= 0) this.s.nat[wo].ww = Math.min(60, this.s.nat[wo].ww + .6);
      const me = this.s.me;
      if (me >= 0 && W.concat(L).some(a=>a.own===me)) {
        const won=W.some(a=>a.own===me);
        this.note(`${this.rname(b.r)}の戦いに${won?'勝利しました':'敗れました'}`,{good:won,bad:!won,r:b.r});
      } this.ev.push({ type: 'battleEnd', r: b.r, wo, lo });
      if (b.assault !== undefined && win === 0) return this.capture(b.r, b.assault); if (b.assault !== undefined) this.s.reg[b.r].siege = null;
      const g = this.s.reg[b.r]; if (lo < 0 && wo >= 0 && g.own < 0) this.claim(b.r, wo);
    }
    /* 戦いに加わった時点の攻城兵器の数を控える */
    remember(b) { b.sie0 ??= {}; for (const x of this.sides(b).flat()) b.sie0[x.id] ??= x.u.sie; }
    /* 鹵獲: 敗者が失った装備の半分と攻城兵器の3割が勝者に渡る。端数は確率で切り上げる */
    salvage(b, wo, winners, before) {
      const n = this.s.nat[wo], got = {}; let sie = 0;
      const round = v => Math.floor(v + this.rnd());
      for (const { x, kit, sie: s0 } of before) {
        const gone = !this.s.arm.includes(x);
        for (const k in kit) { const lost = kit[k] - (gone ? 0 : x.kit?.[k] || 0); if (lost > 0) got[k] = (got[k] || 0) + lost * .5; }
        sie += Math.max(0, s0 - (gone ? 0 : x.u.sie)) * .3;
      }
      const list = [];
      for (const k in got) { const v = round(got[k]); if (v > 0) { n.depot[k] = (n.depot[k] || 0) + v; list.push(`${E.GEAR[k].name}${v * E.MEN}人分`); } }
      const to = winners.filter(a => !a.gar && this.s.arm.includes(a)).sort((a, c) => sum(c.u) - sum(a.u))[0];
      const num = n.era >= 1 && to ? round(sie) : 0;
      if (num > 0) { to.u.sie = r1(to.u.sie + num); to.pk ??= { ...to.u }; to.pk.sie = Math.max(to.pk.sie || 0, to.u.sie); list.push(`攻城兵器${num * E.MEN}名分`); }
      this.lastSalvage = list.length ? { i: wo, list } : null;
      if (list.length && wo === this.s.me) this.note(`鹵獲しました：${list.join('、')}`, { good: 1, r: b.r });
      return { gear: got, sie: num };
    }
    claim(r, i) { const g = this.s.reg[r], touch = this.map.regs[r].adj.some(a => this.s.reg[a.id].own === i); if (!touch) { g.wild = 0; return; } g.pop += 1; this.take(r, i, .28, 55); if (i === this.s.me) this.note(`${this.rname(r)}の民を従えました。しばらくは不満が高いままです`, { good: 1, r }); }
    retreat(x) { if (!sum(x.u) || x.own < 0) return this.drop(x); x.mor = Math.max(.15, x.mor); x.path = []; x.go = 0; const l = this.map.regs[x.r].adj.filter(a => this.cross(x.own, a) && (this.friendly(x.own, this.ctrl(a.id)) || this.ctrl(a.id) < 0) && !this.foes(x, a.id).length).sort((a, b) => (this.ctrl(b.id) === x.own) - (this.ctrl(a.id) === x.own) || a.d - b.d); if (!l.length) return this.drop(x); x.r = l[0].id; x.flee = 10; }
    flee(id) { const a = this.arm(id); if (!a || !a.bat) return '戦闘中ではありません'; const b = this.s.bat.find(b => b.id === a.bat); if (b.t < 5) return '交戦直後は退却できません'; this.endBattle(b, b.a.includes(id) ? 1 : 0); return null; }
    /* 未開地に兵が入ると、土着の民が立ち向かう */
    rouse(r) { const g = this.s.reg[r]; if (g.own < 0 && g.wild > 0 && !this.s.arm.some(x => x.r === r && x.own < 0)) { const w = this.addArmy(-1, r, { inf: g.wild, rng: Math.floor(g.wild / 2) }); g.wild = 0; w.own = -1; } }
    tickArmy(a) {
      if (a.path.length || a.flee > 0) a.dig = 0; else if (!a.bat && (a.dig || 0) < 1 && this.digLevel(a.own)) a.dig = Math.min(1, (a.dig || 0) + 1 / E.DIG.TIME);
      if (this.s.nat[a.own].unpaid >= .2 && !a.bat && this.tickPay(a)) return;
      if (a.bat) return; if (a.flee > 0) a.flee--; const dp = this.depth(a), n = this.s.nat[a.own], hc = this.ctrl(a.r); if (hc >= 0 && hc !== a.own && this.hos[a.own][hc] && this.rnd() < E.WAR.ATTR * Math.sqrt(sum(a.u))) { const k = E.ROLES.filter(k => a.u[k] > 0).sort((x, y) => a.u[y] - a.u[x])[0]; if (k) { this.hurt(a.own, hc, Math.min(1, a.u[k])); a.u[k] = r1(Math.max(0, a.u[k] - 1)); this.trimGear(a); } if (!sum(a.u)) return this.drop(a); } a.mor = clamp(a.mor + (dp === 0 ? .02 : dp === 1 ? .005 : -.004 * (dp - 1)), .3, 1); if (dp >= 2 && this.rnd() < .0035 * (dp - 1) * Math.sqrt(sum(a.u))) { const k = E.ROLES.filter(k => a.u[k] > 0).sort((x, y) => a.u[y] - a.u[x])[0]; if (k) { a.u[k] = r1(Math.max(0, a.u[k] - 1)); this.trimGear(a); } if (!sum(a.u)) return this.drop(a); } if (n.hungry > 12 && this.rnd() < .04) { const k = E.ROLES.find(k => a.u[k] > 0); if (k) { a.u[k] = r1(Math.max(0, a.u[k] - 1)); this.trimGear(a); } if (!sum(a.u)) return this.drop(a); }
      if (a.div && a.path.length) { // 師団は先頭の分隊がまとめて進める
        if (this.lead(a) !== a) return; const l = this.mates(a), to = a.path[0], e = this.map.regs[a.r].adj.find(x => x.id === to); if (!e || !this.canEnter(a.own, to)) { for (const x of l) { x.path = []; x.go = 0; } return; }
        a.tot = this.paceOf(a, e); a.go++; const come = a.go >= a.tot; if (come) { a.go = 0; a.path.shift(); } this.follow(a); if (!come) return; for (const x of l) x.r = to; this.rouse(to); for (const x of l) if (!x.bat) this.engage(x); return;
      }
      if (a.path.length) { const to = a.path[0], e = this.map.regs[a.r].adj.find(x => x.id === to); if (!this.canEnter(a.own, to)) { a.path = []; a.go = 0; return; } a.tot = this.stepCost(a, e); if (++a.go >= a.tot) { a.r = to; a.go = 0; a.path.shift(); this.rouse(to); this.engage(a); } return; }
      if (this.foes(a, a.r).length && !a.flee) this.engage(a);
    }
    capture(r, by) { const g = this.s.reg[r]; g.siege = null; g.f = g.f.filter(f => !f.b); this.refit(r); g.rq = []; const was = this.ctrl(r); if (this.friendly(g.own, by) || !this.hos[by][g.own]) { /* 味方か、戦っていない国の土地なら持ち主に戻す */ g.occ = -1; g.gar = this.garMax(r) * .3; if (g.own === this.s.me || by === this.s.me) this.note(this.friendly(g.own, by) ? `${this.rname(r)}を奪い返しました` : `${this.s.nat[by].name}が${this.rname(r)}を占領から解放し、${this.s.nat[g.own].name}に戻りました`, { good: 1, r }); } else { { const wr = this.warOf(by, was); if (wr) { const st = this.warStat(wr); st[wr.a.includes(by) ? 'a' : 'd'].regs++; st.caps.push({ e: this.s.e, r, by, own: g.own }); } if (this.s.nat[g.own].cap === r) this.mark(`${this.s.nat[g.own].name}の首都${this.rname(r)}が${this.s.nat[by].name}に占領される`, { r, big: 1 }); } g.occ = by; g.ctl *= .5; g.gar = this.garMax(r) * .5; const lt = this.loot(r), kn = this.learnFrom(by, r); this.give(by, lt); if (kn) this.addKnow(by, kn); g.pop *= .94; this.fitPop(r); this.s.stat.taken++; this.supply(); if (by === this.s.me) this.note(`${this.rname(r)}を占領しました（戦利品 金${lt.gold}・食料${lt.food}）`, { good: 1, r }); if (was === this.s.me || g.own === this.s.me) this.note(`${this.rname(r)}が${this.s.nat[by].name}に占領されました`, { bad: 1, r }); } this.ev.push({ type: 'land', r }); }

    // ---- 外交 ---------------------------------------------------------
    rel(i, j, d) { if (i === j) return; const a = this.s.nat[i], b = this.s.nat[j]; a.rel[j] = b.rel[i] = clamp(a.rel[j] + d, -100, 100); }
    relWord(v) { return REL_WORD(v); }
    warOf(i, j) { return this.s.war.find(w => (w.a.includes(i) && w.d.includes(j)) || (w.d.includes(i) && w.a.includes(j))); }
    inWar(i) { return this.s.war.some(w => w.a.includes(i) || w.d.includes(i)); }
    /* 申し出への評価。0以上なら受諾。理由の内訳も返すので、画面でそのまま見せられる */
    judge(from, to, type, o = {}) {
      const s = this.s, a = s.nat[from], b = s.nat[to], w = [], add = (t, v) => { v = Math.round(v); if (v) w.push([t, v]); }, ai = this.type(to), ratio = this.side(from) / (this.side(to) + 1);
      add('友好度', b.rel[from] * .6); add('あなたの信用'.replace('あなた', a.name), (a.trust - 60) * .4);
      if (type === 'trade') { const o = this.route(from, to); add('互いの利益', 12 * ai.gold); if (this.inWar(to)) add('戦時中', -4); if (o.ok) add('交易路の良さ', (o.q - .95) * 14); else add('交易路がない', -30); add('ほしい品がある', Math.min(8, 3 * this.match(to, from).length)); }
      if (type === 'con') { w.length = 0; add('友好度', b.rel[from] * .25); add('信用', (a.trust - 60) * .3); this.judgeCon(from, to, o, add); }
      if (type === 'nap') { add('戦力差', clamp((ratio - 1) * 14, -18, 22)); add('国の気質', (1 - ai.war) * 20); add('慎重さ', -4); }
      if (type === 'ally') { add('同盟の重み', -30); add('付き合いの長さ', Math.min(16, this.bond(from, to) / 25)); const foe = s.nat.findIndex((n, k) => k !== from && k !== to && !n.dead && b.rel[k] < -25 && a.rel[k] < 0); if (foe >= 0) add(`共通の敵${s.nat[foe].name}`, 16); add('頼もしさ', clamp((ratio - .7) * 12, -10, 12)); if (Object.keys(b.ally).length >= 2) add('同盟の空きがない', -60); if (this.inWar(from)) add('戦争に巻き込まれる', -20); }
      if (type === 'vassal') { add('独立心', -92); add('戦力差', clamp((ratio - 1) * 15, -60, 75)); add('国の小ささ', clamp((5 - this.regsOf[to].length) * 6, -60, 24)); if (b.ally && Object.keys(b.ally).length) add('同盟国の存在', -25); }
      if (type === 'peace') { const wr = this.warOf(from, to), sc = this.warScore(wr, from), cost = this.demandCost(wr, from, o); w.length = 0; add('戦況', sc); add('求める条件', -cost); if (wr.goal && wr.a[0] === from && this.goalOnly(wr.goal, o)) add('戦争の目的どおり', E.GOAL.DONE); add('厭戦', clamp((s.t - wr.t) / 22, 0, 28)); add('国の気質', (1 - ai.war) * 8); if (this.s.war.filter(x => x.a.includes(to) || x.d.includes(to)).length > 1) add('他の戦線', 8); if (this.regsOf[to].every(r => s.reg[r].occ >= 0)) add('全土を占領', this.regsOf[to].length <= 2 ? 60 : 12); }
      return { v: w.reduce((x, y) => x + y[1], 0), why: w };
    }
    warScore(w, i) { if (!w) return 0; const A = w.a[0], D = w.d[0]; const val = r => 4 + this.s.reg[r].pop * .4 + (this.s.nat[this.s.reg[r].own].cap === r ? 8 : 0), part = (def, atk) => { let t = 0, o = 0; for (const r of this.regsOf[def]) { t += val(r); if (atk.includes(this.s.reg[r].occ)) o += val(r); } return t ? o / t : 1; }; const x = part(D, w.a) * 110 - part(A, w.d) * 100 + w.sc * .6; return Math.round(clamp(w.a.includes(i) ? x : -x, -100, 100)); }
    /* 要求: regs=割譲させる地域, gold=賠償金。相手側の総資産に対する割合で重さを測る */
    demandCost(w, i, o) { const en = w.a.includes(i) ? w.d[0] : w.a[0]; let c = 0; const tot = this.regsOf[en].length || 1, k = t => !w.goal || w.a[0] !== i ? 1 : w.goal === t ? E.GOAL.IN : E.GOAL.OUT; for (const r of o.regs || []) c += (16 + 56 / Math.max(3, tot) + (this.s.nat[en].cap === r ? 14 : 0)) * k('land'); c += (o.gold || 0) / 12 * k('gold'); if (o.vassal) c += (58 + tot * 3) * k('vassal'); if (o.open) c += 34 * k('open'); if (o.give) c -= o.give.length * 22; return Math.round(c); }
    /* 要求のうち、宣戦の目的を超えるものの数 */
    goalOver(k, o) { return ['land', 'gold', 'vassal', 'open'].filter(t => t !== k && (t === 'land' ? o.regs?.length > 0 : !!o[t])).length; }
    goalOnly(k, o) { return (k === 'land' ? o.regs?.length > 0 : !!o[k]) && !this.goalOver(k, o); }
    has2(i, j, k) { return !!this.s.nat[i][k][j]; }
    propose(from, to, type, o) { // 申し出を送る。相手が自国なら返事待ちに入れる
      const e = this.dipError(from, to, type) || (type === 'con' ? this.conError(from, to, o) : null); if (e) return e; if (to === this.s.me) { if (!this.s.offer.some(x => x.from === from && x.type === type)) { this.s.offer.push({ id: this.s.id++, from, type, o, until: this.s.t + 60 }); this.ev.push({ type: 'offer' }); } return null; }
      const j = this.judge(from, to, type, o); if (j.v < 0) { if (from === this.s.me) this.s.nat[from].cool = { ...(this.s.nat[from].cool || {}), [to + type]: this.s.t + 30 }; return `${this.s.nat[to].name}は断りました（${j.why.filter(x => x[1] < 0).sort((a, b) => a[1] - b[1])[0]?.[0] || '利がない'}）`; }
      this.accept(from, to, type, o); return null;
    }
    dipError(i, j, type) {
      const a = this.s.nat[i], b = this.s.nat[j]; if (b.dead || a.dead) return '滅んだ国です'; if (!this.known(i, j) && type !== 'peace') return 'まだ接触がありません'; const war = this.hos[i][j]; if (type === 'peace') return war ? (this.leads(i, j) ? null : '盟主どうしで決める戦争です') : '戦争中ではありません'; if (war) return '戦争中です'; if (a.lord === j || b.lord === i) return type === 'war' && a.lord === j ? null : '主従の関係です'; const c = a.cool?.[j + type]; if (c > this.s.t) return `あと${this.yrs(c - this.s.t, 1)}待ちましょう`;
      if (type === 'trade') { if (a.trade[j]) return '締結済みです'; if (Object.keys(a.trade).length >= 2 + a.era) return '通商相手は' + (2 + a.era) + 'か国までです'; } if (type === 'nap' && a.nap[j] > this.s.t + 100) return '締結済みです'; if (type === 'ally') { if (a.ally[j]) return '締結済みです'; if (this.bond(i, j) < 150) return `付き合いが浅い（条約をあと${this.yrs(150 - this.bond(i, j), 1)}続ける）`; if (a.lord >= 0 || b.lord >= 0) return '属国は同盟を結べません'; if (Object.keys(a.ally).length >= 2) return '同盟は2か国までです'; } if (type === 'vassal') { if (a.lord >= 0) return '属国にはできない要求です'; if (b.lord >= 0) return '他国の属国です'; if (this.inWar(j)) return '交戦中の国は属国にできません'; }
      if (type === 'war') { if (a.truce[j] > this.s.t) return `停戦中です（残り${this.yrs(a.truce[j] - this.s.t, 1)}）`; if (a.lord >= 0 && a.lord !== j) return '属国は宣戦できません'; } return null;
    }
    leads(i, j) { const w = this.warOf(i, j); return w && (w.a[0] === i || w.d[0] === i) && (w.a[0] === j || w.d[0] === j); }
    accept(from, to, type, o = {}) {
      const a = this.s.nat[from], b = this.s.nat[to], me = this.s.me, tell = t => { if (from === me || to === me) this.note(t, { good: 1 }); };
      if ((type === 'trade' || type === 'nap') && a.since[to] === undefined) a.since[to] = b.since[from] = this.s.t;
      if (type === 'trade') { a.trade[to] = b.trade[from] = 1; this.rel(from, to, 8); tell(`${a.name}と${b.name}が通商条約を結びました`); }
      if (type === 'nap') { a.nap[to] = b.nap[from] = this.s.t + 500; this.rel(from, to, 6); tell(`${a.name}と${b.name}が不可侵条約を結びました（${this.yrs(500, 1)}）`); }
      if (type === 'ally') { a.ally[to] = b.ally[from] = 1; this.rel(from, to, 15); this.note(`${a.name}と${b.name}が同盟を結びました`, { good: from === me || to === me }); }
      if (type === 'vassal') { b.lord = from; b.ally = {}; for (const n of this.s.nat) delete n.ally[to]; this.rel(from, to, 10); this.note(`${b.name}が${a.name}の属国になりました`, { good: from === me, bad: to === me, r: b.cap }); for (const w of [...this.s.war]) { if (w.a.includes(to)) this.leave(w, to); if (w.d.includes(to)) this.leave(w, to); } }
      if (type === 'con') { const c = this.signCon(from, to, o), k = this.s.nat; tell(`${k[c.a].name}が${k[c.b].name}へ${E.GOOD[c.g].name}を売る契約を結びました（${this.yrs(E.TRADE.CON.TIME)}）`); }
      if (type === 'peace') this.peace(from, to, o); this.recalc(); this.s.offer = this.s.offer.filter(x => !(x.from === from && x.type === type) && !(type !== 'trade' && type !== 'nap' && x.type === 'peace' && !this.hos[x.from][me]));
    }
    leave(w, i) { for (const x of w.a.includes(i) ? w.d : w.a) this.s.nat[i].truce[x] = this.s.nat[x].truce[i] = Math.max(this.s.nat[i].truce[x] || 0, this.s.t + 160); if (w.a.filter(x => x !== i).length === 0 || w.d.filter(x => x !== i).length === 0) this.closeWar(w, 'leave'); w.a = w.a.filter(x => x !== i); w.d = w.d.filter(x => x !== i); if (!w.a.length || !w.d.length) this.s.war.splice(this.s.war.indexOf(w), 1); this.s.reg.forEach(g => { if (g.occ === i || (g.own === i && g.occ >= 0)) g.occ = -1; }); this.recalc(); this.tidy(); }
    reply(id, yes) { const s = this.s, o = s.offer.find(x => x.id === id); if (!o) return 'この申し出は終わりました'; s.offer = s.offer.filter(x => x !== o); if (!yes) { this.rel(o.from, s.me, -4); s.nat[o.from].cool = { ...(s.nat[o.from].cool || {}), [s.me + o.type]: s.t + 160 }; return null; } const e = this.dipError(o.from, s.me, o.type) || (o.type === 'con' ? this.conError(o.from, s.me, o.o) : null); if (e) return e; this.accept(o.from, s.me, o.type, o.o); return null; }
    cancel(i, j, k) { const a = this.s.nat[i], b = this.s.nat[j]; if (k === 'lord') { const free = b.lord === i; if (free) b.lord = -1; else a.lord = -1; if (!free) this.rel(i, j, -25); a.truce[j] = b.truce[i] = Math.max(a.truce[j] || 0, this.s.t + 160); // 自由にした側・抜けた側とも、すぐには攻め合わない
      this.recalc(); return null; } if (k === 'trade') for (const x of [a, b]) { const y = x === a ? j : i; if (x.open?.to === y && x.open.until > this.s.t) { if (x === a) return `講和の約束で、あと${this.yrs(x.open.until - this.s.t, 1)}は破棄できません`; delete x.open; } } if (k === 'trade') for (const c of [...this.s.con]) if (c.a === i && c.b === j || c.a === j && c.b === i) this.failCon(c, i); delete a[k][j]; delete b[k][i]; this.rel(i, j, k === 'ally' ? -20 : -12); a.trust = Math.max(0, a.trust - (k === 'trade' ? 2 : 10)); return null; }
    declare(i, j, goal) {
      const e = this.dipError(i, j, 'war'); if (e) return e; const s = this.s, a = s.nat[i], b = s.nat[j], me = s.me; let sin = 0;
      if (a.nap[j] > s.t) { sin += 30; delete a.nap[j]; delete b.nap[i]; } if (a.ally[j]) { sin += 40; delete a.ally[j]; delete b.ally[i]; } if (a.trade[j]) { delete a.trade[j]; delete b.trade[i]; sin += 4; } if (a.lord === j) { a.lord = -1; sin += 10; }
      a.trust = Math.max(0, a.trust - sin); this.rel(i, j, -70); s.nat.forEach((n, k) => { if (k !== i && k !== j && !n.dead) this.rel(i, k, -(sin / 4 + (n.rel[j] > 25 ? 8 : 2))); });
      delete a.emb[j]; delete b.emb[i]; if (a.open?.to === j) delete a.open; if (b.open?.to === i) delete b.open; const w = { id: s.id++, a: [i], d: [j], t: s.t, sc: 0, goal: E.GOAL.K[goal] ? goal : 'land' }; for (const k of this.vassals(i)) { w.a.push(k); delete s.nat[k].ally[j]; delete b.ally[k]; } const help = new Set([...Object.keys(b.ally).map(Number), ...this.vassals(j), ...(b.lord >= 0 ? [b.lord] : [])]);
      s.war.push(w); this.recalc(); if (w.a.includes(me) || w.d.includes(me)) this.ev.push({ type: 'war', by: i }); this.warStat(w); this.mark(`${a.name}が${b.name}に宣戦`, { r: b.cap, war: 1, big: i === me || j === me ? 1 : 0 }); this.note(`${this.nname(i)}が${this.nname(j)}に宣戦しました（目的：${E.GOAL.K[w.goal].name}）`, { bad: j === me, r: b.cap });
      for (const k of help) { if (k === i || w.a.includes(k) || s.nat[k].dead) continue; if (k === me && b.lord !== me) { s.offer.push({ id: s.id++, from: j, type: 'call', o: { war: w.id, side: 'd' }, until: s.t + 40 }); this.ev.push({ type: 'offer' }); } else this.join(w, k, 'd'); }
      for (const k of Object.keys(a.ally).map(Number)) { if (w.d.includes(k) || s.nat[k].dead) continue; if (k === me) { s.offer.push({ id: s.id++, from: i, type: 'call', o: { war: w.id, side: 'a' }, until: s.t + 40 }); this.ev.push({ type: 'offer' }); } else if (s.nat[k].rel[i] > 35 && s.nat[k].rel[j] < 30 && !(s.nat[k].nap[j] > s.t) && !s.nat[k].ally[j]) this.join(w, k, 'a'); }
      this.tidy(); return null;
    }
    join(w, k, side) { if (w.a.includes(k) || w.d.includes(k)) return; const o = side === 'a' ? w.d : w.a; for (const x of o) { const a = this.s.nat[k], b = this.s.nat[x]; delete a.ally[x]; delete b.ally[k]; delete a.nap[x]; delete b.nap[k]; delete a.trade[x]; delete b.trade[k]; delete a.emb[x]; delete b.emb[k]; if (a.lord === x) a.lord = -1; if (b.lord === k) b.lord = -1; this.rel(k, x, -40); } w[side].push(k); for (const v of this.vassals(k)) if (!o.includes(v)) w[side].includes(v) || w[side].push(v); this.recalc(); if (k === this.s.me || w.a.includes(this.s.me) || w.d.includes(this.s.me)) this.note(`${this.s.nat[k].name}が${this.s.nat[w[side][0]].name}側で参戦しました`, { r: this.s.nat[k].cap }); }
    answerCall(id, yes) { const s = this.s, o = s.offer.find(x => x.id === id); if (!o) return 'この申し出は終わりました'; s.offer = s.offer.filter(x => x !== o); const w = s.war.find(w => w.id === o.o.war); if (!w) return '戦争はもう終わっています'; if (yes) { this.join(w, s.me, o.o.side); this.rel(s.me, o.from, 15); } else { this.rel(s.me, o.from, -35); s.nat[s.me].trust = Math.max(0, s.nat[s.me].trust - 15); delete s.nat[s.me].ally[o.from]; delete s.nat[o.from].ally[s.me]; this.note(`${s.nat[o.from].name}との同盟は破棄されました`, { bad: 1 }); } return null; }
    peace(i, j, o = {}) { // i が j に出した条件。regs は i 側へ、give は j 側へ渡る
      const s = this.s, w = this.warOf(i, j); if (!w) return; this.closeWar(w, 'peace', { by: i, regs: (o.regs || []).slice(), give: (o.give || []).slice(), gold: o.gold || 0, vassal: o.vassal ? j : -1, open: o.open ? 1 : 0 }); const iA = w.a.includes(i), mine = iA ? w.a : w.d, theirs = iA ? w.d : w.a; let n = 0;
      for (const r of o.regs || []) { const g = s.reg[r]; if (!theirs.includes(g.own)) continue; const to = mine.includes(g.occ) ? g.occ : i; const old = g.own; this.take(r, to, .25, 65); n++; s.nat[to].threat += 6; s.nat.forEach((x, k) => { if (k !== to && k !== old && !x.dead) this.rel(to, k, -3); }); } for (const r of o.give || []) { const g = s.reg[r]; if (mine.includes(g.own)) { const to = theirs.includes(g.occ) ? g.occ : j; this.take(r, to, .25, 65); s.nat[to].threat += 6; } }
      const extra = w.goal && w.a[0] === i ? this.goalOver(w.goal, o) : 0; if (extra) { s.nat[i].threat += E.GOAL.THREAT * extra; s.nat.forEach((x, k) => { if (k !== i && k !== j && !x.dead) this.rel(i, k, -E.GOAL.REL * extra); }); if (i === s.me) this.note('宣戦の目的を超える要求をしたため、周りの国に警戒されています', { bad: 1 }); }
      const bend = o.vassal && w.a[0] === (iA ? i : j) && w.d[0] === (iA ? j : i) && !s.nat[j].dead && s.nat[i].lord < 0;
      if (o.gold) { const q = Math.min(o.gold, Math.max(0, s.nat[j].stock.gold)); s.nat[j].stock.gold -= q; s.nat[i].stock.gold += q; }
      s.war.splice(s.war.indexOf(w), 1); for (const a of w.a) for (const d of w.d) { s.nat[a].truce[d] = s.nat[d].truce[a] = s.t + 320; this.rel(a, d, 25); }
      if (o.open && !s.nat[j].dead && !s.nat[i].dead) { s.nat[i].trade[j] = s.nat[j].trade[i] = 1; s.nat[i].since[j] ??= s.t; s.nat[j].since[i] ??= s.t; s.nat[j].open = { to: i, until: s.t + E.GOAL.OPEN }; delete s.nat[j].emb[i]; if (i === s.me || j === s.me) this.note(`${s.nat[j].name}は${s.nat[i].name}と通商条約を結ばされました`, { good: i === s.me, bad: j === s.me }); }
      for (const g of s.reg) if (g.occ >= 0 && g.own >= 0 && ((w.a.includes(g.occ) && w.d.includes(g.own)) || (w.d.includes(g.occ) && w.a.includes(g.own)))) { g.occ = -1; g.siege = null; } this.recalc();
      if (bend && this.regsOf[j].length) { const b = s.nat[j]; for (const v of this.vassals(j)) s.nat[v].lord = -1; for (const n of s.nat) delete n.ally[j]; b.ally = {}; b.lord = i; b.rel[i] = s.nat[i].rel[j] = Math.max(-15, s.nat[i].rel[j]); s.nat[i].threat += 8; this.note(`${b.name}が${s.nat[i].name}の属国になりました`, { good: i === s.me, bad: j === s.me, r: b.cap }); for (const x of [...s.war]) if (x.a.includes(j) || x.d.includes(j)) this.leave(x, j); this.recalc(); }
      if (w.a.concat(w.d).includes(s.me) || n) this.note(`${s.nat[i].name}と${s.nat[j].name}が講和しました${n ? `（${n}地域が割譲）` : ''}`, { r: s.nat[j].cap }); this.checkDead(); this.tidy();
    }
    /* 講和や参戦のあと、居場所のなくなった部隊と戦闘を整理する */
    tidy() {
      const s = this.s; for (const b of [...s.bat]) { const [A, D] = this.sides(b); if (A.length && D.length && (A[0].own < 0 || D[0].own < 0 || this.hos[A[0].own][D[0].own])) continue; for (const x of [...A, ...D]) { x.bat = 0; for (const k of E.ROLES) x.u[k] = Math.round(x.u[k]); this.trimGear(x); if (x.gar) this.drop(x); } s.bat.splice(s.bat.indexOf(b), 1); } s.arm = s.arm.filter(a => sum(a.u) > 0);
      for (const a of s.arm) if (a.own >= 0 && !this.canEnter(a.own, a.r)) { a.path = []; a.go = 0; const l = this.regsOf[a.own].filter(r => s.reg[r].occ < 0).sort((x, y) => this.rdist(x, a.r) - this.rdist(y, a.r)); if (l.length) a.r = l[0]; else a.r = s.nat[a.own].cap; }
      for (const g of s.reg) if (g.occ >= 0 && g.own >= 0 && !this.hos[g.occ][g.own]) { g.occ = -1; g.siege = null; }
      for (const g of s.reg) if (g.siege && !this.hos[g.siege.by]?.[g.occ >= 0 ? g.occ : g.own]) g.siege = null;
    }
    checkDead() {
      const s = this.s; s.nat.forEach((n, i) => { if (n.dead) return; if (!this.regsOf[i].length) { n.dead = true; n.lord = -1; n.ally = {}; n.nap = {}; n.trade = {}; n.truce = {}; n.since = {}; n.expo = { stage: 0, left: 0, on: 0 }; n.vote = 0; s.arm = s.arm.filter(a => a.own !== i); s.reg.forEach(g => { if (g.occ === i) g.occ = -1; if (g.set?.by === i) g.set = null; }); for (const m of s.nat) { if (m.lord === i) m.lord = -1; for (const k of ['ally', 'nap', 'trade', 'truce', 'since']) delete m[k][i]; } for (const w of [...s.war]) if (w.a.includes(i) || w.d.includes(i)) { const lead = w.a[0] === i || w.d[0] === i; if (lead) { const other = w.a.includes(i) ? w.a : w.d; if (other.length > 1) { w.a = w.a.filter(x => x !== i); w.d = w.d.filter(x => x !== i); } else { this.closeWar(w, 'dead'); s.war.splice(s.war.indexOf(w), 1); } } else { w.a = w.a.filter(x => x !== i); w.d = w.d.filter(x => x !== i); } } this.note(`${n.name}は滅亡しました`, { bad: i === s.me }); this.recalc(); this.tidy(); } else if (s.reg[n.cap].own !== i) n.cap = [...this.regsOf[i]].sort((a, b) => s.reg[b].pop - s.reg[a].pop)[0]; });
    }

    // ---- 1刻 ----------------------------------------------------------
    tick() {
      const s = this.s; if (s.over) return; this.routes(); s.t++; s.acc = (s.acc || 0) + (this.slow() ? .25 : 1); const econ = s.acc >= 1 - 1e-9; if (econ) { s.acc -= 1; s.e = (s.e || 0) + 1; }
      if (econ) this.mark_('other'); if (econ) { for (let i = 0; i < s.nat.length; i++) if (!s.nat[i].dead) { this.tickNation(i); if (s.over) return; }
        for (let r = 0; r < s.reg.length; r++) this.tickRegion(r); this.tickDeals(); this.mark_('trade'); }
      for (const a of [...s.arm]) if (a.own >= 0 && s.arm.includes(a)) this.tickArmy(a); if (s.div.length) this.tickDivs(); for (const b of [...s.bat]) if (!b.hold && b.born !== s.t) this.tickBattle(b); for (let r = 0; r < s.reg.length; r++) if (s.war.length) this.tickSiege(r);
      if (econ) for (const g of E.GOODS) s.price[g] += (E.GOOD[g].price - s.price[g]) * E.MARKET.DRIFT;
      s.offer = s.offer.filter(o => { if (o.until > s.t) return true; if (o.type === 'call') { s.offer = s.offer.filter(x => x !== o); this.rel(s.me, o.from, -20); } return false; });
      if (s.t % 6 === 0) for (let i = 0; i < s.nat.length; i++) if (i !== s.me && !s.nat[i].dead) G.empireAI(this, i);
      if (econ) this.tickEvent();
      if (econ) this.record(); if (s.t % 12 === 0) this.warTick(); if (econ && s.e % 10 === 0) this.checkEnd();
    }
    tickNation(i) {
      const mine = i === this.s.me; if (mine) this.mark_('trade'); const n = this.s.nat[i], o = n.net = this.income(i, 1), d = i === this.s.me ? 1 : E.DIFF[this.s.diff].ai; this.addKnow(i, o.know * d); if (this.s.over) return; for (const k in o) if (k !== 'know') n.stock[k] = k === 'gold' ? n.stock[k] + (o[k] > 0 ? o[k] * d : o[k]) : Math.max(0, n.stock[k] + (o[k] > 0 ? o[k] * d : o[k]));
      if (mine) this.mark_('flow'); this.tickMarket(i); if (mine) this.mark_('trade');
      this.tickForge(i); this.tickTpl(i); this.autoKit(i); if (mine) this.mark_('gear'); this.luxUse(i); if (mine) this.mark_('lux'); this.reinforce(i); n.hungry = n.stock.food <= 0 && o.food < 0 ? n.hungry + 1 : 0; if (n.hungry === 1 && i === this.s.me) this.note('食料が尽きました。人口と兵が減っていきます', { bad: 1 });
      const lim = this.storeLimit(i); for (const g of E.GOODS) if (g !== 'gold' && n.stock[g] > lim) n.stock[g] = lim; n.lim = lim; if (mine) this.mark_('spill');
      if ((this.s.e + i) % 10 === 0) { this.tickFiscal(i); this.tickSociety(i); } this.tickGoals(i); if (this.s.over) return; n.ww = clamp(n.ww + (this.inWar(i) ? .03 : -.06), 0, 60); for (const j in n.gifts) if ((n.gifts[j] -= .006) <= 0) delete n.gifts[j]; if (this.s.e % 25 === 0) for (const j in n.since) if (!n.trade[j] && !(n.nap[j] > this.s.t) && !n.ally[j]) delete n.since[j]; n.threat = Math.max(0, n.threat - .02); if (n.kp > 1) n.kp = Math.max(1, n.kp - (n.kp - 1) * .004); if (n.trust < 70) n.trust += .012;
      // 「維持」の自動売買。売買量は平均して収支（flow）に入れ、金が足りず買えなかったら印を付ける
      const mk = n.mk || (n.mk = {}), kf = n.kf || (n.kf = {}); for (const k in mk) { mk[k] *= .96; if (Math.abs(mk[k]) < 1e-4) delete mk[k]; }
      for (const g in n.keep) { const want = n.keep[g]; if (!want) { delete kf[g]; continue; } if (this.s.e % 5 === i % 5 && this.unlocked(i, g)) { const q = n.stock[g], g0 = n.stock.gold; let amt = 0; if (q < want - 5) amt = Math.max(0, Math.min(10, want - q, this.storeLimit(i)-q)); else if (q > want + 15) amt = -Math.min(10, q - want); if (amt) { const e = this.deal(i, g, amt); kf[g] = !!e && amt > 0; if (!e) { mk[g] = (mk[g] || 0) + amt * .04; mk.gold = (mk.gold || 0) + (n.stock.gold - g0) * .04; } } else kf[g] = false; } } if (mine) { this.mark_('trade'); this.turnLedger(); }
      if (this.s.e % 25 === 0) n.rel.forEach((v, j) => { if (j > i && !this.s.nat[j].dead) { let t = 0; const b = this.s.nat[j]; if (n.trade[j]) t += 18; if (n.emb[j] || b.emb[i]) t -= n.emb[j]?.all || b.emb[i]?.all ? 20 : 10; if (this.map.regs && (this.s.reg.some(g => g.post === i && g.own === j || g.post === j && g.own === i))) t += 3; t -= Math.max(0, Object.values(n.tar).reduce((a, v) => a + v, 0) + Object.values(b.tar).reduce((a, v) => a + v, 0) - 1.2) * 8; if (this.border(i, j)) t -= 16; t -= (this.type(i).war + this.type(j).war - 1.9) * 7; if (n.since[j] !== undefined) t += Math.min(12, this.bond(i, j) / 70); t += (this.m(i, 'dip') + this.m(j, 'dip') - 2) * 9; if (n.nap[j] > this.s.t) t += 8; if (n.ally[j]) t += 45; if (n.lord === j || b.lord === i) t += 25; t -= Math.min(45, n.threat * .6 + b.threat * .6); if (this.hos[i][j]) t = -90; const mn = Math.max(this.menace(i), this.menace(j)); if (mn > .7 && !this.friendly(i, j)) t -= Math.min(36, (mn - .6) * 60); this.rel(i, j, Math.sign(t - v) * Math.min(1.5, Math.abs(t - v))); } });
    }
    tickRegion(r) {
      const g = this.s.reg[r]; if (g.set) { const i = g.set.by; if (this.s.nat[i].dead || g.own >= 0) g.set = null; else if (--g.set.left <= 0) { g.pop = Math.max(g.pop, 2.5); this.take(r, i, .6, 5); if (i === this.s.me) this.note(`${this.rname(r)}への入植が完了しました`, { good: 1, r }); } } if (g.own < 0) return; const i = g.own, n = this.s.nat[i]; if (this.busy(r) > this.jobs(r)) this.fitPop(r); if (!this.besieged(r) && g.gar !== undefined) g.gar = Math.min(this.garMax(r), g.gar + this.garMax(r) * E.WAR.GAR.regen); if (g.occ >= 0) { g.un = Math.min(100, g.un + E.WAR.OCC_UN); return; }
      const p0 = Math.floor(g.pop); this.tickPeople(r); if (Math.floor(g.pop) < p0 || this.busy(r) > this.jobs(r)) this.fitPop(r);
      const ov = this.over(i) * E.ADM.ctl, far = n.cap === r ? Math.max(.6, 1 - ov * .6) : clamp(1 - ov, .35, 1); if (g.ctl < far) g.ctl = Math.min(far, g.ctl + .0016 * this.m(i, 'ctl')); else g.ctl = Math.max(far, g.ctl - .0012); this.tickUnrest(r); if (g.own < 0) return;
      for (const f of g.f) if (f.b > 0 && --f.b <= 0) { f.b = 0; delete f.c; if (f.k === 'store') { this.refit(r); this.fitPop(r); } if (i === this.s.me) { this.note(`${this.rname(r)}の${E.FAC[f.k].name}が完成しました`, { r }); this.ev.push({ type: 'done', r }); } if (g.gov || i !== this.s.me) this.govern(r); }
      if ((g.gov || i !== this.s.me) && (this.s.e + r * 7) % 30 === 0) this.govern(r);
      else if (!g.gov && i === this.s.me && g.fill !== false && (this.s.e + r) % 10 === 0) this.fill(r);
      const camp = this.count(r, 'camp'), cw = g.f.reduce((a, f) => a + (f.k === 'camp' ? f.w : 0), 0);
      if (g.rq.length && camp && !this.besieged(r) && ++g.rp >= this.trainTime(i, g.rq[0]) / (1 + .25 * (camp - 1) + .3 * cw)) this.finishTraining(r,i);
    }
    /* 娯楽品の消費。種類があるほど満足しやすい。n.lux は満たされた割合 */
    luxUse(i) {
      const n = this.s.nat[i], need = this.popOf(i) * E.LUX_NEED[n.era], keep = this.luxKeep(i), ks = E.LUX.filter(k => this.unlocked(i, k) && n.stock[k] > keep[k]); n.luxKinds = ks.length; n.lx = {}; if (need <= 0) { n.lux = 1; return; }
      let left = need; for (let pass = 0; pass < 2 && left > 1e-6; pass++) { const l = ks.filter(k => n.stock[k] > keep[k]); if (!l.length) break; const each = left / l.length; for (const k of l) { const t = Math.min(each, n.stock[k] - keep[k]); n.stock[k] -= t; n.lx[k] = (n.lx[k] || 0) + t; left -= t; } }
      n.lux = clamp(1 - left / need, 0, 1); n.luxNeed = need;
    }
    /* 娯楽品のうち、次の時代や博覧会のために取っておく量。これより多い分だけ住民が使う */
    luxKeep(i) { const n = this.s.nat[i], c = n.era >= 4 ? this.expoCost() : {}, o = {}; for (const k of E.LUX) o[k] = c[k] || 0; return o; }
    hold() { return Math.round(E.HOLD * Math.sqrt(this.P)); }
    checkEnd() {
      const s = this.s; this.checkDead(); if (s.me >= 0 && s.nat[s.me].dead) { s.over = { win: -1, how: 'dead' }; this.ev.push({ type: 'over' }); return; } for (let i = 0; i < s.nat.length; i++) { const n = s.nat[i]; if (n.dead) continue; if (n.lord < 0 && n.era >= E.WIN_ERA && this.eraShare(i, 4) >= E.STUDY.HEGE && this.share(i) >= E.WIN_SHARE) { if (!n.hege) this.note(`${this.nname(i)}が世界の半分を治めました。このまま${this.yrs(this.hold())}続くと覇権が確定します`, { bad: i !== s.me, good: i === s.me, r: n.cap }); n.hege += 10; if (n.hege >= this.hold()) return this.win(i, 'land'); } else n.hege = 0; }
      if (s.e >= this.END) { const b = s.nat.map((n, i) => [this.score(i), i]).sort((a, b) => b[0] - a[0])[0][1]; s.over = { win: b, how: 'time' }; this.ev.push({ type: 'over' }); }
    }
  }
  World.sum = sum; G.World = World;
})(globalThis.MS);
