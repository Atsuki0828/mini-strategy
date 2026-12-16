/* CPU国家の考え。6刻ごとに1国ずつ呼ばれる。プレイヤーと同じ命令だけを使う */
(function (G) {
  const E = G.E;
  G.empireAI = function (w, i) {
    const s = w.s, n = s.nat[i], P = E.NATION[i].ai, R = w.regsOf[i], sum = G.World.sum, net = n.net, era = n.era, war = w.inWar(i), dw = E.DIFF[s.diff].war, st = n.stock, adj = r => w.map.regs[r].adj, safe = (c, k = 1.15) => Object.keys(c).every(g => st[g] >= c[g] * k);

    // --- 技術と時代 ---
    if (w.pending(i) >= 0) w.choose(i, E.CULTURE[w.pending(i)][0].k);
    const open = Object.keys(E.TECH).filter(k => !n.tech[k] && E.TECH[k].era <= era).sort((a, b) => E.TECH[a].know - E.TECH[b].know), need = w.techDone(i, era) < E.TECH_NEED;
    if (open.length && (need || era === 4 || n.know > (E.ERA[era + 1]?.know || 0) * 1.25)) w.learn(i, open[0]);
    const nx = E.ERA[era + 1]; w.advance(i);
    // 時代に必要な物資は市場で計画的にそろえる
    const goal = { ...(nx ? nx.cost : E.PROJECT.cost) }; delete goal.gold; delete goal.know;
    for (const g of E.GOODS) { if (g === 'gold' || !w.unlocked(i, g)) continue; const want = Math.max(goal[g] || 0, { food: 70, wood: 60, stone: 50, copper: era < 2 ? 25 : 0, horse: 20, iron: era >= 2 ? 40 : 0, spice: 0, coal: era >= 4 ? 40 : 0 }[g] * (1 + era * .4)), spare = st.gold - (nx?.cost.gold || 0) * .6; if (st[g] < want * .95 && spare > 45 && (net[g] < .6 || (goal[g] && n.know > nx?.know * .5))) w.deal(i, g, Math.min(12, want - st[g])); else if (st[g] > want * 1.7 + 80 && (s.price[g] > E.GOOD[g].price * .75 || st.gold < 40)) w.deal(i, g, -20); }
    if (era === 4 && !n.proj && !war && s.t > 8400) w.project(i);

    // --- 内政 ---
    const free = []; for (const r of R) for (const a of adj(r)) if (s.reg[a.id].own < 0 && !s.reg[a.id].set && (!a.sea || era >= 1) && !free.includes(a.id)) free.push(a.id);
    if (free.length && net.food > -.5 && st.food > 40) { free.sort((a, b) => w.settleCost(i, a).food - w.settleCost(i, b).food + (w.map.regs[a].land === 'mountain' ? 20 : 0) - (w.map.regs[b].land === 'mountain' ? 20 : 0)); const c = w.settleCost(i, free[0]); if (safe(c, 1.05)) w.settle(i, free[0]); }
    const saving = free.length && R.length < 5 && s.t < 900;
    if (!saving || net.food < 0) {
      const starve = net.food < .4; const l = []; for (const r of R) { const g = s.reg[r]; if (g.q || g.occ >= 0) continue; for (const k in E.BLD) { if (g.bld[k] >= E.BLD_MAX[era]) continue; const border = adj(r).some(a => { const c = s.reg[a.id].own; return c >= 0 && c !== i && !w.friendly(i, c); }); let v = { farm: starve ? 9 : net.food < 1 + R.length * .12 ? 3.2 : .7, work: 1.3 * (w.unlocked(i, w.map.regs[r].good) ? 1.2 : .6), market: 1.3 * P.gold, school: 1.45 * P.know, camp: w.cap(i) < 10 + R.length * 1.6 ? .8 * P.war : .3 * P.war, fort: border ? .75 : .08 }[k]; v *= (.4 + g.pop / 14) * g.ctl / Math.pow(1.55, g.bld[k]); l.push([v, r, k]); } }
      l.sort((a, b) => b[0] - a[0]); for (const [v, r, k] of l.slice(0, 3)) if (v > .12 && safe(w.bldCost(r, k), starve && k === 'farm' ? 1 : war ? 1.5 : 1.1) && !w.construct(i, r, k)) break;
    }

    // --- 徴兵 ---
    const threat = Math.max(0, ...s.nat.map((m, j) => j !== i && !m.dead && !w.friendly(i, j) && n.rel[j] < 25 && w.known(i, j) ? w.pow(j) : 0)), want = Math.min(w.cap(i), Math.max(3 + R.length * .8, war ? w.cap(i) : 0, threat > w.pow(i) * 1.1 ? w.cap(i) * .9 : w.cap(i) * .55 * P.war));
    if (w.army(i) < want && st.food > 45 && (net.gold > -.6 || st.gold > 120) && net.food > .25) { const c = R.filter(r => s.reg[r].bld.camp && s.reg[r].occ < 0 && s.reg[r].rq.length < 3).sort((a, b) => s.reg[b].pop - s.reg[a].pop)[0]; if (c !== undefined) { const t = { inf: 0, rng: 0, cav: 0, sie: 0 }; for (const a of s.arm) if (a.own === i) for (const k of E.ROLES) t[k] += a.u[k]; const T = sum(t) + 1, mix = { inf: .4, rng: .3, cav: n.cult.includes('steppe') ? .35 : .2, sie: .12 }; for (const k of E.ROLES.slice().sort((a, b) => t[a] / T - mix[a] - (t[b] / T - mix[b]))) if (!w.recruit(i, c, k)) break; } }
    if (n.hungry > 4 || (!war && (net.food < -1 && st.food < 30 || w.army(i) > w.cap(i) * 1.2 && st.gold < 0))) { const a = s.arm.filter(a => a.own === i && !a.bat).sort((a, b) => sum(a.u) - sum(b.u))[0]; if (a) w.disband(a.id); }

    // --- 外交 ---
    if (s.t % 48 === i * 6) diplomacy(w, i, dw);

    // --- 軍の動き ---
    for (const r of new Set(s.arm.filter(a => a.own === i && !a.bat && !a.path.length).map(a => a.r))) w.merge(r, i);
    const mine = s.arm.filter(a => a.own === i && !a.bat && !a.flee), sc = r => { let p = 0; for (const a of w.at(r)) if (a.own >= 0 && w.hos[i][a.own]) p += w.strength(a); const g = s.reg[r], o = w.ctrl(r); return p * E.LAND[w.map.regs[r].land].def * (o >= 0 && g.occ < 0 ? 1 + .16 * g.bld.fort : 1); };
    if (war) {
      const tg = []; s.reg.forEach((g, r) => { const c = w.ctrl(r), inv = (g.own === i || w.friendly(i, g.own)) && (w.at(r).some(a => a.own >= 0 && w.hos[i][a.own]) || (c >= 0 && w.hos[i][c])); if (c >= 0 && w.hos[i][c] || inv) tg.push([r, inv]); });
      for (const a of mine) { if (a.path.length && s.t % 12) continue; if (a.mor < .55) { if (w.ctrl(a.r) !== i) { const h = R.filter(r => s.reg[r].occ < 0).sort((x, y) => dist(w, x, a.r) - dist(w, y, a.r))[0]; if (h !== undefined) w.march(a.id, h); } continue; } if (s.reg[a.r].siege?.by === i && !sc(a.r)) continue; const p = w.strength(a); let b = -1, bv = -1e9; for (const [r, inv] of tg) { const e = sc(r), d = dist(w, a.r, r); if (e * 1.08 > p) continue; const v = (inv ? 60 : 30) + (s.nat[s.reg[r].own].cap === r ? 12 : 0) - d * .075 - s.reg[r].bld.fort * 9 + (e ? 12 : 0); if (v > bv) { const q = w.path(a, r); if (q || a.r === r) { bv = v; b = r; } } } if (b >= 0) w.march(a.id, b); else if (mine.length > 1) { const o = mine.filter(x => x !== a).sort((x, y) => w.strength(y) - w.strength(x))[0]; if (o && o.r !== a.r) w.march(a.id, o.r); } }
    } else for (const a of mine) { if (a.path.length) continue; const wild = adj(a.r).filter(e => s.reg[e.id].own < 0 && s.reg[e.id].wild > 0 && (!e.sea || era >= 1) && !s.reg[e.id].set && sum(a.u) > s.reg[e.id].wild * 2.1 + 1 && a.mor > .9)[0]; if (wild && net.food > -.3) { w.march(a.id, wild.id); continue; } if (sum(a.u) < 4 && a.r !== n.cap) { w.march(a.id, n.cap); continue; } if (s.t % 60 === 0) { const b = R.filter(r => adj(r).some(x => { const o = s.reg[x.id].own; return o >= 0 && !w.friendly(i, o); })); if (b.length) w.march(a.id, b[w.rnd() * b.length | 0]); } }
  };
  const dist = (w, a, b) => Math.hypot(w.map.regs[a].x - w.map.regs[b].x, w.map.regs[a].y - w.map.regs[b].y);

  function diplomacy(w, i, dw) {
    const s = w.s, n = s.nat[i], P = E.NATION[i].ai, L = s.nat.map((m, j) => j).filter(j => j !== i && !s.nat[j].dead && w.known(i, j)), ask = (j, t, o) => { if (j !== s.me) return w.judge(i, j, t, o).v >= 0 && !w.propose(i, j, t, o); if (n.cool?.[j + t] > s.t) return false; return !w.propose(i, j, t, o); };
    for (const x of s.war.filter(x => x.a[0] === i || x.d[0] === i)) { // 講和
      const j = x.a[0] === i ? x.d[0] : x.a[0], sc = w.warScore(x, i), age = s.t - x.t; if (age < 50) continue; const side = x.a[0] === i ? x.a : x.d, occ = w.regsOf[j].filter(r => side.includes(s.reg[r].occ));
      if (sc > 15 && occ.length) { const regs = []; for (const r of occ.sort((a, b) => dist(w, a, n.cap) - dist(w, b, n.cap))) { if (w.judge(i, j, 'peace', { regs: [...regs, r] }).v >= 0) regs.push(r); } const all = occ.length === w.regsOf[j].length; if (regs.length >= Math.min(4, occ.length) || all || age > 320) { if (regs.length) ask(j, 'peace', { regs }); } } else if (sc < -25) { const lost = w.regsOf[i].filter(r => (side === x.a ? x.d : x.a).includes(s.reg[r].occ)).slice(0, sc < -60 ? 3 : 1); ask(j, 'peace', { give: lost }); } else if (age > 260) ask(j, 'peace', {});
    }
    if (n.lord >= 0) { if (w.pow(i) > w.pow(n.lord) * .8 && n.rel[n.lord] < 0 && w.rnd() < .3) w.cancel(i, n.lord, 'lord'); return; }
    for (const j of L) { const v = n.rel[j]; if (w.hos[i][j]) continue; if (!n.trade[j] && v > -10 && w.rnd() < .5 * P.gold) ask(j, 'trade'); else if (!(n.nap[j] > s.t) && v > 12 && w.rnd() < .12) ask(j, 'nap'); else if (!n.ally[j] && v > 38 && Object.keys(n.ally).length < 2 && w.rnd() < .35) ask(j, 'ally'); }
    const big = L.find(j => w.share(j) > .3 && !w.hos[i][j] && !w.friendly(i, j)); // 強大な国への包囲網
    if (big !== undefined) for (const j of L) if (j !== big && j !== s.me && !w.friendly(i, j) && !w.hos[i][j] && n.rel[j] > -20) w.rel(i, j, 7);
    if (n.lord < 0 && L.length) for (const j of L) if (w.regsOf[j].length <= 4 && j !== s.me && w.judge(i, j, 'vassal').v >= 0 && !w.dipError(i, j, 'vassal')) { w.accept(i, j, 'vassal'); break; }
    if (s.t < 620 || w.inWar(i) || n.hungry || n.stock.food < 60 || n.adv) return; // 宣戦
    let t = -1, tv = 0; for (const j of L) { if (j === s.me && s.t < E.DIFF[s.diff].calm || w.dipError(i, j, 'war') || n.ally[j] || n.nap[j] > s.t || n.trade[j] && n.rel[j] > 30 || s.nat[j].lord === i) continue; if (!w.regsOf[i].some(r => w.map.regs[r].adj.some(a => s.reg[a.id].own === j && (!a.sea || n.era >= 1)))) continue; const q = w.pow(i) / (w.side(j) + 1), busy = w.inWar(j) ? 1.25 : 1, v = q * busy * (1 - n.rel[j] / 130) * P.war * (j === s.me ? dw : 1) * (j === big ? 1.5 : 1); if (v > tv) { tv = v; t = j; } }
    if (t >= 0 && tv > 1.2 && w.rnd() < .35) w.declare(i, t);
  }
})(globalThis.MS);
