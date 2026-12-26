/* 記録：国の移り変わり・資源の推移・戦争の統計。画面には触らない。
   s.hist: 全期間（年表とタイムラプス用）  s.rec: 自国の直近の推移  war.st: 戦争ごとの統計 */
(function (G) {
  const E = G.E, sum = G.World.sum, r1 = v => Math.round(v * 10) / 10;
  const add = o => { for (const k of Object.getOwnPropertyNames(o)) Object.defineProperty(G.World.prototype, k, Object.getOwnPropertyDescriptor(o, k)); };
  const HIST = 240, REC = 120, REC_STEP = 5, side = () => ({ lost: 0, gar: 0, win: 0, regs: 0, gear: 0 });
  add({
    get histStep() { return Math.max(10, Math.round(this.END / HIST)); },
    record() {
      const s = this.s, me = s.me; s.hist ??= { e: [], own: [], nat: s.nat.map(() => ({ reg: [], pop: [], army: [], gold: [], know: [], prod: [], ppl: [], gdp: [] })), stock: {}, price: {}, mark: [], wars: [] };
      if (me >= 0 && s.e % REC_STEP === 0) { const n = s.nat[me], R = s.rec ??= { e: [], stock: {}, net: {}, price: {} }, f = this.flow(me); R.e.push(s.e); for (const g of E.GOODS) { (R.stock[g] ??= []).push(Math.round(n.stock[g])); (R.net[g] ??= []).push(+(f[g] || 0).toFixed(3)); if (g !== 'gold') { (R.price[g] ??= []).push(+(s.price[g] * n.infl).toFixed(2)); ((R.dom ??= {})[g] ??= []).push(+n.price[g].toFixed(2)); ((R.trade ??= {})[g] ??= []).push(+(n.mk?.[g] || 0).toFixed(3)); } } { const f = R.fin ??= {}; for (const [k, v] of [['gold', n.stock.gold], ['cpi', n.cpi], ['debt', n.debt]]) (f[k] ??= []).push(+v.toFixed(2)); } (R.net.know ??= []).push(+(f.know || 0).toFixed(3)); if (R.e.length > REC) { R.e.shift(); for (const k of ['stock', 'net', 'price', 'dom', 'trade', 'fin']) for (const g in R[k]) R[k][g].shift(); } }
      if (s.e % this.histStep === 1) this.sample();
    },
    /* 全期間の記録を1こま足す。対戦の終わりにも呼ぶ */
    sample() {
      const s = this.s, me = s.me, H = s.hist; if (!H || H.e.at(-1) === s.e) return; H.e.push(s.e); H.own.push(s.reg.map(g => g.own < 0 ? '-' : g.own.toString(36)).join(''));
      s.nat.forEach((n, i) => { const h = H.nat[i], o = n.net || {}; h.reg.push(this.regsOf[i].length); h.pop.push(Math.round(this.popOf(i))); h.ppl.push(+this.people(i).toPrecision(4)); h.gdp.push(n.dead ? 0 : +this.eco(i).real.toPrecision(4)); h.army.push(Math.round(this.army(i))); h.gold.push(Math.round(n.stock.gold)); h.know.push(r1(o.know || 0)); h.prod.push(r1(E.GOODS.reduce((a, g) => a + Math.max(0, (o[g] || 0)) * E.GOOD[g].price, 0))); });
      if (me >= 0) for (const g of E.GOODS) { (H.stock[g] ??= []).push(Math.round(s.nat[me].stock[g])); if (g !== 'gold') { (H.price[g] ??= []).push(+(s.price[g] * s.nat[me].infl).toFixed(2)); ((H.dom ??= {})[g] ??= []).push(+s.nat[me].price[g].toFixed(2)); } }
    },
    /* 年表に残す出来事 */
    mark(text, o = {}) { const H = this.s.hist; if (!H) return; H.mark.push({ e: this.s.e, text, ...o }); if (H.mark.length > 400) H.mark.splice(Math.max(0, H.mark.findIndex(m => !m.big)), 1); },

    // ---- 戦争の統計 ---------------------------------------------------
    warStat(w) { return w.st ??= { a: side(), d: side(), caps: [], log: [], bat: 0, e: this.s.e, ap: this.sideArmy(w.a), dp: this.sideArmy(w.d) }; },
    sideArmy(l) { return Math.round(l.reduce((a, i) => a + this.army(i), 0) * 10) / 10; },
    /* own の国の兵が foe との戦争で n 倒れた */
    hurt(own, foe, n, kind = 'lost') { if (own < 0 || foe < 0 || !(n > 0)) return; const w = this.warOf(own, foe); if (!w) return; this.warStat(w)[w.a.includes(own) ? 'a' : 'd'][kind] += n; },
    warTick() { for (const w of this.s.war) { const st = this.warStat(w); st.log.push([this.s.t - w.t, this.warScore(w, w.a[0]), Math.round(this.sideArmy(w.a)), Math.round(this.sideArmy(w.d))]); if (st.log.length > 120) st.log = st.log.filter((_, i) => i % 2 === 0); } },
    /* 戦争が終わる直前に呼ぶ。自国が関わる戦争は画面に出す */
    closeWar(w, how, o = {}) {
      const st = this.warStat(w), s = this.s, me = s.me; if (w.done) return; w.done = 1; const nm = l => l.map(i => s.nat[i].name);
      const rep = { a: [...w.a], d: [...w.d], e0: st.e, e1: s.e, t: s.t - w.t, how, bat: st.bat, sa: st.a, sd: st.d, caps: st.caps.slice(-40), log: st.log, ap: st.ap, dp: st.dp, a1: this.sideArmy(w.a), d1: this.sideArmy(w.d), score: this.warScore(w, w.a[0]), terms: o };
      for (const x of [rep.sa, rep.sd]) for (const k in x) x[k] = r1(x[k]);
      const H = s.hist; if (H) { H.wars.push({ ...rep, log: me >= 0 && w.a.concat(w.d).includes(me) ? rep.log : [] }); if (H.wars.length > 80) H.wars.shift(); }
      this.mark(`${nm(w.a).join('・')}と${nm(w.d).join('・')}の戦争が終わる`, { war: 1, r: s.nat[w.d[0]].cap, big: me >= 0 && w.a.concat(w.d).includes(me) ? 1 : 0 }); if (me >= 0 && w.a.concat(w.d).includes(me)) this.ev.push({ type: 'warEnd', rep });
    },
    /* 確認する戦いか。cmd: big（大事な戦いのみ）・all・none */
    askBattle(b) {
      const s = this.s, me = s.me, c = s.cmd || 'big'; if (c === 'all') return true; if (c === 'none') return false; const S = this.sides(b), m = S[0].some(a => a.own === me) ? 0 : 1, n = l => l.reduce((x, a) => x + sum(a.u), 0), mine = S[m].filter(a => a.own === me).reduce((x, a) => x + sum(a.u), 0), x = n(S[m]), y = n(S[1 - m]);
      const own = s.reg[b.r].own; if (own >= 0 && s.nat[own].cap === b.r && (own === me || S[1 - m][0]?.own === own)) return true; if (S[1 - m][0]?.own < 0) return false; const tot = Math.max(1, this.army(me));
      if (mine >= tot * .3 && mine >= 3 && y >= 3) return true; return Math.min(x, y) >= 10 && Math.max(x, y) / Math.max(.1, Math.min(x, y)) < 1.6;
    },
  });
})(globalThis.MS);
