/* 開発用。4つの型（開拓・征服・交易・学問）を混ぜ、CPUだけで世界を最後まで進めて偏りを測る
   node tests/empire-balance.js [世界数] [開始番号] [大きさ s|m|l|xl|earth] */
const G = require('./load.js'), E = G.E, N = +process.argv[2] || 12, from = +process.argv[3] || 1, size = process.argv[4] || 'm', KIND = Object.keys(E.TYPE), win = {}, how = {}, rank = {}, dead = {}, reg = {}, cnt = { rebel: 0, free: 0, war: 0, t: 0, n: {} }, cross = {}, eras = [0, 0, 0, 0, 0], civ = {};
for (let k = from; k < from + N; k++) {
  const earth = size === 'earth', nn = earth ? G.EARTH.civs.length : E.SIZE[size].nations, r = G.rng(k * 97), types = earth ? G.EARTH.civs.map(c => c.type) : Array.from({ length: nn }, (_, i) => KIND[i % 4]);
  if (!earth) for (let i = nn - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [types[i], types[j]] = [types[j], types[i]]; }
  const w = new G.World({ seed: k * 577, spectate: 1, types, map: earth ? 'earth' : 'rand', size }), ws = new Set(), seen = [0, 0, 0, 0, 0];
  while (!w.s.over) { w.tick(); for (const e of w.ev) if (e.type === 'note' && e.text.includes('から独立しました')) cnt.free++; w.ev.length = 0; w.s.nat.forEach(n => { if (!seen[n.era]) seen[n.era] = w.s.t; }); for (const x of w.s.war) ws.add(x.id); if (w.s.t % 10 === 0) w.s.reg.forEach(g => { if (g.reb > E.REBEL.time - 10) cnt.rebel += .1; }); }
  const o = w.s.over, t = types[o.win]; win[t] = (win[t] || 0) + 1; how[o.how] = (how[o.how] || 0) + 1; cross[t + '→' + o.how] = (cross[t + '→' + o.how] || 0) + 1; cnt.war += ws.size; cnt.t += w.s.t / w.END; seen.forEach((v, i) => eras[i] += (v || w.s.t) / w.END / N);
  if (earth) civ[w.s.nat[o.win].name] = (civ[w.s.nat[o.win].name] || 0) + 1;
  w.s.nat.map((n, i) => [w.score(i), i]).sort((a, b) => b[0] - a[0]).forEach(([, i], p) => { cnt.n[types[i]] = (cnt.n[types[i]] || 0) + 1; rank[types[i]] = (rank[types[i]] || 0) + p + 1; if (w.s.nat[i].dead) dead[types[i]] = (dead[types[i]] || 0) + 1; reg[types[i]] = (reg[types[i]] || 0) + w.regsOf[i].length; });
  console.log(`世界${k}: ${E.TYPE[t].name}(${w.s.nat[o.win].name})が${o.how} ${(w.s.t / w.END * 100).toFixed(0)}%`);
}
console.table(KIND.map(t => ({ 型: E.TYPE[t].name, 勝率: Math.round(100 * (win[t] || 0) / N) + '%', '国あたり勝率': Math.round(100 * (win[t] || 0) / (cnt.n[t] / N || 1) / N) + '%', 平均順位: +(rank[t] / cnt.n[t]).toFixed(1), 滅亡率: Math.round(100 * (dead[t] || 0) / cnt.n[t]) + '%', 最終領土: +(reg[t] / cnt.n[t]).toFixed(1) })));
console.log('勝ち方', how, cross, civ); console.log('1世界あたり 戦争', (cnt.war / N).toFixed(0), '反乱', (cnt.rebel / N).toFixed(1), '独立', (cnt.free / N).toFixed(1), '終了(期限比)', (cnt.t / N).toFixed(2), '時代到達(期限比)', eras.slice(1).map(v => v.toFixed(2)).join('/'));
