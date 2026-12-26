/* 人口とGDP。画面には触らない。
   地域 g.hd: 住んでいる人（万人）  g.per: 働き手1単位が表す人数（万人）  g.pop: 働き手の単位（施設・徴兵の計算はこれを使う）  g.p0: 前の刻の g.pop
   国 n.yo / n.el: 子どもと高齢者の割合  n.pc: 1人あたりの豊かさの目安（1990年国際ドル）  n.eco: GDPの控え
   出生や死亡は「1年あたり」で計算し、1刻が何年にあたるか（perStep）を掛ける */
(function (G) {
  const E = G.E, P = E.PEOPLE, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (l, x) => { const k = clamp(Math.floor(x), 0, l.length - 2); return l[k] + (l[k + 1] - l[k]) * clamp(x - k, 0, 1); };
  const add = o => { for (const k of Object.getOwnPropertyNames(o)) Object.defineProperty(G.World.prototype, k, Object.getOwnPropertyDescriptor(o, k)); };
  add({
    /* 時代に、その時代の研究の進み具合を足した値（0〜4.99） */
    stage(i) { const n = this.s.nat[i]; if (n.dead) return n.era; if (n.sg === undefined || n.sg < n.era) this.setStage(i); return n.sg; },
    setStage(i) { const n = this.s.nat[i]; n.sg = Math.min(4, n.era + .9 * Math.min(1, this.eraShare(i, n.era))); },
    /* 働き手1単位が表す人数の、いまの目標（万人） */
    perAim(i) { return i < 0 ? P.PER[0] : mix(P.PER, this.stage(i)); },
    adults(i) { const n = this.s.nat[i]; return n?.yo === undefined ? P.WORK : 1 - n.yo - n.el; },
    /* 古いセーブと新しい世界で、足りない値を補う */
    fillPeople() { for (const n of this.s.nat) { if (n.yo === undefined) { n.yo = .37; n.el = .045; n.pc = 0; } } this.s.reg.forEach(g => { if (g.hd === undefined) { g.per = this.perAim(g.own); g.hd = g.pop * g.per * P.WORK / this.adults(g.own); } g.p0 ??= g.pop; }); this.s.nat.forEach((n, i) => { if (!n.pc) n.pc = mix(P.RICH, this.stage(i)); }); this.fillHist(); },
    /* 人口を数えていなかったころの年表を、当時の水準から埋める */
    fillHist() { const H = this.s.hist, M = [[-4000, .15], [-500, .8], [500, 1.2], [1400, 2.4], [1700, 4], [1900, 6.5]]; if (!H) return; const per = y => { let k = 0; while (k < M.length - 2 && y > M[k + 1][0]) k++; return M[k][1] + (M[k + 1][1] - M[k][1]) * clamp((y - M[k][0]) / (M[k + 1][0] - M[k][0]), 0, 1); }, st = v => { let k = 0; while (k < 3 && v > P.PER[k + 1]) k++; return k + clamp((v - P.PER[k]) / (P.PER[k + 1] - P.PER[k]), 0, 1); }; for (const h of H.nat) if (!h.ppl) { const p = H.e.map(e => per(this.yearAt(e))); h.ppl = h.pop.map((v, k) => +(v * p[k]).toPrecision(4)); h.gdp = h.ppl.map((v, k) => +(v * mix(P.RICH, st(p[k])) / 1e4).toPrecision(4)); } },
    /* 働き手の単位を直接増減した分（徴兵・入植・出来事）を、人の数に移す */
    syncPeople(r) { const g = this.s.reg[r]; if (g.p0 !== g.pop) { g.hd = Math.max(.001, g.hd + (g.pop - g.p0) * g.per * P.WORK / this.adults(g.own)); g.p0 = g.pop; } },
    peopleAt(r) { this.syncPeople(r); return this.s.reg[r].hd; },
    people(i) { return this.regsOf[i].reduce((a, r) => a + this.peopleAt(r), 0); },
    /* 兵 q 単位ぶんの若者を、働き手の単位に直す */
    draftPop(r, q = 1) { return q * E.MEN * E.SCALE / 1e4 / this.s.reg[r].per; },
    /* 衛生の水準（0〜1）。医学の研究と、衛生の予算で上がる */
    hygiene(i) { const n = this.s.nat[i]; let v = 0; for (const k in P.HEAL) if (n.sd[k] || n.tech[k]) v += P.HEAL[k]; return clamp(v * (.7 + .3 * (n.inv?.health ?? 1)) + .03 * (n.inv?.works ?? 1), 0, 1); },
    /* 1年あたりの出生・死亡（千人あたり） */
    vital(r) {
      const g = this.s.reg[r], i = g.own, n = this.s.nat[i], x = clamp(g.pop / this.popCap(r), 0, 1.6), lx = clamp(((n.lux ?? 1) - .35) / .65, 0, 1), heal = this.hygiene(i), grow = P.GROW * (x < 1 ? (1 - x) * lx : 1 - x) * (1 - .25 * clamp(this.taxPain?.(i) ?? 0, 0, 1)), step = clamp(Math.log(this.perAim(i) / g.per), 0, P.STEP) * lx;
      const hard = (n.hungry ? 30 : 0) + (g.occ >= 0 || this.besieged(r) ? 10 : 0) + (g.reb > 0 ? 6 : 0), death = P.DEATH[0] + (P.DEATH[1] - P.DEATH[0]) * heal - 7 * (1 - Math.min(1, x)) + (x > 1 ? (x - 1) * 20 : 0); return { birth: Math.max(8, death + (grow + step) * 1000), death: death + hard, grow, step, hard };
    },
    tickPeople(r) {
      const g = this.s.reg[r], i = g.own, n = this.s.nat[i], dt = this.perStep(), w = this.adults(i); this.syncPeople(r); const v = this.vital(r), was = g.hd; g.per *= 1 + Math.min(.004, v.step * dt); g.hd *= 1 + clamp((v.birth - v.death) / 1000 * dt, -.004, .008); g.hd = Math.max(.8 * g.per, g.hd); g.pop = g.p0 = g.hd / g.per * w / P.WORK; g.dh = (g.dh || 0) + g.hd - was;
    },
    /* 国ごとの年齢の割合と、国内の移住・GDP。10刻に1回 */
    tickSociety(i) {
      const n = this.s.nat[i], R = this.regsOf[i]; if (!R.length) return; this.setStage(i); const dt = this.perStep() * 10; let b = 0, d = 0, t = 0; for (const r of R) { const v = this.vital(r), h = this.s.reg[r].hd; b += v.birth * h; d += v.death * h; t += h; } n.br = b / t; n.dr = d / t;
      const q = clamp(dt / 20, 0, .3), yo = clamp(.17 + n.br * .0045, .2, .42), el = clamp(.1 - n.dr * .0015, .035, .1); n.yo += (yo - n.yo) * q; n.el += (el - n.el) * q;
      if (R.length > 1) this.migrate(i, dt); this.tickGdp(i);
    },
    /* 混み合った貧しい地域から、土地や仕事に余裕のある地域へ移る */
    migrate(i, dt) {
      const n = this.s.nat[i], l = this.regsOf[i].filter(r => { const g = this.s.reg[r]; return g.occ < 0 && !this.besieged(r) && !(g.reb > 0); }).map(r => { const g = this.s.reg[r]; return { g, x: g.pop / this.popCap(r) - .18 * (this.eff(r) - .7) - (n.cap === r ? .06 : 0) + g.un * .001 }; }); if (l.length < 2) return; const m = l.reduce((a, o) => a + o.x, 0) / l.length, rate = Math.min(.02, P.MOVE * (1 + n.era * .5) * dt); let out = 0, room = 0;
      for (const o of l) { const d = o.x - m; if (d > .02) { const v = o.g.hd * rate * Math.min(1, d * 2); o.v = -v; out += v; } else if (d < -.02) { o.w = -d * o.g.per; room += o.w; } } if (!(out > 0 && room > 0)) return;
      for (const o of l) { const v = o.v || out * (o.w || 0) / room; if (!v) continue; o.g.hd = Math.max(.8 * o.g.per, o.g.hd + v); o.g.pop = o.g.p0 = o.g.hd / o.g.per * this.adults(i) / P.WORK; o.g.mv = (o.g.mv || 0) * .9 + v / dt * .1; }
    },

    // ---- GDP ----------------------------------------------------------
    /* 地域の付加価値（金・毎刻）。農林鉱業・工業・商い・暮らしと行政。工業は原料を差し引く */
    worth(r) {
      const g = this.s.reg[r], o = { agr: 0, ind: 0, com: 0, home: 0 }; if (g.own < 0 || g.occ >= 0) return o; const F = this.regionMul(r), V = P.VALUE;
      for (let j = 0; j < g.f.length; j++) { const D = E.FAC[g.f[j].k], p = this.facOut(r, j, F); for (const k in p) { if (k === 'know') continue; if (k === 'gold') { if (g.f[j].k === 'market') o.com += p[k] * V.com; else o.agr += p[k]; } else o[D.use ? 'ind' : 'agr'] += p[k] * E.GOOD[k].price * V.make; } }
      o.home = g.pop * V.home * g.ctl; return o;
    },
    tickGdp(i) {
      const n = this.s.nat[i], o = { agr: 0, ind: 0, com: 0, home: 0 }; for (const r of this.regsOf[i]) { const w = this.worth(r); for (const k in w) o[k] += w[k]; } o.gov = this.spend(i).total * .6; const tot = o.agr + o.ind + o.com + o.home + o.gov, ppl = this.people(i), unit = tot / Math.max(1, this.popOf(i)), st = this.stage(i);
      const aim = mix(P.RICH, st) * clamp(Math.pow(unit / mix(P.UNIT, st), .7), .5, 2); n.pc = n.pc ? n.pc * (1 + clamp(Math.log(aim / n.pc), -P.PACE, P.PACE) * Math.min(1, this.perStep() * 10)) : aim; const real = n.pc * ppl / 1e4, old = n.eco; // real: 億ドル
      n.eco = { ...o, tot, real, ppl }; n.gh ??= []; const y = this.yearF(); n.gh.push([+y.toFixed(2), +real.toPrecision(5), +ppl.toPrecision(5)]); while (n.gh.length > 60 || n.gh.length > 2 && y - n.gh[1][0] >= 10) n.gh.shift(); if (!old) return;
    },
    eco(i) { if (!this.s.nat[i].eco) this.tickGdp(i); return this.s.nat[i].eco; },
    /* 直近およそ10年の、1年あたりの伸び。{ gdp, ppl }（割合） */
    growth(i) { const h = this.s.nat[i].gh || [], a = h[0], b = h.at(-1); if (!a || b[0] - a[0] < .3) return { gdp: 0, ppl: 0 }; const y = b[0] - a[0], f = k => Math.pow(b[k] / a[k], 1 / y) - 1; return { gdp: f(1), ppl: f(2) }; },
    /* 都市に住む人の割合。農林鉱業のほかで働く人が多いほど高い */
    urban(i) { const n = this.s.nat[i]; let all = 0, town = 0; for (const r of this.regsOf[i]) for (const f of this.s.reg[r].f) { all += f.w; if (E.FAC[f.k].use || f.k === 'market' || f.k === 'school') town += f.w; } return clamp(.02 + (all ? town / all : 0) * mix(P.URBAN, this.stage(i)), .02, .85); },
    /* 読み書きできる人の割合 */
    literacy(i) { const n = this.s.nat[i], b = mix(P.READ, this.stage(i)); return clamp(b * (.45 + .55 * (n.inv?.edu ?? 1)), 0, .98); },
    /* 平均寿命の目安 */
    life(i) { const n = this.s.nat[i]; return clamp(1000 / ((n.dr ?? 38) * .55 + 17) - .5, 18, 72); },
    /* 世界の人口に対するGDPの割合で重みづけした、票や国力に使う大きさ（合計は人口の合計と同じ） */
    weight(i) { const s = this.s, c = this.wg; if (!c || c.t !== s.t) { let p = 0, t = 0; const v = s.nat.map((n, j) => { if (n.dead) return 0; p += this.popOf(j); const x = this.eco(j).real; t += x; return x; }); this.wg = { t: s.t, v: v.map(x => t ? x * p / t : 0) }; } return this.wg.v[i]; },
  });
})(globalThis.MS);
