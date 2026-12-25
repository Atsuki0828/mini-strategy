/* CPU国家の考え。6刻ごとに1国ずつ呼ばれる。プレイヤーと同じ命令だけを使う */
(function (G) {
  const E = G.E, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  G.empireAI = function (w, i) {
    const s = w.s, n = s.nat[i], P = w.type(i), kind = n.type, R = w.regsOf[i], sum = G.World.sum, net = n.net, era = n.era, war = w.inWar(i), dw = E.DIFF[s.diff].war, st = n.stock, adj = r => w.map.regs[r].adj, safe = (c, k = 1.15) => Object.keys(c).every(g => st[g] >= c[g] * k);

    // --- 技術と時代 ---
    if (w.pending(i) >= 0) w.choose(i, E.CULTURE[w.pending(i)][0].k);
    const like = k => P[E.TECH[k].tag] + (E.TECH[k].eff.some(e => e[0] === 'adm' || e[0] === 'calm') ? Math.min(.5, w.over(i) * .12 + (100 - w.calm(i)) * .008) : 0) + (E.TECH[k].eff[0][0] === 'food' && net.food < 1 ? .4 : 0);
    const open = Object.keys(E.TECH).filter(k => !n.tech[k] && E.TECH[k].era <= era && !n.tech[w.rival(k)] && like(k) >= like(w.rival(k))).sort((a, b) => E.TECH[a].era - E.TECH[b].era);
    for (const k of open) if (!w.policyLeft(i, k)) { w.learn(i, k); break; }
    const sell = s.e > w.END * (kind === 'sage' || kind === 'trade' ? .62 : .7) || n.expo.stage > 0 || kind === 'settle' && w.share(i) < .3;
    // 物の売り買いは商人（market.js）に任せ、博覧会に要る物だけ「維持」で計画的にそろえる
    const goal = era === 4 && sell ? w.expoCost() : {}; delete goal.gold; n.keep = {}; for (const g in goal) if (w.unlocked(i, g)) n.keep[g] = Math.ceil(goal[g] * 1.15);
    // 余った金で学者を招く（時代の物資の分は残す）
    if (s.t % 12 === i % 2 * 6) { let need = era === 4 && sell ? w.expoCost().gold : 0; for (const g in goal) if (st[g] < goal[g]) need += (goal[g] - st[g]) * w.buyPrice(i, g); const keep = 200 * (1 + era) + need * 1.1 + (war ? 300 : 0); for (let k = 0; k < (kind === 'trade' ? 6 : 3) && st.gold > keep + w.knowPrice(i) * ({ trade: 1, war: 1.4, settle: 3, sage: 8 })[kind]; k++) w.buyKnow(i); }
    if (era === 4 && sell && !(n.expo.left > 0) && (!war || n.expo.stage) && s.e > w.END * .6) w.project(i);

    // --- 内政 ---
    const free = []; for (const r of R) for (const a of adj(r)) if (s.reg[a.id].own < 0 && !s.reg[a.id].set && w.cross(i, a) && !free.includes(a.id)) free.push(a.id);
    const room = w.admCap(i) - w.admLoad(i), reach = { settle: -1.6, war: -2, trade: -2, sage: -.8 }[kind]; if (free.length && net.food > -.5 && st.food > 40 && room > reach) { free.sort((a, b) => w.settleCost(i, a).food - w.settleCost(i, b).food + (w.map.regs[a].land === 'mountain' ? 20 : 0) - (w.map.regs[b].land === 'mountain' ? 20 : 0)); const c = w.settleCost(i, free[0]); if (safe(c, 1.05)) w.settle(i, free[0]); }
    // 経済は代官（world.govern）が回す。ここでは兵営と砦だけを決める
    if (s.t % 30 === (i * 6) % 30) {
      const camps = R.reduce((a, r) => a + w.count(r, 'camp', false), 0), wantCamp = w.cap(i) < 8 + R.length * (kind === 'war' ? 2 : 1.5) * P.war || !camps;
      const pick = (k, f) => { const l = R.filter(r => s.reg[r].occ < 0 && !w.facError(i, r, k) && f(r)).sort((a, b) => s.reg[b].pop - s.reg[a].pop); for (const r of l) { const p = w.bestSpot(r, k); if (p && safe(w.facCost(i, r, k), war ? 1.6 : 1.25) && !w.build(i, r, k, p.x, p.y)) return true; } return false; };
      if (wantCamp && camps < 2 + R.length / 2) pick('camp', () => true);
      else if (st.stone > 120 + era * 60) pick('fort', r => adj(r).some(a => { const c = s.reg[a.id].own; return c >= 0 && c !== i && !w.friendly(i, c); }) && (w.count(r, 'fort', false) < 1 || r === n.cap || war));
    }

    // --- 徴兵 ---
    const wilds = [...new Set(R.flatMap(r => adj(r).filter(e => s.reg[e.id].own < 0 && s.reg[e.id].wild > 0 && w.cross(i, e)).map(e => e.id)))], reb = w.rebels(i), hunt = kind === 'war' && room > reach && wilds.length ? Math.min(...wilds.map(r => s.reg[r].wild)) * 2 + 2 : 0;
    const threat = Math.max(0, ...s.nat.map((m, j) => j !== i && !m.dead && !w.friendly(i, j) && n.rel[j] < 25 && w.known(i, j) ? w.pow(j) : 0)), want = Math.min(w.cap(i), Math.max(3 + R.length * .6, hunt, reb.length ? 7 + era * 3 : 0, war ? w.cap(i) : 0, threat > w.pow(i) * 1.1 ? w.cap(i) * .9 : w.cap(i) * (kind === 'war' && st.gold > 130 && net.gold > 0 ? .58 : Math.min(.6, .48 * P.war))));
    if (s.t % 60===0 && w.army(i)<want && st.gold>60 && st.food>65 && s.arm.filter(a=>a.own===i&&a.corps).length<2) {
      const r=R.find(r=>w.count(r,'camp')&&!s.reg[r].rq.length);
      if (r!==undefined) {
        const best=w.reco(i).map(x=>({t:x.t,c:w.draft(x.t)})).filter(x=>w.has(i,w.specCost(i,x.c))).sort((x,y)=>w.corpsWorth(i,y.c)-w.corpsWorth(i,x.c));
        if(best.length) w.enlist(i,r,w.ensureTpl(i,best[w.rnd()*Math.min(3,best.length)|0].t));
      }
    }
    if (w.army(i) < want && (war || n.unpaid < .1 && n.infl < 1.6) && st.food > 45 && (net.gold > -.6 || st.gold > 120 + (war ? 0 : 60)) && net.food > (hunt ? -.4 : .25)) { const c = R.filter(r => w.count(r, 'camp') && s.reg[r].occ < 0 && s.reg[r].rq.length < 3).sort((a, b) => s.reg[b].pop - s.reg[a].pop)[0]; if (c !== undefined) { const t = { inf: 0, rng: 0, cav: 0, sie: 0 }; for (const a of s.arm) if (a.own === i) for (const k of E.ROLES) t[k] += a.u[k]; const T = sum(t) + 1, mix = { inf: .4, rng: .3, cav: n.cult.includes('steppe') ? .35 : .2, sie: .12 }; for (const k of E.ROLES.slice().sort((a, b) => t[a] / T - mix[a] - (t[b] / T - mix[b]))) if (!w.recruit(i, c, k)) break; } }
    if (s.t % 120 === i * 6 && st.gold > 150 + 100 * n.era && !war) for (const t of w.tpls(i, true)) if (w.unitsOf(i, t.k).length && (w.better(i, t.k) || w.unitsOf(i, t.k, true).length)) w.upgradeTpl(i, t.k);
    if (n.hungry > 4 || (!war && (net.food < -1 && st.food < 30 || w.army(i) > R.length * 1.5 + 3 && (n.unpaid > .2 || n.infl > 1.8 || n.debt > w.debtLimit(i) * .7 && n.debt > 50) && w.rnd() < .25))) { const a = s.arm.filter(a => a.own === i && !a.bat).sort((a, b) => sum(a.u) - sum(b.u))[0]; if (a) w.disband(a.id); }

    // --- 外交 ---
    if (s.t % (6 * Math.max(8, s.nat.length)) === i * 6) diplomacy(w, i, dw, free.length ? 0 : clamp(room, 0, 8));

    // --- 軍の動き ---
    for (const r of new Set(s.arm.filter(a => a.own === i && !a.bat && !a.path.length).map(a => a.r))) w.merge(r, i);
    const mine = s.arm.filter(a => a.own === i && !a.bat && !a.flee), sc = r => { let p = 0; for (const a of w.at(r)) if (a.own >= 0 && w.hos[i][a.own]) p += w.strength(a); const g = s.reg[r], o = w.ctrl(r); return p * E.LAND[w.map.regs[r].land].def * (o >= 0 && g.occ < 0 ? 1 + .16 * w.count(r, 'fort') : 1); };
    if (war) {
      const tg = []; s.reg.forEach((g, r) => { const c = w.ctrl(r), inv = (g.own === i || w.friendly(i, g.own)) && (w.at(r).some(a => a.own >= 0 && w.hos[i][a.own]) || (c >= 0 && w.hos[i][c])); if (c >= 0 && w.hos[i][c] || inv) tg.push([r, inv]); });
      for (const a of mine) { if (a.path.length && s.t % 36 && w.canEnter(i, a.path.at(-1))) continue; if (a.mor < .55) { if (w.ctrl(a.r) !== i) { const h = R.filter(r => s.reg[r].occ < 0).sort((x, y) => dist(w, x, a.r) - dist(w, y, a.r))[0]; if (h !== undefined) w.march(a.id, h); } continue; } if (s.reg[a.r].siege?.by === i && !sc(a.r)) { if (!a.path.length && s.reg[a.r].siege.p > .2 && w.rnd() < .35 && w.assaultOdds(i, a.r) > (kind === 'war' ? .85 : .92)) w.assault(i, a.r); continue; } const p = w.strength(a), sp = w.siegePow([a]); let b = -1, bv = -1e9; for (const [r, inv] of tg) { const e = sc(r), d = dist(w, a.r, r), gp = !inv && w.ctrl(r) >= 0 && w.hos[i][w.ctrl(r)] ? w.garPow(r) : 0; if (e * 1.12 > p || (gp && sp < gp * .75)) continue; const lost = s.reg[r].occ >= 0 && inv, big = e > p * .3 || s.reg[r].siege, v = (inv ? lost || big ? 58 : 12 : 30) + (a.path.length && a.path.at(-1) === r ? 14 : 0) - (mine.some(x => x !== a && x.path.at(-1) === r) ? 16 : 0) + (s.nat[s.reg[r].own].cap === r ? 12 : 0) - d * .075 - w.count(r, 'fort') * 9 - gp / Math.max(1, sp) * 14 + (e ? 12 : 0); if (v > bv) { const q = w.path(a, r); if (q || a.r === r) { bv = v; b = r; } } } if (b >= 0) w.march(a.id, b); else if (mine.length > 1) { const o = mine.filter(x => x !== a).sort((x, y) => w.strength(y) - w.strength(x))[0]; if (o && o.r !== a.r) w.march(a.id, o.r); } }
    } else for (const a of mine) { if (a.path.length) continue; const rb = reb.filter(r => { const x = w.at(r).filter(q => q.own < 0); return !x.length || w.strength(a) > x.reduce((t, q) => t + w.strength(q), 0) * E.LAND[w.map.regs[r].land].def * .95; }).sort((x, y) => dist(w, x, a.r) - dist(w, y, a.r))[0]; if (rb !== undefined) { w.march(a.id, rb); continue; }
      const wr = room > reach && a.mor > .85 ? wilds.filter(r => !s.reg[r].set && w.strength(a) > s.reg[r].wild * 1.45 * .8 * E.LAND[w.map.regs[r].land].def * (kind === 'war' ? 1.2 : 1.6)).sort((x, y) => s.reg[x].wild - s.reg[y].wild || dist(w, x, a.r) - dist(w, y, a.r))[0] : undefined; if (wr !== undefined && net.food > -.6) { w.march(a.id, wr); continue; }
      const hot = R.filter(r => s.reg[r].un > 46 && r !== n.cap && !w.at(r).some(q => q.own === i)).sort((x, y) => s.reg[y].un - s.reg[x].un)[0]; if (hot !== undefined && s.reg[a.r].un < 30) { w.march(a.id, hot); continue; } if (sum(a.u) < 4 && a.r !== n.cap) { w.march(a.id, n.cap); continue; } if (s.t % 60 === 0) { const b = R.filter(r => adj(r).some(x => { const o = s.reg[x.id].own; return o >= 0 && !w.friendly(i, o); })); if (b.length) w.march(a.id, b[w.rnd() * b.length | 0]); } }
  };
  const dist = (w, a, b) => w.rdist(a, b);

  /* 宣戦の目的。土地に余裕がなければ、金や通商、属国化をねらう */
  function goalAI(w, i, t, hunger) {
    const n = w.s.nat[i], kind = n.type, m = w.regsOf[t].length, room = w.admCap(i) - w.admLoad(i); if (kind === 'war') return m <= 5 && room < -1.5 && n.lord < 0 ? 'vassal' : 'land'; if (room > -1 && (kind === 'settle' || hunger > 2)) return 'land';
    if (kind === 'trade' && w.route(i, t).why !== 'far' && w.rnd() < .5) return 'open'; return w.s.nat[t].stock.gold > 250 && w.rnd() < .5 ? 'gold' : 'land';
  }
  /* 通商相手の入れ替え・契約・商館・禁輸 */
  function tradeAI(w, i, L, ask) {
    const s = w.s, n = s.nat[i], pals = Object.keys(n.trade).map(Number); L.sort((a, b) => w.worth(i, b) - w.worth(i, a)); if (n.era < 1) return;
    if (pals.length >= 2 + n.era) { const j = pals.find(j => !w.route(i, j).ok && !w.friendly(i, j)); if (j !== undefined && w.rnd() < .12) w.cancel(i, j, 'trade'); }
    if (w.cons(i).length < 2) for (const j of pals) { if (w.rnd() > (j === s.me ? .06 : .2) || !w.route(i, j).ok) continue; const l = w.match(i, j).filter(g => !w.conError(i, j, { g, k: 0, rate: 1, dir: 'buy' })); if (!l.length) continue; const g = l[w.rnd() * l.length | 0]; if ([1, 1.1].some(rate => { const o = { g, k: n.era > 2 ? 1 : 0, rate, dir: 'buy' }; return n.stock.gold > 150 && (j === s.me ? w.spare(j, g) > 0 : w.judge(i, j, 'con', o).v >= 0) && ask(j, 'con', o); })) break; }
    if (n.stock.gold > w.postCost(i).gold * 3 && !w.inWar(i) && w.rnd() < .25) { let b = -1, bv = 0; for (const j of pals) if (w.route(i, j).ok && n.rel[j] >= 0) for (const r of w.regsOf[j]) { const v = s.reg[r].pop * (w.map.regs[r].coast ? 1.25 : 1); if (v > bv && !w.postError(i, r)) { bv = v; b = r; } } if (b >= 0) w.openPost(i, b); }
    // 禁輸は険悪な相手か、同盟国の敵にだけ。期限つきで、同時に1か国まで
    if (!Object.keys(n.emb).length && w.rnd() < .1) { const j = L.find(j => !n.trade[j] && !w.embError(i, j, true) && (n.rel[j] < -50 || n.rel[j] < 0 && L.some(k => n.ally[k] && w.hos[k][j]))); if (j !== undefined) w.embargo(i, j, 'all', s.t + 500); }
    for (const j in n.emb) if (n.rel[j] > -15) delete n.emb[j];
  }
  /* hunger: 治める余力があるのに空き地がない度合い。大きいほど隣国の土地をねらう */
  function diplomacy(w, i, dw, hunger) {
    const s = w.s, n = s.nat[i], P = w.type(i), kind = n.type, L = s.nat.map((m, j) => j).filter(j => j !== i && !s.nat[j].dead && w.known(i, j)), ask = (j, t, o) => { if (j !== s.me) return w.judge(i, j, t, o).v >= 0 && !w.propose(i, j, t, o); if (n.cool?.[j + t] > s.t) return false; return !w.propose(i, j, t, o); };
    for (const x of s.war.filter(x => x.a[0] === i || x.d[0] === i)) { // 講和
      const j = x.a[0] === i ? x.d[0] : x.a[0], sc = w.warScore(x, i), age = s.t - x.t; if (age < 50) continue; if (x.a[0] === i && x.goal && x.goal !== 'land' && age < 500 && sc > -25) { const o = x.goal === 'gold' ? { gold: [800, 300, 100].find(v => v < s.nat[j].stock.gold * 1.2 && w.judge(i, j, 'peace', { gold: v }).v >= 0) } : { [x.goal]: 1 }; if (sc > 8 && o[x.goal] && w.judge(i, j, 'peace', o).v >= 0) ask(j, 'peace', o); continue; } const side = x.a[0] === i ? x.a : x.d, occ = w.regsOf[j].filter(r => side.includes(s.reg[r].occ));
      if (sc > 45 && n.lord < 0 && s.nat[j].lord !== i && x.a.concat(x.d).length && w.regsOf[j].length <= (kind === 'war' ? 12 : 6) && w.vassals(i).length < 4 && (kind === 'war' || w.over(i) > 0) && w.judge(i, j, 'peace', { vassal: 1 }).v >= 0) ask(j, 'peace', { vassal: 1 }); else if (sc > 15 && occ.length) { const regs = [], most = Math.max(1, Math.floor(4.5 - w.over(i))); for (const r of occ.sort((a, b) => dist(w, a, n.cap) - dist(w, b, n.cap))) { if (w.judge(i, j, 'peace', { regs: [...regs, r] }).v >= 0 && regs.length < most) regs.push(r); } const all = occ.length === w.regsOf[j].length; if (kind === 'war' && sc < 85 && age < 240 && !all) continue; if (regs.length >= Math.min(4, most, occ.length) || all || age > 320) { if (regs.length) ask(j, 'peace', { regs }); } } else if (sc < -25) { const lost = w.regsOf[i].filter(r => (side === x.a ? x.d : x.a).includes(s.reg[r].occ)).slice(0, sc < -60 ? 3 : 1); ask(j, 'peace', { give: lost }); } else if (age > 260) ask(j, 'peace', {});
    }
    if (n.lord >= 0) { if (w.pow(i) > w.pow(n.lord) * .8 && n.rel[n.lord] < 0 && w.rnd() < .3) w.cancel(i, n.lord, 'lord'); return; }
    tradeAI(w, i, L, ask);
    for (const j of L) { const v = n.rel[j]; if (w.hos[i][j]) continue; if (!n.trade[j] && v > -10 && w.route(i, j).ok && w.rnd() < .5 * P.gold) ask(j, 'trade'); else if (!(n.nap[j] > s.t) && v > 12 && w.rnd() < (kind === 'war' ? .06 : kind === 'trade' ? .4 : .16)) ask(j, 'nap'); else if (!n.ally[j] && v > 38 && Object.keys(n.ally).length < 2 && w.rnd() < .35) ask(j, 'ally'); }
    if (kind === 'trade' || n.era >= 3 && n.vf > .42) { const pal = L.filter(j => !w.hos[i][j] && !w.friendly(i, j) && n.rel[j] > -30 && n.rel[j] < E.COUNCIL.rel + 8 && w.giftGain(i, j) > 5).sort((a, b) => w.score(b) * (n.rel[b] + 60) - w.score(a) * (n.rel[a] + 60))[0]; if (pal !== undefined && n.stock.gold > w.giftCost(i) * (n.era >= 3 ? 2.5 : 4)) w.gift(i, pal); }
    const host = L.filter(j => s.nat[j].expo.left > 0 && !w.friendly(i, j) && n.rel[j] < 40).sort((a, b) => s.nat[b].expo.stage - s.nat[a].expo.stage)[0]; if (host !== undefined && n.stock.gold > w.sabotageCost(i).gold * 2.5 && w.rnd() < .2 + s.nat[host].expo.stage * .1) w.sabotage(i, host);
    const big = L.filter(j => w.menace(j) > .95 && !w.hos[i][j] && !w.friendly(i, j)).sort((a, b) => w.menace(b) - w.menace(a))[0]; // 強大な国への包囲網
    if (big !== undefined) for (const j of L) if (j !== big && j !== s.me && !w.friendly(i, j) && !w.hos[i][j] && n.rel[j] > -20) w.rel(i, j, 7);
    if (n.lord < 0 && L.length) for (const j of L) if (w.regsOf[j].length <= 4 && j !== s.me && w.judge(i, j, 'vassal').v >= 0 && !w.dipError(i, j, 'vassal')) { w.accept(i, j, 'vassal'); break; }
    if (s.e < 620 || w.inWar(i) || n.hungry || n.stock.food < 60 || n.adv || w.calm(i) < (kind === 'war' ? 52 : 66) || n.vote > 60) return; // 宣戦
    let t = -1, tv = 0; for (const j of L) { if (j === s.me && s.e < E.DIFF[s.diff].calm * w.P || w.dipError(i, j, 'war') || n.ally[j] || n.nap[j] > s.t || n.trade[j] && n.rel[j] > (kind === 'war' ? 48 : 30) || s.nat[j].lord === i) continue; if (!w.regsOf[i].some(r => w.map.regs[r].adj.some(a => s.reg[a.id].own === j && w.cross(i, a)))) continue; const q = w.pow(i) * (kind === 'war' && n.stock.gold > 200 ? Math.min(1.5, w.cap(i) / Math.max(1, w.army(i))) : 1) / (w.side(j) + 1), busy = w.inWar(j) ? .9 : 1, v = q * busy * (1 - n.rel[j] / 130) * (.6 + .4 * P.war) * (j === s.me ? dw : 1) * (j === big ? 1 + .6 * Math.min(2, w.menace(j)) : 1) * (w.over(i) > 2 ? .8 : 1) * (1 + hunger * (kind === 'war' ? .1 : .035)); if (q > (kind === 'war' ? 1.15 : 1.3) && v > tv) { tv = v; t = j; } }
    if (t >= 0 && tv > 1.05 && w.rnd() < .5) w.declare(i, t, goalAI(w, i, t, hunger));
  }
})(globalThis.MS);
