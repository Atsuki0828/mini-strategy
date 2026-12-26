/* 税・予算・行政力・自治。画面には触らない。
   n.tax[税目] と n.bud[支出] は標準に対する倍率（1が、その時代の史実の目安）。n.inv: 予算の積み重ねの効果（1が標準、ゆっくり動く） n.fman: 手動なら 1 */
(function (G) {
  const E = G.E, F = E.FISCAL, TAX = F.TAX, BUD = F.BUDGET, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const add = o => { for (const k of Object.getOwnPropertyNames(o)) Object.defineProperty(G.World.prototype, k, Object.getOwnPropertyDescriptor(o, k)); };
  add({
    initFiscal(n) { n.tax ??= {}; n.bud ??= {}; n.inv ??= {}; for (const k in TAX) n.tax[k] ??= 1; for (const k in BUD) n.bud[k] ??= 1; for (const k of F.STOCK) n.inv[k] ??= 1; },
    taxOpen(i, k) { return TAX[k].rate[this.s.nat[i].era] > 0; },
    budOpen(i, k) { return k === 'army' || BUD[k].share[this.s.nat[i].era] > 0; },
    /* 実際の税率（割合） */
    taxRate(i, k) { const n = this.s.nat[i]; return TAX[k].rate[n.era] * n.tax[k]; },
    /* 決めた税のうち、国庫まで届く割合。役人と読み書きで上がり、行政力の不足で下がる */
    collect(i) { const n = this.s.nat[i]; return clamp(F.COLLECT[n.era] * (1 + .12 * (n.bud.admin - 1) + .06 * (n.inv.edu - 1)) * this.m(i, 'tax') / (1 + .05 * this.over(i)), .15, .97); },
    /* 重い税は、逃れる人が増えて率ほどには増えない */
    dodge(x) { return x > 1 ? 1 - F.DODGE * (x - 1) : 1; },
    /* 地域の税収（税目ごと、金・毎刻）。w: worth(r) */
    taxAt(r, w = this.worth(r)) {
      const g = this.s.reg[r], i = g.own, n = this.s.nat[i], c = this.collect(i), o = {}, y = w.agr + w.ind + w.com + w.home, base = { land: w.agr, head: y, excise: y * .35, trade: w.com, income: (w.ind + w.com + w.home) * .3 }, tr = (g.reb > 0 ? .25 : 1 - g.un / 180) * this.m(i, 'gold') * (this.map.regs[r].coast ? 1.12 : 1);
      for (const k in TAX) { const t = TAX[k].rate[n.era]; if (!t || !n.tax[k]) continue; o[k] = base[k] * t * n.tax[k] * this.dodge(n.tax[k]) * (k === 'trade' ? c / F.COLLECT[n.era] : c * tr) * (g.auto ? F.AUTO.TAX : 1); } return o;
    },
    /* 国の税収の内訳（毎刻） */
    taxes(i) { const o = {}; for (const r of this.regsOf[i]) if (this.s.reg[r].occ < 0) { const t = this.taxAt(r); for (const k in t) o[k] = (o[k] || 0) + t[k]; } return o; },
    /* 標準からどれだけ重いか（0が標準、1で全部が2倍）。貧しい人に重い税ほど響く */
    taxPain(i) { const n = this.s.nat[i]; let a = 0, b = 0; for (const k in TAX) { const w = F.LOAD[k][n.era]; if (!w) continue; a += w * TAX[k].hurt * (n.tax[k] - 1); b += w; } return b ? a / b * this.m(i, 'taxcalm') : 0; },
    /* 支出の内訳（毎刻）。army は俸給と装備 */
    spend(i) {
      const n = this.s.nat[i], o = {}, base = this.adminBase(i); let total = 0; for (const k in BUD) { if (k === 'army') continue; const v = base * BUD[k].share[n.era] * n.bud[k]; if (v) { o[k] = v; total += v; } } o.army = this.armyBill(i).gold; o.total = total + o.army; o.civil = total; return o;
    },
    /* 標準の民政費。人口と時代で決まる */
    adminBase(i) { const n = this.s.nat[i]; if (!n.era) return 0; let p = 0; for (const r of this.regsOf[i]) if (this.s.reg[r].occ < 0) p += this.s.reg[r].pop; return p * (E.FINANCE.ADMIN[0] + E.FINANCE.ADMIN[1] * n.era); },
    adminCost(i) { const n = this.s.nat[i]; let q = 0; for (const k in BUD) if (k !== 'army') q += BUD[k].share[n.era] * n.bud[k]; return this.adminBase(i) * q; },
    /* 役人の数（万人） */
    officials(i) { return this.people(i) * F.OFFICE[this.s.nat[i].era] * this.s.nat[i].bud.admin / 1e4; },
    /* 予算の効きめ。標準なら 1（または 0） */
    good_(i, k) { const n = this.s.nat[i]; return 1 + BUD[k].gain[n.era] * (n.inv[k] - 1); },
    calmBy(i, k) { const n = this.s.nat[i]; return BUD[k].share[n.era] ? Math.round(BUD[k].calm * (n.bud[k] - 1)) : 0; },
    /* 税が産業を冷やす分 */
    chill(i, k) { const x = this.s.nat[i].tax[k]; return this.taxOpen(i, k) ? 1 - TAX[k].chill * (x - 1) : 1; },

    setTax(i, k, v) { if (!TAX[k] || !F.STEP.includes(v)) return '税率を確認してください'; if (!this.taxOpen(i, k)) return 'この時代にはない税です'; const n = this.s.nat[i]; n.tax[k] = v; n.fman = 1; return null; },
    setBudget(i, k, v) { if (!BUD[k] || !F.LEVEL.includes(v) || k === 'army' && v < .5) return '予算を確認してください'; if (!this.budOpen(i, k)) return 'この時代にはない支出です'; const n = this.s.nat[i]; n.bud[k] = v; n.fman = 1; return null; },
    setAutoFisc(i, on) { const n = this.s.nat[i]; n.fman = on ? 0 : 1; if (on) this.manage(i); return null; },
    /* 財務の役人に任せる。金が足りなければ締め、余れば教育や道に回す。1回に1つだけ動かす */
    manage(i) {
      const n = this.s.nat[i], gold = n.stock.gold, net = this.flow(i).gold || 0, war = this.inWar(i), pad = 60 + 60 * n.era, calm = this.calm(i), up = (o, k, l) => { const j = l.indexOf(o[k]); if (j < l.length - 1) { o[k] = l[j + 1]; return true; } }, down = (o, k, l, min = 0) => { const j = l.indexOf(o[k]); if (j > 0 && l[j - 1] >= min) { o[k] = l[j - 1]; return true; } };
      const T = Object.keys(TAX).filter(k => this.taxOpen(i, k)).sort((a, b) => TAX[a].hurt - TAX[b].hurt), B = Object.keys(BUD).filter(k => k !== 'army' && this.budOpen(i, k)), short = gold < pad && net < 0 || net < 0 && gold / -net < 150 || n.unpaid > .05;
      if (short) { for (const k of ['works', 'edu', 'health', 'court', 'welfare']) if (B.includes(k) && n.bud[k] > 1 && down(n.bud, k, F.LEVEL)) return; if (calm > 55) for (const k of T) if (n.tax[k] < (war ? 1.5 : 1) && up(n.tax, k, F.STEP)) return; for (const k of ['court', 'edu', 'works']) if (B.includes(k) && down(n.bud, k, F.LEVEL, .5)) return; if (calm > 65 && n.unpaid > .05) for (const k of T) if (n.tax[k] < 1.5 && up(n.tax, k, F.STEP)) return; return; }
      if (calm < 60) { for (const k of [...T].reverse()) if (n.tax[k] > 1 && down(n.tax, k, F.STEP)) return; if (gold > pad * 2) for (const k of ['welfare', 'court']) if (B.includes(k) && n.bud[k] < 1.5 && up(n.bud, k, F.LEVEL)) return; }
      if (gold > pad * 2 && net > 0) { for (const k of ['admin', 'works', 'edu', 'court', 'health', 'welfare']) if (B.includes(k) && n.bud[k] < 1 && up(n.bud, k, F.LEVEL)) return; for (const k of [...T].reverse()) if (n.tax[k] > 1 && down(n.tax, k, F.STEP)) return; for (const k in n.tax) if (n.tax[k] < 1) { n.tax[k] = 1; return; } }
      if (gold > pad * 5 && net > this.adminBase(i) * .3) for (const k of this.over(i) > .5 ? ['admin', 'edu', 'works', 'health'] : ['edu', 'works', 'health']) if (B.includes(k) && n.bud[k] < 1.5 && up(n.bud, k, F.LEVEL)) return;
    },
    tickFiscal(i) {
      const n = this.s.nat[i], q = Math.max(F.SLOW[0], F.SLOW[1] * this.perStep()) * 10; for (const k of F.STOCK) n.inv[k] += clamp((this.budOpen(i, k) ? n.bud[k] : 1) - n.inv[k], -q, q);
      if (i !== this.s.me) this.devolve(i); if (!n.fman && (this.s.e / 10 | 0) % 4 === i % 4) this.manage(i);
    },

    // ---- 行政力と自治 -------------------------------------------------
    /* 地域1つを治める手間。人が多く、首都から遠いほど重い。自治なら半分 */
    regLoad(r) { const g = this.s.reg[r], n = this.s.nat[g.own], A = E.ADM; return (A.fix + A.pop * g.pop / A.avg[n.era] + A.hop * Math.min(6, this.hop(r))) * (g.auto ? F.AUTO.LOAD : 1) * (g.ctl < .45 ? 1 + A.fresh : 1); },
    autoError(i, r) { const g = this.s.reg[r]; if (g.own !== i || g.occ >= 0) return '自国の土地ではありません'; if (this.s.nat[i].cap === r) return '首都は自治にできません'; if (g.reb > 0) return '反乱の最中です'; if (g.au > this.s.e) return `決めたばかりです。あと${this.yrs(g.au - this.s.e)}待ちましょう`; return null; },
    /* CPU：手間が行政力を大きく超えたら遠い地域を自治にし、余裕ができたら戻す */
    devolve(i) {
      const o = this.admLoad(i) - this.admCap(i), l = this.regsOf[i].filter(r => !this.autoError(i, r)); if (o > 1) { const r = l.filter(r => !this.s.reg[r].auto).sort((a, b) => this.regLoad(b) - this.regLoad(a))[0]; if (r !== undefined) this.setAutonomy(i, r, true); }
      else if (o < -2) { const r = l.filter(r => this.s.reg[r].auto && this.s.reg[r].un < 20).sort((a, b) => this.regLoad(a) - this.regLoad(b))[0]; if (r !== undefined) this.setAutonomy(i, r, false); }
    },
    /* 直轄（false）と自治（true）を切り替える */
    setAutonomy(i, r, on) { const e = this.autoError(i, r); if (e) return e; const g = this.s.reg[r]; if (!!g.auto === !!on) return null; if (on) { g.auto = 1; } else { delete g.auto; g.un = Math.min(100, g.un + F.AUTO.BACK); } g.au = this.s.e + F.AUTO.WAIT; return null; },
  });
})(globalThis.MS);
