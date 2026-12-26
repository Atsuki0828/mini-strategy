/* 戦争の細かい決まり：包囲と守備隊・占領地の産出・兵の補充・敵地での消耗。world.js の World に足す。画面には触らない */
(function (G) {
  const E = G.E, sum = o => Object.values(o).reduce((a, b) => a + b, 0), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const add = o => { for (const k of Object.getOwnPropertyNames(o)) Object.defineProperty(G.World.prototype, k, Object.getOwnPropertyDescriptor(o, k)); };
  add({
    /* 包囲されているか（敵の部隊が居座っていて、まだ落ちていない） */
    besieged(r) { const g = this.s.reg[r]; return !!g.siege && g.occ < 0; },
    /* 守備隊の上限。人口・砦・時代で増え、首都は厚い。占領地を守るのは占領国の少ない守備隊 */
    garMax(r) {
      const g = this.s.reg[r], W = E.WAR.GAR, c = this.ctrl(r); if (c < 0) return 0; const f = g.occ >= 0 ? 0 : this.count(r, 'fort') * this.m(g.own, 'fort');
      return (W.base + g.pop * W.pop + f * W.fort) * (1 + W.era * this.gen(c, 'inf')) * (g.occ < 0 && this.s.nat[g.own].cap === r ? W.cap : 1) * (g.occ >= 0 ? W.occ : 1);
    },
    gar(r) { const g = this.s.reg[r]; if (g.gar === undefined || g.gar === null) g.gar = this.garMax(r); return Math.min(g.gar, this.garMax(r)); },
    /* 包囲する力。攻城兵器が特に強い */
    siegePow(l) { let p = 0; for (const a of l) { for (const k of E.ROLES) if (a.u[k]) p += a.u[k] * (a.corps ? (['engineer','ram'].includes(this.C(a.corps).type)?1.65:this.C(a.corps).atk)*(this.C(a.corps).doctrine.siege||1):1) * E.WAR.SIEGE[k] * (a.kit || a.xp ? this.gearPower(a,k,true) : 1) * E.ERA[this.unitEra(a, k)].pow * (1 + (a.xp || 0) * .015) * this.m(a.own, k) * (.5 + .5 * a.mor); } return p; },
    /* 守備隊の強さ（包囲する力と同じ物差し） */
    garPow(r) { const c = this.ctrl(r); return c < 0 ? 0 : this.gar(r) * E.ERA[this.gen(c, 'inf')].pow; },
    besiegers(r) { const c = this.ctrl(r); if (c < 0) return []; return this.at(r).filter(a => !a.bat && !a.path.length && a.own >= 0 && this.hos[a.own][c]); },
    /* 画面に出す包囲の見込み */
    siegeInfo(r) {
      const g = this.s.reg[r], l = this.besiegers(r), P = this.siegePow(l), Gp = this.garPow(r), M = this.garMax(r) || 1, rate = this.siegeRate(r, l, P, Gp);
      return { by: g.siege?.by ?? -1, p: clamp(1 - this.gar(r) / M, 0, 1), P, G: Gp, gar: this.gar(r), max: M, ok: rate > 0, eta: rate > 0 ? Math.ceil(this.gar(r) / rate) : Infinity, need: Gp * E.WAR.MIN };
    },
    /* 1刻に削れる守備兵の数。兵が少なすぎると（守備の MIN 倍未満）まったく進まない */
    siegeRate(r, l, P = this.siegePow(l), Gp = this.garPow(r)) {
      if (!l.length || P < Gp * E.WAR.MIN) return 0; const g = this.s.reg[r], f = g.occ >= 0 ? 0 : this.count(r, 'fort') * this.m(g.own, 'fort'), sie = l.reduce((s, a) => s + a.u.sie, 0);
      const v = E.WAR.DMG * P * (1 + E.WAR.SIE_FORT * Math.min(sie, 2 + f * 2)) / (1 + E.WAR.FORT * f) / E.ERA[this.gen(this.ctrl(r), 'inf')].pow; return v / (1 + v * E.WAR.SLOW / (this.garMax(r) || 1));
    },
    tickSiege(r) {
      const g = this.s.reg[r], c = this.ctrl(r); if (c < 0) return; const l = this.besiegers(r), def = this.at(r).some(a => a.own >= 0 && !a.bat && this.friendly(c, a.own));
      if (!l.length || def) { if (g.siege && !this.at(r).some(a => a.own >= 0 && this.hos[a.own][c])) g.siege = null; return; }
      if (!g.siege || !l.some(a => a.own === g.siege.by)) { g.siege = { by: l[0].own, p: 0, hurt: 0 }; if (g.own === this.s.me && g.occ < 0) { this.note(`${this.rname(r)}が${this.s.nat[l[0].own].name}に包囲されました`, { bad: 1, r }); this.ev.push({ type: 'siege', r }); } }
      const P = this.siegePow(l), Gp = this.garPow(r), rate = this.siegeRate(r, l, P, Gp); this.hurt(c, l[0].own, Math.min(rate, this.gar(r)), 'gar'); g.gar = Math.max(0, this.gar(r) - rate); g.siege.p = clamp(1 - g.gar / (this.garMax(r) || 1), 0, 1);
      // 守備隊の反撃：包囲側が少しずつ倒れる
      g.siege.hurt = (g.siege.hurt || 0) + Math.min(.4, E.WAR.BITE * this.gar(r)); while (g.siege.hurt >= 1) { g.siege.hurt -= 1; const a = l.sort((x, y) => sum(y.u) - sum(x.u))[0], k = ['inf', 'rng', 'cav', 'sie'].find(k => a.u[k] > 0); if (k) { this.hurt(a.own, c, Math.min(1, a.u[k])); a.u[k] = Math.max(0, Math.round((a.u[k] - 1)*10)/10); this.trimGear(a); } if (!sum(a.u)) this.drop(a); }
      if (g.gar <= 0) this.capture(r, g.siege.by);
    },
    /* 強襲の相手は今の守備隊 */
    garrison(r) { const q = this.gar(r); return { inf: Math.max(1, Math.round(q * .6)), rng: Math.round(q * .4) }; },
    /* 占領したときに持ち去れる物資。少なめで、上限は一定 */
    loot(r) { const g = this.s.reg[r], q = 1 + this.s.nat[g.own].era * .5, L = E.WAR.LOOT; return { gold: Math.round(Math.min(L.gold, g.pop * 1.2 * q)), food: Math.round(Math.min(L.food, g.pop * 1.6 * q)) }; },
    /* 進んだ敵の土地を落とすと、職人や書物から学べる */
    learnFrom(by, r) { const a = this.s.nat[by], b = this.s.nat[this.s.reg[r].own], gap = Object.keys(b.sd).length - Object.keys(a.sd).length; return gap > 0 ? Math.round(E.STUDY.COST[a.era] * this.KP * E.WAR.LOOT.know * Math.min(3, 1 + gap / 8)) : 0; },
    /* 占領地の産出のうち占領国に入る分。占領が長く不満が高いと半分になる */
    occOut(i) { const o = {}; for (let r = 0; r < this.s.reg.length; r++) { const g = this.s.reg[r]; if (g.occ !== i || g.own < 0) continue; const p = this.output(r, true), q = E.WAR.OCC_OUT * (g.un > 60 ? .5 : 1); for (const k in p) if (k !== 'know' && p[k] > 0) o[k] = (o[k] || 0) + p[k] * q; } return o; },
    /* 自国内で止まっている部隊は、兵営があれば費用を払って減った兵を少しずつ補充する */
    reinforce(i) {
      const n = this.s.nat[i], R = E.WAR.REIN; if ((this.s.e + i) % R.every) return; if (!this.regsOf[i].some(r => this.count(r, 'camp'))) return;
      for (const a of this.s.arm) { if (a.own !== i || a.norein || a.bat || a.path.length || this.ctrl(a.r) !== i || this.besieged(a.r) || !a.pk) continue; const g = this.s.reg[a.r]; if (g.pop < 2 || this.army(i) >= this.cap(i)) continue;
        const k = E.ROLES.filter(k => (a.pk[k] || 0) - a.u[k] > .05 && (a.corps || this.gen(i, k) >= 0)).sort((x, y) => (a.pk[y] - a.u[y]) - (a.pk[x] - a.u[x]))[0]; if (!k) continue;
        const add = Math.min(1, Math.round((a.pk[k] - a.u[k])*10)/10); // 1回に最大10名、費用は人数に比例
        const c = a.corps ? this.specialistCost(i,a.corps) : this.unitCost(i, k); for (const x in c) c[x] = Math.ceil(c[x] * R.cost * add); if (!this.pay(i, c, 'fill')) continue; const t = sum(a.u); a.u[k] = Math.round((a.u[k] + add)*10)/10; a.xp = ((a.xp || 0) * t + this.startXp(a.corps) * add) / (t + add); a.mor = (a.mor * t + .7*add) / (t + add); g.pop -= this.draftPop(a.r, add); this.fitPop(a.r); }
    },
    /* 減った兵の数（補充できる数） */
    lost(a) { if (!a.pk) return 0; let x = 0; for (const k of E.ROLES) x += Math.max(0, (a.pk[k] || 0) - a.u[k]); return Math.round(x*10)/10; },
  });
})(globalThis.MS);
