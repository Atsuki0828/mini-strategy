/* 貿易の相手と道：交易路・通行料・相手国の産物・禁輸と封鎖・長期の契約・商館。world.js の World に足す。画面には触らない。
   交易路は毎刻の初めに、領土・戦争・条約が変わっていたときだけ調べ直す（this.rt。セーブには入れない）
   n.emb: 禁輸 { 相手: { all, g:{品}, until } }  n.made: 毎刻の産出  n.flo: 相手ごとの輸入（負は輸出）の平均  n.rs: 知らせ済みの交易路の状態
   s.con: 契約 [{ id, a:売り手, b:買い手, g, q:1回の量, p:値段, end, miss:[a,b], st }]  g.post: 商館を置いた国 */
(function (G) {
  const E = G.E, T = E.TRADE, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const add = o => { for (const k of Object.getOwnPropertyNames(o)) Object.defineProperty(G.World.prototype, k, Object.getOwnPropertyDescriptor(o, k)); };

  /* 沿岸の海路。水面を最寄りの地域の「沿岸の海」に分け、隣り合う海どうしを結ぶ。狭い海峡は必ず両岸の国の海になる。
     沿岸から離れた海は外洋で、別の陸地へ渡るときだけ使う */
  function lanes(m) {
    if (m.lanes) return m.lanes;
    const { CW, CH, S, cid, comp, regs, wrap } = m, N = CW * CH, own = new Int16Array(N).fill(-1), dep = new Int16Array(N), q = [], unit = Math.sqrt(m.W * m.H * .54 / regs.length), lim = Math.max(3, unit / S * T.COAST);
    const near = k => { const x = k % CW, y = k / CW | 0, o = []; if (x + 1 < CW || wrap) o.push(y * CW + (x + 1) % CW); if (x || wrap) o.push(y * CW + (x + CW - 1) % CW); if (y + 1 < CH) o.push(k + CW); if (y) o.push(k - CW); return o; }, water = k => cid[k] < 0;
    for (let k = 0; k < N; k++) if (water(k)) for (const j of near(k)) if (cid[j] >= 0) { own[k] = cid[j]; q.push(k); break; }
    for (let h = 0; h < q.length; h++) { const k = q[h]; if (dep[k] >= lim) continue; for (const j of near(k)) if (water(j) && own[j] < 0) { own[j] = own[k]; dep[j] = dep[k] + 1; q.push(j); } }
    const at = k => [(k % CW + .5) * S, ((k / CW | 0) + .5) * S], L = regs.map(() => new Map()), port = regs.map(() => null), pd = regs.map(() => 1e9), d = (a, b) => m.dist(regs[a], regs[b]) / unit;
    for (const k of q) { const r = own[k], [x, y] = at(k), v = Math.hypot(m.dx(x, regs[r].x), y - regs[r].y) + Math.abs(dep[k] - 2) * S; if (v < pd[r]) { pd[r] = v; port[r] = [x, y]; } }
    for (const k of q) for (const j of near(k)) { const a = own[k], b = own[j]; if (b < 0 || a === b) continue; const v = dep[k] + dep[j], e = L[a].get(b); if (!e || v < e.v) { L[a].set(b, { id: b, d: d(a, b), v, mid: at(k) }); L[b].set(a, { id: a, d: d(a, b), v, mid: at(k) }); } }
    // 外洋：同じ外洋に面した、別の陸地の地域のうち近いものへ
    const zone = new Int16Array(N).fill(-1), rim = []; for (let k = 0; k < N; k++) { if (!water(k) || own[k] >= 0 || zone[k] >= 0) continue; const id = rim.length, st = [k], R = new Set(); zone[k] = id; while (st.length) for (const j of near(st.pop())) { if (!water(j)) continue; if (own[j] >= 0) R.add(own[j]); else if (zone[j] < 0) { zone[j] = id; st.push(j); } } rim.push([...R]); }
    for (const R of rim) for (const a of R) for (const b of R.filter(b => m.seeds[b].c !== m.seeds[a].c && !L[a].has(b)).sort((x, y) => d(a, x) - d(a, y)).slice(0, T.OCEAN)) { const x = regs[a], y = regs[b], e = { d: d(a, b), ocean: 1, mid: [x.x + m.dx(y.x, x.x) / 2, (x.y + y.y) / 2] }; L[a].set(b, { id: b, ...e }); if (!L[b].has(a)) L[b].set(a, { id: a, ...e }); }
    for (const g of regs) for (const e of g.adj) if (e.ocean) e.o2 = 1;
    return m.lanes = { L: L.map(x => [...x.values()]), port, unit };
  }

  add({
    get lanes() { return lanes(this.map); },

    // ---- 交易路 -------------------------------------------------------
    /* 近い順にたどる。ok(r) が偽の土地と沿岸は通れない */
    walk(from, era, ok, third) {
      const N = this.s.reg.length, { L, unit } = this.lanes, d = new Float64Array(N).fill(1e9), pv = new Int16Array(N).fill(-1), sea = new Uint8Array(N), done = new Uint8Array(N); d[from] = 0;
      for (;;) {
        let r = -1, b = 1e9; for (let k = 0; k < N; k++) if (!done[k] && d[k] < b) { b = d[k]; r = k; } if (r < 0) break; done[r] = 1;
        const go = (id, v, s) => { if (done[id] || !ok(id)) return; v = b + v * (third(id) ? T.DETOUR : 1); if (v < d[id]) { d[id] = v; pv[id] = r; sea[id] = s; } };
        for (const e of this.map.regs[r].adj) if (!e.sea) go(e.id, e.d / unit * (this.s.reg[e.id].own < 0 ? T.WILD : 1), 0);
        if (era >= 1) for (const e of L[r]) if (!e.ocean || era >= 3) go(e.id, e.d * T.SEA + .15, 1);
        if (era >= 1) for (const e of this.map.regs[r].adj) if (e.sea && (!e.ocean || era >= 3)) go(e.id, e.d / unit * T.SEA + .15, 1);
      }
      return { d, pv, sea };
    },
    /* i と j の荷が r を通れない理由。通れるなら null */
    shut(i, j, r) {
      const g = this.s.reg[r], c = this.ctrl(r); if (g.siege) return 'siege'; if (c < 0 || c === i || c === j) return null; if (this.hos[i][c] || j >= 0 && this.hos[j][c]) return 'war'; const e = this.s.nat[c].emb; return e[i]?.all || j >= 0 && e[j]?.all ? 'emb' : null;
    },
    findRoute(i, j) {
      const s = this.s, a = s.nat[i], b = s.nat[j], era = Math.max(a.era, b.era), my = r => { const c = this.ctrl(r); return c >= 0 && c !== i && c !== j && !this.friendly(i, c) && !this.friendly(j, c); }, line = w => { const p = []; for (let r = b.cap; r >= 0; r = w.pv[r]) { p.push([r, w.sea[r]]); if (r === a.cap) break; } return p.reverse(); };
      const bad = r => this.shut(i, j, r) || (r === a.cap && this.ctrl(r) !== i || r === b.cap && this.ctrl(r) !== j ? 'war' : null), w = bad(a.cap) ? null : this.walk(a.cap, era, r => !bad(r), my);
      if (w && w.d[b.cap] < 1e8) { const p = line(w), toll = [...new Set(p.map(x => x[0]).filter(my).map(r => this.ctrl(r)))].slice(0, T.TOLL_MAX), cost = w.d[b.cap] * (1 - T.SPEED * era); return { ok: true, q: clamp(T.Q[0] - T.Q[1] * cost, T.Q[2], T.Q[3]), cost, p, toll }; }
      const free = this.walk(a.cap, era, () => true, my); if (!(free.d[b.cap] < 1e8)) return { ok: false, q: 0, p: [], toll: [], why: 'far' };
      const p = line(free), x = p.find(x => bad(x[0])); return { ok: false, q: 0, p, toll: [], r: x[0], by: this.s.reg[x[0]].siege ? this.s.reg[x[0]].siege.by : this.ctrl(x[0]), why: bad(x[0]) };
    },
    /* 交易路の一覧を、変わったときだけ作り直す。毎刻の初めに呼ぶ */
    routes() {
      const s = this.s; let k = ''; for (const g of s.reg) k += g.own + (g.occ >= 0 ? 'o' + g.occ : '') + (g.siege ? 's' : '') + (g.post >= 0 ? 'p' + g.post : '') + ','; s.nat.forEach((n, i) => { if (n.dead) { k += '-'; return; } k += '|' + n.era + '/' + n.cap + '/' + n.lord + 't' + Object.keys(n.trade) + 'a' + Object.keys(n.ally) + 'e' + Object.keys(n.emb).filter(j => n.emb[j].all) + 'h' + this.hos[i].map(v => v ? 1 : 0).join(''); });
      if (this.rt && this.rt.k === k) { this.rt.x = {}; return this.rt; } const rt = this.rt = { k, r: {}, x: {}, out: [], pass: s.nat.map(() => []), post: s.nat.map(() => []), host: s.nat.map(() => []) };
      s.nat.forEach((n, i) => { if (!n.dead) for (const j in n.trade) if (+j > i && !s.nat[j].dead) { const o = rt.r[i + '-' + j] = this.findRoute(i, +j); for (const c of o.toll) rt.pass[c].push([i, +j]); } }); s.reg.forEach((g, r) => { if (g.post >= 0 && g.own >= 0) { rt.post[g.post].push(r); rt.host[g.own].push(r); } });
      // 封鎖の度合い：敵や包囲がなければ行ける国のうち、今も行ける国の割合（国力で重みづけ）
      s.nat.forEach((n, i) => { if (n.dead) { rt.out.push(1); return; } if (!s.war.length && !s.nat.some(m => m.emb[i]?.all)) { rt.out.push(1); return; } const no = () => false, a = this.walk(n.cap, n.era, () => true, no), b = this.shut(i, -1, n.cap) || this.ctrl(n.cap) !== i ? null : this.walk(n.cap, n.era, r => !this.shut(i, -1, r), no); let t = 0, v = 0; s.nat.forEach((m, j) => { if (j === i || m.dead || this.hos[i][j] || !(a.d[m.cap] < 1e8)) return; const q = this.score(j); t += q; if (b && b.d[m.cap] < 1e8) v += q; }); rt.out.push(t ? v / t : 1); }); return rt;
    },
    route(i, j) { const rt = this.rt || this.routes(), k = i < j ? i + '-' + j : j + '-' + i; return rt.r[k] || (rt.x[k] ??= this.findRoute(Math.min(i, j), Math.max(i, j))); },
    outlet(i) { return (this.rt || this.routes()).out[i] ?? 1; },
    /* 通じている通商相手の数を、道の良さで重みづけしたもの */
    links(i) { let v = 0; for (const j in this.s.nat[i].trade) if (!this.s.nat[j].dead) v += this.route(i, +j).q; return v; },
    /* 条約1つの毎刻の利益。通行料を引く前 */
    treatyRaw(i, j) {
      const n = this.s.nat[i], b = this.s.nat[j], q = this.route(i, j).q; if (!q) return 0; const cut = (n.emb[j] ? Math.min(1, Object.keys(n.emb[j].g || {}).length / 8) : 0) * .5 + (b.emb[i] ? Math.min(1, Object.keys(b.emb[i].g || {}).length / 8) : 0) * .25, op = n.open?.to === j && n.open.until > this.s.t ? .7 : b.open?.to === i && b.open.until > this.s.t ? 1.5 : 1;
      return (.35 + .012 * Math.min(this.popOf(i), this.popOf(j))) * (1 + .1 * n.era) * Math.pow(this.m(i, 'trade'), .55) * this.tariffYield(i) * q * (1 - cut) * op;
    },
    treatyGold(i, j) { return this.treatyRaw(i, j) * (1 - T.TOLL * this.route(i, j).toll.length); },
    /* 自国を通る他国どうしの交易から入る通行料 */
    tollGold(i) { let v = 0; for (const [a, b] of (this.rt || this.routes()).pass[i]) if (this.s.nat[a].trade[b]) v += (this.treatyRaw(a, b) + this.treatyRaw(b, a)) * T.TOLL; return v; },

    // ---- 禁輸 ---------------------------------------------------------
    /* j が i に g を売らないか（戦争中は全面的に売らない） */
    refuses(j, i, g) { if (this.hos[i][j]) return true; const e = this.s.nat[j].emb[i]; return !!e && (!!e.all || !!e.g?.[g]); },
    /* 世界の産出のうち、i に売らない国が握っている割合 */
    tight(i, g) { let t = 0, v = 0; this.s.nat.forEach((n, j) => { if (j === i || n.dead) return; const q = n.made[g] || 0; t += q; if (q && this.refuses(j, i, g)) v += q; }); return t ? v / t : 0; },
    embError(i, j, all) { const n = this.s.nat[i], b = this.s.nat[j]; if (!b || b.dead || i === j) return '相手を確認してください'; if (!this.known(i, j)) return 'まだ接触がありません'; if (this.hos[i][j]) return '戦争中は自動ですべて止まります'; if (this.friendly(i, j)) return '同盟国や主従の国には禁輸できません'; if (all && n.trade[j]) return '全面禁輸の前に、通商条約をやめてください'; return null; },
    /* g を渡せばその品だけ、'all' なら全面。もう一度呼ぶと解く */
    embargo(i, j, g, until = 0) {
      const n = this.s.nat[i], b = this.s.nat[j], e = n.emb[j]; if (g !== 'all' && (!E.GOOD[g] || g === 'gold')) return '品目を確認してください';
      if (g === 'all' ? e?.all : e?.g?.[g]) { if (g === 'all') delete n.emb[j]; else { delete e.g[g]; if (!Object.keys(e.g).length) delete n.emb[j]; } if (j === this.s.me) this.note(`${n.name}が禁輸を解きました`, { good: 1, r: n.cap }); return null; }
      const er = this.embError(i, j, g === 'all'); if (er) return er; if (e?.all) return 'すでに全面禁輸中です';
      if (g === 'all') n.emb[j] = { all: 1, until }; else { const x = n.emb[j] ??= { g: {}, until }; x.g[g] = 1; } this.rel(i, j, g === 'all' ? -T.EMB_REL * 2 : -T.EMB_REL); if (j === this.s.me) this.note(`${n.name}が${g === 'all' ? '全面禁輸' : E.GOOD[g].name + 'の禁輸'}を始めました`, { bad: 1, r: n.cap }); return null;
    },

    // ---- 相手国の産物 -------------------------------------------------
    /* j が売りに出せる余り */
    spare(j, g) { const n = this.s.nat[j], k = this.policy(j, g); if (k === 'off' || k === 'noex' || !this.unlocked(j, g)) return 0; const R = this.reserve(j, g), base = n.keep[g] ? n.keep[g] + 15 : j === this.s.me ? Math.max(R * 2 + 80, this.storeLimit(j) * .6) : R * 1.35 + 50; return Math.max(0, n.stock[g] - base); },
    /* j が売り手になれる品（余りがあるか、使う量より多く作っている） */
    exports(j) { const n = this.s.nat[j]; return E.GOODS.filter(g => g !== 'gold' && this.unlocked(j, g) && ((n.net[g] || 0) > T.EXPORT || this.spare(j, g) > 20)); },
    /* i が足りない品 */
    lacking(i) { const n = this.s.nat[i]; return E.GOODS.filter(g => g !== 'gold' && this.unlocked(i, g) && !this.barred(i, g) && (n.stock[g] < this.reserve(i, g) * .8 || (n.net[g] || 0) < -.02 && n.stock[g] < this.reserve(i, g) * 2)); },
    match(i, j) { const x = new Set(this.exports(j)); return this.lacking(i).filter(g => x.has(g) && !this.refuses(j, i, g)); },
    /* 通商相手としての値打ち。CPUの相手選びと画面に使う */
    worth(i, j) { const o = this.route(i, j); return o.q * (.5 + .015 * Math.min(this.popOf(i), this.popOf(j))) + .12 * Math.min(4, this.match(i, j).length) * (o.ok ? 1 : 0); },
    /* g を売ってくれる通商相手。道の良い順 */
    sellers(i, g) { return Object.keys(this.s.nat[i].trade).map(Number).filter(j => !this.s.nat[j].dead && this.route(i, j).ok && !this.refuses(j, i, g) && !this.refuses(i, j, g) && this.spare(j, g) >= 1).sort((a, b) => this.route(i, b).q - this.route(i, a).q); },
    /* 相手国から買う1個の値段（自国の通貨。関税は別）と、相手の受け取り */
    palPrice(i, j, g) { const o = this.route(i, j), p = this.s.price[g]; return { buy: p * (1 + this.margin(i) * .5 / o.q + .04 * o.toll.length) * this.s.nat[i].infl, sell: p / (1 + this.margin(j) * .7) * this.s.nat[j].infl, toll: p * .04 }; },
    /* 相手国の余りから買う。買えた量を返す */
    buyPal(i, j, g, q) {
      const n = this.s.nat[i], b = this.s.nat[j], P = this.palPrice(i, j, g); q = Math.floor(Math.min(q, this.spare(j, g), this.storeLimit(i) - n.stock[g], n.stock.gold / P.buy)); if (!(q >= 1)) return 0;
      n.stock.gold -= P.buy * q; n.stock[g] += q; b.stock[g] -= q; b.stock.gold += P.sell * q; for (const c of this.route(i, j).toll) { const m = this.s.nat[c], v = P.toll * q * m.infl; m.stock.gold += v; this.booked(c, g, 0, v); }
      this.booked(j, g, -q, P.sell * q); this.ship(i, j, g, q); return q;
    },
    ship(i, j, g, q) { const a = this.s.nat[i].flo[j] ??= {}, b = this.s.nat[j].flo[i] ??= {}; a[g] = (a[g] || 0) + q * .04; b[g] = (b[g] || 0) - q * .04; },

    // ---- 長期の契約 ---------------------------------------------------
    cons(i) { return this.s.con.filter(c => c.a === i || c.b === i); },
    conSize(i, k) { return Math.round(T.CON.Q[k] * (1 + .35 * this.s.nat[i].era)); },
    conError(i, j, o) {
      const b = this.s.nat[j]; if (!o || !E.GOOD[o.g] || o.g === 'gold' || !(o.k in T.CON.Q) || !T.CON.RATE.includes(o.rate)) return '契約の内容を確認してください'; if (!this.s.nat[i].trade[j]) return '通商条約を結んだ国とだけ契約できます'; for (const x of [i, j]) if (this.cons(x).length >= T.CON.MAX) return `${this.s.nat[x].name}の契約は${T.CON.MAX}件までです`;
      if (this.s.con.some(c => c.g === o.g && (c.a === i && c.b === j || c.a === j && c.b === i))) return 'その品はもう契約しています'; const [se, bu] = o.dir === 'buy' ? [j, i] : [i, j]; for (const x of [i, j]) if (!this.unlocked(x, o.g)) return `${this.s.nat[x].name}はまだ扱えない品です`; if (this.barred(bu, o.g)) return '旧大陸の国と接触するまで手に入りません'; if (this.refuses(se, bu, o.g)) return '禁輸中の品です'; if (!this.route(i, j).ok) return '交易路が断たれています'; return b.dead ? '滅んだ国です' : null;
    },
    /* 契約の申し出への評価。judge から呼ばれる */
    judgeCon(from, to, o, add) {
      const n = this.s.nat[to], g = o.g, q = this.conSize(from, o.k), nt = (n.net[g] || 0) * 5, R = this.reserve(to, g); add('慎重さ', -6);
      if (o.dir === 'buy') { add('売る余力', clamp((nt / q - 1) * 18 + this.spare(to, g) / q * 1.2, -45, 18)); add('値段', (o.rate - 1) * 110); } else { add('その品のほしさ', clamp((R - n.stock[g]) / (R + 1) * 28 + (nt < 0 ? 10 : -14), -45, 26)); add('値段', (1 - o.rate) * 110); if (n.stock.gold < q * this.s.price[g] * o.rate * n.infl * 8) add('払う金の不足', -40); }
    },
    signCon(from, to, o) { const buy = o.dir === 'buy', c = { id: this.s.id++, a: buy ? to : from, b: buy ? from : to, g: o.g, q: this.conSize(from, o.k), p: Math.round(this.s.price[o.g] * o.rate * 100) / 100, end: this.s.e + T.CON.TIME, miss: [0, 0], st: 'ok' }; this.s.con.push(c); return c; },
    /* 自分から破る */
    breakCon(i, id) { const c = this.s.con.find(c => c.id === id && (c.a === i || c.b === i)); if (!c) return 'この契約は終わりました'; this.failCon(c, i); return null; },
    failCon(c, i) { const j = c.a === i ? c.b : c.a, n = this.s.nat[i]; this.s.con = this.s.con.filter(x => x !== c); n.trust = Math.max(0, n.trust - T.CON.TRUST); this.rel(i, j, -T.CON.REL); if (i === this.s.me || j === this.s.me) this.note(`${n.name}が${E.GOOD[c.g].name}の契約を守れず、打ち切りになりました`, { bad: 1, r: n.cap }); },
    tickCon(c) {
      const s = this.s, a = s.nat[c.a], b = s.nat[c.b], me = c.a === s.me || c.b === s.me, end = t => { s.con = s.con.filter(x => x !== c); if (me && t) this.note(t, { r: s.nat[c.a === s.me ? c.b : c.a].cap }); }, nm = E.GOOD[c.g].name;
      if (a.dead || b.dead || this.hos[c.a][c.b] || !a.trade[c.b]) return end(`${nm}の契約は、${a.dead || b.dead ? '相手国の滅亡' : this.hos[c.a][c.b] ? '戦争' : '通商条約の終わり'}でなくなりました`); if (s.e >= c.end) return end(`${nm}の契約が満了しました`);
      if (!this.route(c.a, c.b).ok) { c.st = 'cut'; return; } const room = this.storeLimit(c.b) - b.stock[c.g], q = Math.min(c.q, Math.max(0, room)), pay = q * c.p * b.infl; // 道が断たれている間は、どちらの違約にもならない
      if (a.stock[c.g] < q) c.st = 'lack'; else if (b.stock.gold < pay) c.st = 'poor'; else { c.st = 'ok'; c.miss[0] = Math.max(0, c.miss[0] - .5); c.miss[1] = Math.max(0, c.miss[1] - .5); if (q <= 0) return; a.stock[c.g] -= q; b.stock[c.g] += q; b.stock.gold -= pay; const v = q * c.p * a.infl; a.stock.gold += v; this.booked(c.a, c.g, -q, v); this.booked(c.b, c.g, q, -pay); this.ship(c.b, c.a, c.g, q); return; }
      const k = c.st === 'lack' ? 0 : 1, who = k ? c.b : c.a; if (++c.miss[k] === 3 && who === s.me) this.note(`${nm}の契約を守れていません。${k ? '金' : '在庫'}が足りず、このまま続くと違約になります`, { bad: 1 }); if (c.miss[k] >= T.CON.MISS) this.failCon(c, who);
    },

    // ---- 商館 ---------------------------------------------------------
    postMax(i) { return this.s.nat[i].era; },
    postCost(i) { const n = this.s.nat[i], k = (this.rt || this.routes()).post[i].length; return { gold: Math.round(T.POST.COST * (1 + n.era) * (1 + .5 * k) * n.infl) }; },
    postError(i, r) {
      const g = this.s.reg[r], j = g.own, n = this.s.nat[i]; if (j < 0 || j === i) return '他国の町にだけ置けます'; if (n.era < 1) return '古代からです'; if (!n.trade[j]) return '通商条約を結んだ国の町にだけ置けます'; if (g.post >= 0) return `${this.s.nat[g.post].name}の商館があります`; if (g.occ >= 0 || this.besieged(r)) return '戦地には置けません'; if (n.rel[j] < 0) return '相手国が認めません（友好度0以上が必要）';
      const l = this.s.reg.filter(x => x.post === i); if (l.length >= this.postMax(i)) return `商館は${this.postMax(i)}つまでです（時代とともに増えます）`; if (l.filter(x => x.own === j).length >= 2) return '1つの国には2つまでです'; const c = this.postCost(i); return this.has(i, c) ? null : `金${c.gold}が必要です`;
    },
    openPost(i, r) { const e = this.postError(i, r); if (e) return e; this.pay(i, this.postCost(i)); const j = this.s.reg[r].own; this.s.reg[r].post = i; this.rel(i, j, 5); if (j === this.s.me) this.note(`${this.s.nat[i].name}が${this.rname(r)}に商館を開きました。町の収入が少し増えます`, { good: 1, r }); this.routes(); return null; },
    /* 商館の毎刻の利益。町のある国にも一部が入る */
    postGold(r) { const g = this.s.reg[r], i = g.post, j = g.own; if (!(i >= 0) || j < 0 || g.occ >= 0 || !this.s.nat[i].trade[j]) return 0; const P = T.POST; return (P.BASE + P.POP * g.pop) * (1 + .2 * this.s.nat[j].era) * (this.map.regs[r].coast ? 1.25 : 1) * this.route(i, j).q; },
    postIn(i) { const rt = this.rt || this.routes(); let v = 0; for (const r of rt.post[i]) if (this.s.reg[r].post === i) v += this.postGold(r); for (const r of rt.host[i]) if (this.s.reg[r].own === i) v += this.postGold(r) * T.POST.HOST; return v; },
    tickPost(r) {
      const g = this.s.reg[r], i = g.post, j = g.own, me = this.s.me; if (!(i >= 0)) return; const n = this.s.nat[i]; let t = ''; if (n.dead || j < 0) t = 'x'; else if (j === i) t = '自国の町になりました'; else if (this.hos[i][j]) t = '戦争で没収されました'; else if (!n.trade[j]) t = '通商条約がなくなり、閉じました'; if (!t) return; delete g.post;
      if (t.includes('没収')) this.s.nat[j].stock.gold += T.POST.COST * .5 * this.s.nat[j].infl; if ((i === me || j === me) && t !== 'x') this.note(`${this.rname(r)}の${i === me ? '' : n.name + 'の'}商館は、${t}`, { bad: i === me && j !== i, r });
    },

    // ---- 1刻の処理 ----------------------------------------------------
    tickDeals() {
      const s = this.s, me = s.me; if (s.e % 5 === 0) for (const c of [...s.con]) if (s.con.includes(c)) this.tickCon(c); for (let r = 0; r < s.reg.length; r++) if (s.reg[r].post !== undefined) this.tickPost(r);
      s.nat.forEach((n, i) => { for (const j in n.emb) if (s.nat[j].dead || n.dead) delete n.emb[j]; else if (n.emb[j].until && s.t > n.emb[j].until) { delete n.emb[j]; if (+j === me) this.note(`${n.name}の禁輸が終わりました`, { good: 1, r: n.cap }); } });
      if (me < 0 || s.nat[me].dead) return; const n = s.nat[me]; for (const j in n.rs) if (!n.trade[j]) delete n.rs[j]; for (const j in n.trade) { const o = this.route(me, +j), v = o.ok ? 1 : 0; if (n.rs[j] === undefined) { n.rs[j] = v; if (v) continue; } else if (n.rs[j] === v) continue; n.rs[j] = v; this.note(v ? `${s.nat[j].name}との交易路が通じました` : `${s.nat[j].name}との交易路が断たれました（${this.cutWhy(o)}）`, { [v ? 'good' : 'bad']: 1, r: o.r ?? s.nat[j].cap }); }
    },
    cutWhy(o) { if (o.why === 'far') return '海を渡る技術がありません'; const m = this.s.nat[o.by]?.name || '', r = this.rname(o.r); return o.why === 'siege' ? `${r}が包囲されています` : o.why === 'emb' ? `${m}が${r}の通行を拒んでいます` : `${m}が${r}を押さえています`; },
  });
})(globalThis.MS);
