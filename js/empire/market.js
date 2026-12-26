/* 市場と財政：国内の物価・世界の相場・商人の貿易・関税・産業品の消費・赤字と借金。world.js の World に足す。画面には触らない。
   n.price: 国内の物価  s.price: 世界の相場  n.use: 毎刻の消費  n.fill: 満たされた割合
   n.infl: 通貨の値下がり（1が標準）  n.debt: 借金  n.cred: 信用（0〜100）  n.unpaid: 給料の未払い（0〜1）  n.def: 国家破産の残り刻 */
(function (G) {
  const E = G.E, M = E.MARKET, F = E.FINANCE, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sum = G.World.sum;
  const add = o => { for (const k of Object.getOwnPropertyNames(o)) Object.defineProperty(G.World.prototype, k, Object.getOwnPropertyDescriptor(o, k)); };
  add({
    initMarket(n) { Object.assign(n, { price: Object.fromEntries(E.GOODS.map(g => [g, E.GOOD[g].price])), use: {}, fill: {}, pol: {}, tar: Object.fromEntries(Object.keys(E.GROUP).map(k => [k, M.TARIFF[n.type] ?? .1])), infl: 1, cpi: 1, debt: 0, cred: 60, unpaid: 0, arr: 0, def: 0, rev: 0 }); },

    // ---- 品目の解禁 ---------------------------------------------------
    /* 時代と、産業品なら研究で扱えるようになる */
    unlocked(i, g) { const D = E.GOOD[g], n = this.s.nat[i]; return D.era <= n.era && (!D.node || D.node.some(k => n.sd[k])); },
    lockWhy(i, g) { const D = E.GOOD[g]; return D.node ? `研究「${E.STUDY.NODE[D.node[0]].name}」で扱えます` : `${E.ERA[D.era].name}から扱えます`; },
    /* まだ作れない産業品は、もとの材料を多めに使って手で作る */
    mix(i, c) { let o = c; for (const g in c) if (E.GOOD[g]?.sub && !this.unlocked(i, g)) { if (o === c) o = { ...c }; delete o[g]; for (const x in E.GOOD[g].sub) o[x] = Math.round((o[x] || 0) + c[g] * E.GOOD[g].sub[x]); } return o; },
    gearCost(i, k) { return this.mix(i, E.GEAR[k].cost); },
    /* 新大陸の国は、旧大陸と接触するまで馬や鉄などを輸入できない */
    barred(i, g) { return M.OLD.includes(g) && !this.horses(i); },

    // ---- 消費 ---------------------------------------------------------
    /* 産業品の毎刻の消費。衣服・機械・肥料・火薬・燃料 */
    needs(i) {
      const n = this.s.nat[i], o = {}, U = M.USE, pop = this.popOf(i), war = this.inWar(i) ? U.war : 1; let work = 0, farm = 0, guns = 0, tanks = 0;
      for (const r of this.regsOf[i]) for (const f of this.s.reg[r].f) { work += f.w; if (f.k === 'farm') farm += f.w; }
      for (const a of this.s.arm) if (a.own === i) for (const k of E.ROLES) if (a.u[k]) { const e = this.unitEra(a, k); if (k === 'cav' ? e === 4 : e >= 3) (k === 'cav' ? tanks += a.u[k] : guns += a.u[k]); }
      const put = (g, v) => { if (v > 0 && this.unlocked(i, g)) o[g] = v; };
      put('wood', pop * U.wood * (1 + .25 * n.era)); put('stone', pop * U.stone * (1 + .25 * n.era)); // 薪・家・道
      put('cloth', pop * U.cloth * (1 + .15 * n.era)); put('machine', n.era >= 3 ? work * U.machine : 0); put('fert', farm * U.fert); put('powder', guns * U.powder * war); put('oil', tanks * U.tank * war + pop * U.oil); put('rubber', tanks * U.tank * .3 * war + pop * U.rubber); return o;
    },
    filled(i, g) { return this.unlocked(i, g) ? this.s.nat[i].fill?.[g] ?? 0 : 0; },
    /* 機械と肥料が行き渡るほど産出が増える */
    industry(i, k) { const n = this.s.nat[i]; return n.era < 3 ? 1 : 1 + M.MACHINE * this.filled(i, 'machine') + (k === 'farm' ? M.FERT * this.filled(i, 'fert') : 0); },
    /* 火薬や燃料が足りないと、銃・砲・戦車の力が落ちる */
    ammo(a, role) { const n = this.s.nat[a.own], e = this.unitEra(a, role), g = role === 'cav' ? e === 4 && 'oil' : e >= 3 && 'powder'; return !g || !this.unlocked(a.own, g) || n.fill?.[g] === undefined ? 1 : .6 + .4 * n.fill[g]; },

    // ---- 国内の物価 ---------------------------------------------------
    /* 手元に置いておきたい量。商人はこれを下回ると買い、大きく上回ると売る */
    reserve(i, g) {
      const n = this.s.nat[i], b = M.STOCK[g] || 0; if (g === 'copper' && n.era >= 2) return 8; if (E.GOOD[g].lux && g !== 'ale') return 8 + 4 * n.era + (n.luxNeed || 0) * 12;
      return b * (1 + n.era * .4) + ((n.use[g] || 0) + (n.raw?.[g] || 0)) * 40 + (g === 'food' ? this.popOf(i) * .6 : g === 'ale' ? (n.luxNeed || 0) * 25 : 0);
    },
    tickPrice(i) {
      const n = this.s.nat[i], raw = {}; for (const r of this.regsOf[i]) for (const f of this.s.reg[r].f) { const u = E.FAC[f.k].use; if (u && f.w) for (const x in u) raw[x] = (raw[x] || 0) + u[x] * f.w; } n.raw = raw; n.use = this.needs(i); let c = 0, t = 0;
      for (const g of E.GOODS) {
        if (g === 'gold') continue; const b = E.GOOD[g].price; if (!this.unlocked(i, g)) { n.price[g] = b * n.infl; continue; }
        const R = this.reserve(i, g) + 5 + (E.GOOD[g].lux ? .03 : E.GOOD[g].node ? .08 : .15) * this.storeLimit(i), q = Math.pow(1.15 * R / (n.stock[g] + .15 * R), .55), nt = n.net?.[g] || 0, tar = 1 + .3 * (n.tar[E.GOOD[g].group] || 0) * (n.stock[g] < R ? 1 : 0), to = b * clamp(q * (1 - clamp(nt * 25 / R, -.35, .2)) * tar, M.LOW, M.HIGH) * .8 + this.s.price[g] * .2, p = n.price[g];
        n.price[g] = p + clamp(to * n.infl - p, -.03 * p, .03 * p); const w = M.BASKET[g]; if (w) { c += w * n.price[g] / b; t += w; }
      }
      n.cpi += (c / (t || 1) - n.cpi) * .1;
    },

    /* 1年の収入と支出の内訳（毎刻の値）。画面に使う */
    books(i) {
      const n = this.s.nat[i], b = this.armyBill(i), f = n.infl, mk = n.mk?.gold || 0; let land = 0, treaty = 0, trib = 0; for (const r of this.regsOf[i]) land += this.output(r).gold || 0; const X = this.taxes(i), S = this.spend(i), T = E.FISCAL; let mine = land; for (const k in X) mine -= X[k]; const toll = this.tollGold(i), post = this.postIn(i); treaty = Math.max(0, (n.rev || 0) - land - toll - post); for (const v of this.vassals(i)) trib += .2 * Math.max(0, this.regsOf[v].reduce((x, r) => x + (this.output(r).gold || 0), 0)); const pay = n.lord >= 0 ? .2 * land : 0, spill = Math.max(0, n.stock.gold - F.HOARD[0] * (1 + n.era) * f) * F.HOARD[1], occ = this.occOut(i).gold || 0;
      const o = { in: [...Object.keys(T.TAX).map(k => [n.era === 0 && T.TAX[k].old || T.TAX[k].name, X[k] || 0, T.TAX[k].desc]), ['金山', Math.max(0, mine)], ['物価上昇による増収', (n.rev || 0) * (f - 1) * .6], ['通商条約', treaty], ['通行料', toll, '他国どうしの交易路が、自国の土地か沿岸を通ると入ります'], ['商館', post], ['占領地', occ], ['属国の貢ぎ物', trib], ['商人の貿易と関税', Math.max(0, mk)]], out: [['軍の俸給と装備', -b.gold * f], ...Object.keys(T.BUDGET).filter(k => k !== 'army').map(k => [T.BUDGET[k].name, -(S[k] || 0) * f, T.BUDGET[k].desc]), ['施設の維持', -this.facUpkeep(i)], ['借金の利息', -this.interest(i)], ['宗主国への納付', -pay], ['ためすぎた金の目減り', -spill, '金庫が膨らむほど、汚職で漏れていきます'], ['商人の貿易と関税', Math.min(0, mk)]] };
      o.sum = [...o.in, ...o.out].reduce((a, x) => a + x[1], 0); return o;
    },

    // ---- 貿易 ---------------------------------------------------------
    /* 商人が1回（5刻）に運べる量 */
    cargo(i) { const n = this.s.nat[i]; let mk = 0; for (const r of this.regsOf[i]) mk += this.count(r, 'market'); return (M.CARGO + 3 * this.links(i) + 2 * (this.rt || this.routes()).post[i].length + 1.5 * mk + .5 * this.regsOf[i].length) * (1 + .35 * n.era) * this.m(i, 'trade') * (this.inWar(i) ? .9 : 1) * (.4 + .6 * this.outlet(i)) * (this.besieged(n.cap) ? .3 : 1) * (n.def > 0 ? .5 : 1); },
    tariff(i, g) { return this.s.nat[i].tar[E.GOOD[g].group] || 0; },
    /* 関税の重さと、条約による交易の利益。ほどほどが一番よく、重すぎると商いが細る */
    tariffYield(i) { const t = Object.values(this.s.nat[i].tar).reduce((a, v) => a + v, 0) / 4; return (1 + 1.5 * t - 5 * t * t) / 1.1; },
    policy(i, g) { return this.s.nat[i].pol[g] || 'auto'; },
    setPolicy(i, g, k) { if (!E.GOOD[g] || g === 'gold' || !M.POLICY[k]) return '方針を確認してください'; const n = this.s.nat[i]; if (k === 'auto') delete n.pol[g]; else n.pol[g] = k; return null; },
    setTariff(i, k, v) { if (!E.GROUP[k] || !M.RATES.includes(v)) return '税率を確認してください'; this.s.nat[i].tar[k] = v; return null; },
    /* 貿易の平均（毎刻）に入れる。画面の増減と統計に使う */
    booked(i, g, q, gold) { const mk = this.s.nat[i].mk ??= {}; mk[g] = (mk[g] || 0) + q * .04; mk.gold = (mk.gold || 0) + gold * .04; },
    /* 商人の貿易：国内と世界の値段の差が、運賃と関税を上回る品だけを、差の大きい順に運ぶ */
    tickTrade(i) {
      const s = this.s, n = s.nat[i], me = i === s.me, lim = this.storeLimit(i), m = this.margin(i), l = []; let cap = this.cargo(i);
      for (const g of E.GOODS) {
        if (g === 'gold' || !this.unlocked(i, g) || n.keep[g]) continue; const k = this.policy(i, g); if (k === 'off') continue; const R = this.reserve(i, g), q = n.stock[g], p = s.price[g], d = n.price[g] / n.infl, sell = me ? Math.max(R * 2 + 80, lim * .6) : R * 1.7 + 80;
        if (q < R && k !== 'noim' && !this.barred(i, g)) { const pal = this.sellers(i, g)[0], c = Math.min(p * (1 + m) * (1 + E.TRADE.TIGHT * this.tight(i, g)), pal === undefined ? Infinity : this.palPrice(i, pal, g).buy / n.infl) * (1 + this.tariff(i, g)); if (d > c || q < 5 && (g === 'food' || n.raw?.[g] || n.use[g])) l.push([Math.max(.05, d / c - 1), g, Math.min(R - q + 5, lim - q)]); }
        else if (q > sell && k !== 'noex') { const c = p / (1 + 1.4 * m); if (c > d * .8 && p > E.GOOD[g].price * M.DUMP) l.push([Math.max(.02, c / d - 1), g, -(q - sell)]); }
      }
      l.sort((a, b) => b[0] - a[0]); let purse = Math.max(0, n.stock.gold - (M.FLOOR + 30 * n.era)) * .3;
      for (let [, g, want] of l) { if (cap < 1) break;
        if (want > 0) { let left = Math.min(want, 14 + 6 * n.era); for (const j of this.sellers(i, g)) { if (cap < 1 || left < 1) break; const P = this.palPrice(i, j, g), g0 = n.stock.gold, got = this.buyPal(i, j, g, Math.min(left, cap / .6, purse / P.buy)); if (!got) continue; const t = s.price[g] * n.infl * got * this.tariff(i, g) * .7; n.stock.gold += t; const paid = n.stock.gold - g0; purse += paid; this.booked(i, g, got, paid); cap -= got * .6; left -= got; want -= got; } if (want < 1 || left < 1) continue; const f = 1 - this.tight(i, g); want = Math.min(want, left) * (f > .9 ? 1 : f); if (this.buyPrice(i, g) / n.infl * (1 + this.tariff(i, g)) > n.price[g] / n.infl && n.stock[g] > 5) continue; } let q = Math.sign(want) * Math.min(Math.abs(want), cap, 14 + 6 * n.era); if (q > 0) q = Math.min(q, purse / this.buyPrice(i, g)); if (Math.abs(q) < 1) continue; q = Math.trunc(q); const g0 = n.stock.gold, v = s.price[g] * n.infl; if (this.deal(i, g, q)) continue; let paid = n.stock.gold - g0; if (q > 0) { purse += paid; const t = v * q * this.tariff(i, g) * .7; n.stock.gold += t; paid += t; } this.booked(i, g, q, paid); cap -= Math.abs(q); }
    },

    // ---- 財政 ---------------------------------------------------------
    /* 借りられる上限と利率（毎刻）。信用が低いほど借りにくく高くつく */
    debtLimit(i) { const n = this.s.nat[i], L = F.LIMIT[n.era]; return L && !(n.def > 0) ? Math.round(L * Math.max(1, n.rev || 0) * (.3 + n.cred / 100)) : 0; },
    rate(i) { const n = this.s.nat[i]; return F.RATE[n.era] * (1.7 - n.cred / 100); },
    interest(i) { return this.s.nat[i].debt * this.rate(i); },
    /* 出回る通貨の目安。これに比べて多く刷るほど値下がりする */
    money(i) { const n = this.s.nat[i]; return 120 * (1 + n.era) + 50 * Math.max(0, n.rev || 0); },
    issue_(i, v) { const n = this.s.nat[i]; n.infl = Math.min(F.MAX, n.infl + v / this.money(i) * F.PRINT); n.stock.gold += v; },
    mintSize(i) { return Math.round(this.money(i) * .25); },
    /* 貨幣の改鋳・紙幣の増刷 */
    mint(i) { const n = this.s.nat[i]; if (n.era < 1) return '貨幣は古代からです'; if (n.infl >= F.MAX * .9) return 'もう通貨の信用がありません'; this.issue_(i, this.mintSize(i)); return null; },
    borrow(i, v) { const n = this.s.nat[i]; if (!F.LIMIT[n.era]) return '借金は中世からできます'; if (n.def > 0) return '破産したばかりで、貸し手がいません'; v = Math.min(v, this.debtLimit(i) - n.debt); if (!(v >= 1)) return 'これ以上は借りられません'; n.debt += v; n.stock.gold += v; return null; },
    repay(i, v) { const n = this.s.nat[i]; v = Math.min(v, n.debt, n.stock.gold); if (!(v > 0)) return n.debt > 0 ? '金が足りません' : '借金はありません'; n.debt -= v; n.stock.gold -= v; if (n.debt < .5) n.debt = 0; return null; },
    bankrupt(i) {
      const n = this.s.nat[i]; if (!(n.debt > 0)) return '借金はありません'; n.lost = Math.round(n.debt); n.debt = 0; n.cred = 5; n.def = Math.round(F.TIME * Math.sqrt(this.P)); n.arr = 0; for (const j in n.trade) this.rel(i, +j, -10); for (const c of this.cons(i)) this.failCon(c, i);
      this.mark(`${n.name}が国家破産`, { i, big: 1 }); if (i === this.s.me) { this.note('国家破産しました。しばらく借金ができず、産出と貿易が落ちます', { bad: 1 }); this.ev.push({ type: 'bankrupt' }); } else if (this.s.me >= 0 && this.known(this.s.me, i)) this.note(`${n.name}が国家破産しました`, { r: n.cap }); return null;
    },
    /* 国庫が底をついたとき。時代ごとに違う方法で穴を埋め、埋めきれない分が給料の未払いになる */
    tickMoney(i) {
      const n = this.s.nat[i], me = i === this.s.me; let u = 0;
      if (n.stock.gold < 0) {
        let gap = -n.stock.gold; n.stock.gold = 0; const cost = Math.max(.1, this.armyBill(i).gold + this.facUpkeep(i) + this.adminCost(i) + this.interest(i));
        if (F.LIMIT[n.era] && !(n.def > 0)) { const v = Math.min(gap, Math.max(0, this.debtLimit(i) - n.debt)); n.debt += v; gap -= v; }
        if (gap > 1e-6 && (n.era === 1 || n.era === 4) && n.infl < F.MAX) { this.issue_(i, gap); n.stock.gold = 0; gap = 0; }
        u = clamp(gap / cost, 0, 1);
        if (me && !n.red) { n.red = 1; this.note(['貢ぎ物が尽きました。兵が離れていきます', '国庫が空です。貨幣を改鋳して支払っています（物価が上がります）', '国庫が空です。商人から高い利息で借りています', '国庫が空です。公債を出して支払っています', '国庫が空です。国債と紙幣で支払っています'][n.era], { bad: 1 }); }
      } else if (n.stock.gold > 20) n.red = 0;
      n.unpaid += (u - n.unpaid) * .05; if (n.unpaid < .005) n.unpaid = 0; n.arr = Math.max(0, u > .15 ? n.arr + u : n.arr - .1); n.infl = 1 + (n.infl - 1) * (1 - F.CALM); if (n.def > 0) n.def--;
      n.cred = clamp(n.cred + (n.def > 0 ? 0 : u > .1 ? -.06 : n.debt > this.debtLimit(i) * .8 && n.debt > 0 ? -.02 : n.cred < 75 ? .015 : 0), 0, 100);
      const spare = n.stock.gold - (80 + 60 * n.era); if (n.debt > 0 && spare > 0 && n.autopay !== false) this.repay(i, spare * .04);
      if (n.debt > 0 && n.arr > F.ARREARS) this.bankrupt(i);
    },
    /* 給料が払われないと、士気が落ち、兵が去る。true なら部隊が消えた */
    tickPay(a) { const u = this.s.nat[a.own].unpaid || 0; if (u < .2) return false; a.mor = Math.max(.25, a.mor - .035 * u); if (u > .4 && this.rnd() < .012 * u * Math.sqrt(sum(a.u))) { const k = E.ROLES.filter(k => a.u[k] > 0).sort((x, y) => a.u[y] - a.u[x])[0]; if (k) { a.u[k] = Math.round(Math.max(0, a.u[k] - 1) * 10) / 10; if (a.pk) a.pk[k] = Math.min(a.pk[k] || 0, a.u[k]); this.trimGear(a); } if (!sum(a.u)) { this.drop(a); return true; } } return false; },

    /* 1刻の処理。産出を在庫に入れた直後に呼ぶ */
    tickMarket(i) {
      const n = this.s.nat[i]; for (const g in n.use) { const ok = n.stock[g] > .01 || (n.net[g] || 0) >= 0; n.fill[g] = (n.fill[g] ?? .5) + ((ok ? 1 : 0) - (n.fill[g] ?? .5)) * .02; }
      for (const j in n.flo) { const f = n.flo[j]; let k = 0; for (const g in f) { f[g] *= .96; if (Math.abs(f[g]) < 1e-3) delete f[g]; else k++; } if (!k) delete n.flo[j]; }
      this.tickMoney(i); if (this.s.e % 5 === i % 5) { this.tickPrice(i); this.tickTrade(i); }
    },
  });
})(globalThis.MS);
