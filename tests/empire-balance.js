/* 開発用。4つの型（開拓・征服・交易・学問）を2国ずつ混ぜ、CPUだけで世界を最後まで進めて偏りを測る
   node tests/empire-balance.js [世界数] [開始番号] */
const t0 = Date.now(), G = require('./load.js'), E = G.E, N = +process.argv[2] || 12, from = +process.argv[3] || 1, KIND = Object.keys(E.TYPE), win = {}, how = {}, rank = {}, dead = {}, reg = {}, eras = [0, 0, 0, 0, 0], cnt = { rebel: 0, free: 0, war: 0, t: 0 }, cross = {}, early = {};
for (let k = from; k < from + N; k++) {
  const r = G.rng(k * 97), types = [...KIND, ...KIND]; for (let i = 7; i > 0; i--) { const j = r() * (i + 1) | 0; [types[i], types[j]] = [types[j], types[i]]; }
  const w = new G.World({ seed: k * 577, spectate: 1, types }), ws = new Set(), seen = [0, 0, 0, 0, 0];
  while (!w.s.over) { w.tick(); for (const e of w.ev) if (e.type === 'note' && e.text.includes('から独立しました')) cnt.free++; w.ev.length = 0; w.s.nat.forEach(n => { if (!seen[n.era]) seen[n.era] = w.s.t; }); for (const x of w.s.war) ws.add(x.id); w.s.reg.forEach(g => { if (g.reb === E.REBEL.time - 1) cnt.rebel++; }); if (w.s.t === 900) types.forEach((t, i) => early[t] = (early[t] || 0) + w.regsOf[i].length / 2 / N); }
  const o = w.s.over, t = types[o.win]; win[t] = (win[t] || 0) + 1; how[o.how] = (how[o.how] || 0) + 1; cross[t + '→' + o.how] = (cross[t + '→' + o.how] || 0) + 1; cnt.war += ws.size; cnt.t += w.s.t; seen.forEach((v, i) => eras[i] += (v || w.s.t) / N);
  w.s.nat.map((n, i) => [w.score(i), i]).sort((a, b) => b[0] - a[0]).forEach(([, i], p) => { rank[types[i]] = (rank[types[i]] || 0) + (p + 1) / 2 / N; if (w.s.nat[i].dead) dead[types[i]] = (dead[types[i]] || 0) + 1; reg[types[i]] = (reg[types[i]] || 0) + w.regsOf[i].length / 2 / N; });
}
console.table(KIND.map(t => ({ 型: E.TYPE[t].name, 勝率: Math.round(100 * (win[t] || 0) / N) + '%', 平均順位: +rank[t].toFixed(1), 滅亡率: Math.round(50 * (dead[t] || 0) / N) + '%', '900刻の領土': +early[t].toFixed(1), 最終領土: +reg[t].toFixed(1) })));
console.log('勝ち方', how, cross); console.log('1世界あたり 戦争', (cnt.war / N).toFixed(0), '反乱', (cnt.rebel / N).toFixed(1), '独立', (cnt.free / N).toFixed(1), '終了', (cnt.t / N).toFixed(0), '最初の時代到達', eras.slice(1).map(v => v.toFixed(0)).join('/'));
