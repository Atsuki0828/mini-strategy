/* 品目ごとの収支の内訳と、自国の出入りの実績。画面には触らない。
   s.led: { at:{品:前回の在庫}, b:[{ e:始まり, n:刻数, c:{ 区分:{品:増減} } }] }（自国だけ。古いセーブでは読み込み後から数え始める） */
(function (G) {
  const E = G.E, SPAN = 40, KEEP = 7;
  const add = o => { for (const k of Object.getOwnPropertyNames(o)) Object.defineProperty(G.World.prototype, k, Object.getOwnPropertyDescriptor(o, k)); };
  E.LEDGER = { build: '建設', train: '訓練', gear: '装備づくり', refit: '編制替え', fill: '兵の補充', settle: '入植', project: '国の事業', spill: '倉に入りきらない分', other: '手動の売買・贈り物・略奪など' };
  add({
    book_(why, g, v) { const L = this.s.led; if (!L || !v) return; const c = L.b.at(-1).c, o = c[why] ??= {}; o[g] = (o[g] || 0) + v; },
    /* 払った分・戻った分を区分つきで控える */
    booking(i, c, sign, why = 'other') { const L = this.s.led; if (i !== this.s.me || !L) return; for (const g in c) if (g in L.at) { this.book_(why, g, sign * c[g]); L.at[g] += sign * c[g]; } },
    /* 前の区切りからの在庫の変化を、まとめて why に入れる */
    mark_(why) {
      const s = this.s, n = s.nat[s.me]; if (!n) return; let L = s.led; if (!L) { L = s.led = { at: { ...n.stock }, b: [{ e: s.e, n: 0, c: {} }] }; return; }
      for (const g of E.GOODS) { const v = n.stock[g] - (L.at[g] ?? n.stock[g]); if (Math.abs(v) > 1e-9) this.book_(why, g, v); L.at[g] = n.stock[g]; }
    },
    turnLedger() { const s = this.s, L = s.led; if (!L) return; const b = L.b.at(-1); if (++b.n < SPAN) return; for (const k in b.c) for (const g in b.c[k]) { b.c[k][g] = Math.round(b.c[k][g] * 100) / 100; if (!b.c[k][g]) delete b.c[k][g]; } L.b.push({ e: s.e, n: 0, c: {} }); if (L.b.length > KEEP) L.b.shift(); },
    /* 直近の実績（毎刻の平均）。{ n: 刻数, by:{区分:量}, all: 在庫の増減 } */
    actual(g) { const L = this.s.led, by = {}; let n = 0, all = 0; for (const b of L?.b || []) { n += b.n; for (const k in b.c) { const v = b.c[k][g]; if (v) { by[k] = (by[k] || 0) + v; all += v; } } } for (const k in by) by[k] /= n || 1; return { n, by, all: all / (n || 1) }; },
    /* いまの収支の内訳（毎刻）。合計は flow(i)[g] と一致する。行は { t:名前, v:量, sub:[[場所, 量]] } */
    breakdown(i, g) {
      const n = this.s.nat[i], inn = [], out = []; if (g === 'gold') { const b = this.books(i); for (const [t, v] of [...b.in, ...b.out]) if (Math.abs(v) > 1e-6) (v > 0 ? inn : out).push({ t, v: Math.abs(v), sub: [] }); return this.sorted_(inn, out); }
      const make = {}, use = {}, put = (o, t, r, v) => { const x = o[t] ??= { t, v: 0, sub: [] }; x.v += v; const s = x.sub.find(s => s[2] === r); if (s) s[1] += v; else x.sub.push([this.rname(r), v, r]); }; let sum = 0;
      for (const r of this.regsOf[i]) { const q = this.s.reg[r]; if (q.occ >= 0) continue; const F = this.regionMul(r); let rest = this.output(r)[g] || 0; for (let j = 0; j < q.f.length; j++) { const v = this.facOut(r, j, F)[g]; if (!v) continue; put(v > 0 ? make : use, v > 0 ? E.FAC[q.f[j].k].name : E.FAC[q.f[j].k].name + 'の原料', r, Math.abs(v)); rest -= v; sum += v; } if (rest > 1e-9) { put(make, g === 'know' ? '住民と首都の町' : 'そのほかの産出', r, rest); sum += rest; } }
      inn.push(...Object.values(make)); out.push(...Object.values(use)); const less = (t, v) => { if (v > 1e-9) { out.push({ t, v, sub: [] }); sum -= v; } };
      if (g === 'food') { less('住民の食事', this.popOf(i) * .118 * (1 + n.era * .16)); less('兵の食事', this.armyBill(i).food); }
      if (g !== 'know') { const full = this.storeLimit(i) * .4; if (n.stock[g] > full) less('倉での傷み', (n.stock[g] - full) * E.MARKET.ROT * (g === 'food' ? 1 : .6)); if (n.use[g]) less(this.useName(g), Math.min(n.use[g], n.stock[g] + Math.max(0, sum))); less('住民の楽しみ', n.lx?.[g] || 0); }
      const oc = this.occOut(i)[g] || 0; if (oc > 1e-9) inn.push({ t: '占領地から', v: oc, sub: [] }); const mk = n.mk?.[g] || 0; if (mk > 1e-6) inn.push({ t: '輸入', v: mk, sub: [] }); else if (mk < -1e-6) out.push({ t: '輸出', v: -mk, sub: [] });
      return this.sorted_(inn, out);
    },
    sorted_(inn, out) { const s = (a, b) => b.v - a.v, t = l => l.reduce((a, x) => a + x.v, 0); for (const x of [...inn, ...out]) x.sub.sort((a, b) => b[1] - a[1]); inn.sort(s); out.sort(s); return { in: inn, out, sum: t(inn) - t(out) }; },
    useName(g) { return { wood: '薪と家', stone: '家と道', cloth: '住民の服', machine: '施設の機械', fert: '畑の肥料', powder: '銃と砲の火薬', oil: '戦車と町の燃料', rubber: '戦車と町のゴム' }[g] || '国内の消費'; },
    /* このまま続くと在庫が尽きるまでの刻数。減っていなければ Infinity */
    runway(i, g) { const v = this.flow(i)[g] || 0; return v < -1e-4 ? this.s.nat[i].stock[g] / -v : Infinity; },
  });
})(globalThis.MS);
