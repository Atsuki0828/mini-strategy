/* 国の運営のルール：行政力・治安と反乱・地域の方針・補給・贈り物・勝利への道。world.js の World に足す */
(function (G) {
  const E = G.E, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sum = G.World.sum;
  const add = o => { for (const k of Object.getOwnPropertyNames(o)) Object.defineProperty(G.World.prototype, k, Object.getOwnPropertyDescriptor(o, k)); };
  add({
    type(i) { return E.TYPE[this.s.nat[i].type]; },

    // ---- 行政力 -------------------------------------------------------
    admCap(i) { return (E.ADM.base + E.ADM.era * this.s.nat[i].era) * this.m(i, 'adm') * (1 + .35 * (this.s.nat[i].bud.admin - 1) * (this.s.nat[i].era ? 1 : 0)) * (1 + .1 * (this.s.nat[i].inv.edu - 1) + .06 * (this.s.nat[i].inv.works - 1)); },
    admLoad(i) { let v = this.vassals(i).length * E.ADM.vassal; for (const r of this.regsOf[i]) v += this.regLoad(r); return v; },
    over(i) { return Math.max(0, this.admLoad(i) - this.admCap(i)); },

    // ---- 補給 ---------------------------------------------------------
    /* 自国と友好国の土地から何地域離れているか。戦線が伸びるほど維持費と消耗が増える */
    supply() {
      const s = this.s; this.dep = s.nat.map((n, i) => { const d = new Array(s.reg.length).fill(9); if (n.dead) return d; const q = []; s.reg.forEach((g, r) => { const c = this.ctrl(r); if (c >= 0 && this.friendly(i, c)) { d[r] = 0; q.push(r); } }); for (let k = 0; k < q.length; k++) for (const a of this.map.regs[q[k]].adj) if (d[a.id] > d[q[k]] + 1) { d[a.id] = d[q[k]] + 1; q.push(a.id); } return d; });
    },
    depth(a) { return this.dep[a.own]?.[a.r] ?? 0; },

    // ---- 治安と反乱 ---------------------------------------------------
    unrestWhy(r) {
      const g = this.s.reg[r], i = g.own, n = this.s.nat[i], w = [], add = (t, v) => { v = Math.round(v); if (v) w.push([t, v]); }, o = this.over(i), c = this.m(i, 'calm');
      add('行政力の不足', o * E.ADM.unrest * c); const tp = this.taxPain(i); add(tp > 0 ? '重い税' : '軽い税', tp * (tp > 0 ? 24 : 10)); add('宮廷と祭り', this.calmBy(i, 'court')); add('救貧と福祉', this.calmBy(i, 'welfare')); if (g.auto) add('自治', -E.FISCAL.AUTO.CALM); add('戦争の疲れ', n.ww * .5 * c); if (n.hungry) add('飢え', 45); if (n.unpaid > .1) add('給料の未払い', n.unpaid * 20); if (n.cpi > 1.3) add('物価高', Math.min(25, (n.cpi - 1.3) * 18 * c)); if (n.def > 0) add('国家破産', 10); if (n.use?.cloth) add(n.fill.cloth < .8 ? '布の不足' : '布が行き渡る', n.fill.cloth < .8 ? (1 - n.fill.cloth) * 8 * c : -4); if ((n.lux ?? 1) < .98) add('娯楽品の不足', (1 - n.lux) * 24 * c); if (n.luxKinds > 1) add('娯楽品の種類', -Math.min(3, n.luxKinds - 1) * 4); add('砦', -this.count(r, 'fort') * 4); if (this.at(r).some(a => a.own === i && !a.bat)) add('部隊の駐屯', -12); if (n.cap === r) add('首都', -25); return w;
    },
    calm(i) { const R = this.regsOf[i]; if (!R.length) return 0; return Math.round(100 - R.reduce((a, r) => a + this.s.reg[r].un, 0) / R.length); }, // 安定度
    rebels(i) { return this.regsOf[i].filter(r => this.s.reg[r].reb > 0); },
    tickUnrest(r) {
      const s = this.s, g = s.reg[r], i = g.own, n = s.nat[i], guard = this.at(r).some(a => a.own === i && !a.bat); if ((s.e + r) % 5 === 0) { g.ut = clamp(this.unrestWhy(r).reduce((a, x) => a + x[1], 0), 0, 100); }
      const t = g.ut || 0; g.un = g.un < t ? Math.min(t, g.un + .1) : Math.max(t, g.un - (guard ? .26 : .13));
      if (g.reb > 0) { if (!s.arm.some(a => a.own < 0 && a.r === r)) { g.reb = 0; g.un = Math.min(g.un, 25); g.rest = s.e + E.REBEL.rest; if (i === s.me) this.note(`${this.rname(r)}の反乱を鎮めました`, { good: 1, r }); } else if (!s.bat.some(b => b.r === r) && --g.reb <= 0) this.secede(r); return; }
      if (g.un > E.REBEL.at && n.cap !== r && !guard && s.e > Math.max(200, g.rest || 0) && this.rnd() < .006 * (g.un - E.REBEL.at) / 15 && this.rebels(i).length < E.REBEL.max) { g.reb = E.REBEL.time; const k = 2 + g.pop * .14 * (1 - .08 * n.era); this.addArmy(-1, r, { inf: Math.round(k), rng: Math.round(k * .4) }); if (i === s.me) { this.note(`${this.rname(r)}で反乱が起きました`, { bad: 1, r }); } }
    },
    /* 反乱を放っておくと独立し、誰のものでもない土地に戻る */
    secede(r) { const s = this.s, g = s.reg[r], i = g.own, l = s.arm.filter(a => a.own < 0 && a.r === r), k = l.reduce((a, x) => a + sum(x.u), 0); for (const a of l) this.drop(a); g.own = -1; g.occ = -1; g.reb = 0; g.un = 0; g.ctl = 0; g.wild = clamp(Math.round(k * .7), 3, 9); g.rq = []; g.gov = null; g.siege = null; g.f = g.f.filter((f, j) => !f.b && j % 2 === 0); for (const f of g.f) f.w = 0; this.refit(r); this.note(`${this.rname(r)}が${s.nat[i].name}から独立しました`, { bad: i === s.me, r }); this.recalc(); this.ev.push({ type: 'land', r }); this.checkDead(); },

    // ---- 付き合い -----------------------------------------------------
    giftGain(i, j) { return Math.round(11 * Math.pow(.55, this.s.nat[i].gifts[j] || 0) * 10) / 10; },
    giftCost(i) { return 40 * (1 + this.s.nat[i].era); },
    gift(i, j) { if (this.hos[i][j]) return '戦争中です'; if (!this.known(i, j)) return 'まだ接触がありません'; const v = this.giftGain(i, j); if (v < 1.5) return '贈りすぎて喜ばれません。しばらく間を空けましょう'; const c = { gold: this.giftCost(i) }; if (!this.pay(i, c)) return '金が足りません'; this.s.nat[j].stock.gold += c.gold; this.rel(i, j, v); const n = this.s.nat[i]; n.gifts[j] = (n.gifts[j] || 0) + 1; return null; },
    bond(i, j) { const t = this.s.nat[i].since[j]; return t === undefined ? 0 : this.s.t - t; }, // 条約が続いている長さ

    // ---- 勝利への道 ---------------------------------------------------
    project(i) {
      const n = this.s.nat[i], P = E.PROJECT; if (n.era < 4) return '産業時代に始められます'; if (n.expo.left > 0) return 'この段階を準備中です'; if (n.lord >= 0) return '属国は開催できません'; const nd = E.STUDY.EXPO[n.expo.stage]; if (this.eraShare(i, 4) < nd) return `産業時代の研究を${Math.round(nd * 100)}%まで進める必要があります`; const c = this.expoCost(); if (!this.pay(i, c, 'project')) return this.lack(i, c); n.expo.left = this.expoTime(); n.expo.on = 1;
      this.note(`${this.nname(i)}が${P.name}「${P.names[n.expo.stage]}」を始めました（${n.expo.stage + 1}/${P.stage}）`, { bad: i !== this.s.me, r: n.cap }); for (let j = 0; j < this.s.nat.length; j++) if (j !== i && !this.s.nat[j].dead && !this.friendly(i, j)) this.rel(i, j, -6); return null;
    },
    expoCost() { const o = {}, q = Math.pow(this.P, .85); for (const k in E.PROJECT.cost) o[k] = Math.round(E.PROJECT.cost[k] * q); return o; },
    sabDelay() { return Math.round(55 * Math.sqrt(this.P)); },
    expoTime() { return Math.round(E.PROJECT.time * Math.sqrt(this.P)); },
    voteTime() { return Math.round(E.COUNCIL.time * Math.sqrt(this.P)); },
    /* 準備が進まない理由。なければ null */
    expoStop(i) { const n = this.s.nat[i]; if (this.ctrl(n.cap) !== i) return '首都が占領されています'; if (this.calm(i) < E.PROJECT.calm) return `安定度が${E.PROJECT.calm}未満です`; return null; },
    sabotageCost(i) { return { gold: 130 * (1 + this.s.nat[i].era) }; },
    sabotage(i, j) { const a = this.s.nat[i], b = this.s.nat[j]; if (!(b.expo.left > 0)) return '準備中の博覧会がありません'; if (this.friendly(i, j)) return '味方の妨害はできません'; if (a.sab > this.s.t) return `あと${this.yrs(a.sab - this.s.t, 1)}待ちましょう`; if (!this.pay(i, this.sabotageCost(i))) return '金が足りません'; b.expo.left = Math.min(this.expoTime() * 1.5, b.expo.left + this.sabDelay()); a.sab = this.s.t + 160; a.trust = Math.max(0, a.trust - 6); this.rel(i, j, -18); if (j === this.s.me) this.note(`${a.name}が博覧会の準備を妨害しました`, { bad: 1 }); return null; },
    /* 世界会議での支持。国力で重みづけした票の割合と、支持国の一覧 */
    votes(i) { const s = this.s, l = []; let t = 0, v = 0; s.nat.forEach((n, j) => { if (n.dead) return; const q = this.score(j); t += q; if (j === i || this.friendly(i, j) || (s.nat[i].trade[j] && s.nat[i].rel[j] >= E.COUNCIL.rel && !(n.open?.to === i && n.open.until > s.t))) { v += q; if (j !== i) l.push(j); } }); return { f: t ? v / t : 0, l }; },
    voteStop(i, v = this.votes(i)) { const n = this.s.nat[i]; if (n.era < 4) return '産業時代から始まります'; if (this.eraShare(i, 4) < E.STUDY.VOTE) return `産業時代の研究が${Math.round(E.STUDY.VOTE * 100)}%必要です`; if (n.lord >= 0) return '属国は主導できません'; if (v.l.length < E.COUNCIL.friends) return `支持国が${E.COUNCIL.friends}か国必要です`; if (v.f < E.COUNCIL.need) return `支持が${Math.round(E.COUNCIL.need * 100)}%に足りません`; if (this.inWar(i)) return '戦争中は進みません'; return null; },
    win(i, how) { this.sample(); this.s.over = { win: i, how }; this.ev.push({ type: 'over' }); },
    tickGoals(i) {
      const n = this.s.nat[i], s = this.s; if (n.expo.left > 0 && !this.expoStop(i) && --n.expo.left <= 0) { n.expo.left = 0; if (++n.expo.stage >= E.PROJECT.stage) return this.win(i, 'expo'); if (i === s.me) this.note(`${E.PROJECT.name}の次の段階へ進めます`, { good: 1 }); }
      if (s.e % 10 === 0) { const v = this.votes(i), ok = !this.voteStop(i, v); n.vf = v.f; if (ok) { if (!n.vote) this.note(`${this.nname(i)}が${E.COUNCIL.name}で主導権を握りつつあります`, { bad: i !== s.me, good: i === s.me, r: n.cap }); n.vote += 10; if (n.vote >= this.voteTime()) return this.win(i, 'vote'); } else n.vote = Math.max(0, n.vote - (this.inWar(i) && v.f >= E.COUNCIL.need ? 2 : 15)); }
    },
    /* 勝利に最も近い国への警戒度。1以上なら周囲が結束して止めにかかる */
    menace(i) { const n = this.s.nat[i]; if (n.dead) return 0; return Math.max(n.era >= E.WIN_ERA ? this.share(i) / E.WIN_SHARE / .75 : this.share(i) / .42, n.expo.on ? .55 + n.expo.stage * .25 : 0, n.vote / this.voteTime() * 1.6, n.hege ? 2 : 0); },
  });
})(globalThis.MS);
