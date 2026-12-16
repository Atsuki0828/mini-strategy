/* 開発用。CPUだけで世界を最後まで進め、時代の速さや戦争の量を測る:  node tests/empire-balance.js [世界数] */
const G = require('./load.js'), E = G.E, rows = []; const N = +process.argv[2] || 3;
for (let k = 1; k <= N; k++) { const w = new G.World({ seed: k * 313, spectate: 1 }), eras = [0, 0, 0, 0, 0], last = [0, 0, 0, 0, 0]; let wars = 0, ws = new Set(), maxT = 0, full = 0; const t0 = Date.now();
  while (!w.s.over) { w.tick(); w.s.nat.forEach(n => { if (!eras[n.era]) eras[n.era] = w.s.t; }); for (let e = 1; e < 5; e++) if (!last[e] && w.s.nat.filter(n => !n.dead).every(n => n.era >= e)) last[e] = w.s.t; w.s.war.forEach(x => ws.add(x.id)); if (!full && w.s.reg.every(g => g.own >= 0)) full = w.s.t;
    if (process.argv[3] && w.s.t % 1000 === 0) console.log(w.s.t, w.s.nat.map((n, i) => n.dead ? 'x' : `${w.regsOf[i].length}r${n.era}e${w.army(i)}/${w.cap(i)}a g${n.stock.gold | 0} f${n.stock.food | 0}(${n.net.food.toFixed(1)}) k${n.know | 0}+${n.net.know.toFixed(1)}`).join(' | ')); }
  rows.push({ seed: k * 313, over: w.s.over.how, winner: w.s.nat[w.s.over.win].name, t: w.s.t, first: eras.slice(1).join('/'), all: last.slice(1).join('/'), full, wars: ws.size, battles: w.s.stat.battles, taken: w.s.stat.taken, regs: w.s.nat.map((n, i) => w.regsOf[i].length).join(','), vassal: w.s.nat.filter(n => n.lord >= 0).length, ms: Date.now() - t0 }); }
console.table(rows);
