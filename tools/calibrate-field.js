/* 3Dの戦闘を画面なしで繰り返し、「互角になる兵数の比」を測る。自動戦闘の係数はこの結果に合わせる。
   使い方: node tools/calibrate-field.js gen|era|rank|role */
const G = require('../tests/load.js'), E = G.E;

function fight(A, B, seed, flip) {
  const w = new G.World({ seed: 100 + seed, map: 's' });
  w.s.arm = [];
  const r = w.s.nat[0].cap;
  const side = [A, B];
  side.forEach((c, i) => { w.grant(i, c.era); const a = w.addArmy(i, r, c.u); if (c.xp) a.xp = c.xp; });
  const ids = w.s.arm.map((a) => a.id), mine = flip ? 1 : 0;
  const b = new G.Battle(w, { id: seed + 1, r, a: [ids[mine]], d: [ids[1 - mine]], fort: false, drill: true }, mine, { cap: 400 });
  b.zones = []; b.build();
  let n = 0;
  while (!b.over && n++ < 20000) b.tick();
  return (b.win ? mine : 1 - mine) === 0; // A が勝ったか
}
const scale = (c, k) => ({ ...c, u: Object.fromEntries(Object.entries(c.u).map(([key, v]) => [key, Math.round(v * k * 10) / 10])) });
/* B の兵数を何倍にすると互角になるか（二分探索） */
function parity(A, B, lo = 1 / 8, hi = 8) {
  for (let i = 0; i < 7; i++) {
    const mid = Math.sqrt(lo * hi);
    let wins = 0, total = 0;
    for (const flip of [false, true]) for (let s = 0; s < 2; s++) { wins += fight(A, scale(B, mid), s + i * 7, flip) ? 1 : 0; total++; }
    if (wins * 2 > total) lo = mid; else if (wins * 2 < total) hi = mid; else return mid;
  }
  return Math.sqrt(lo * hi);
}
const army = (era, xp) => ({ era, xp, u: era ? { inf: 3, rng: 2.5, cav: 1.5 } : { inf: 4, rng: 3 } });

const mode = process.argv[2] || 'era';
const t0 = Date.now();
if (mode === 'era') {
  for (const e of (process.argv[3] ? [+process.argv[3]] : [1, 2, 3, 4])) console.log(`時代${e} 対 時代${e - 1}: 旧い側は ${parity(army(e), army(e - 1), 0.5, 12).toFixed(2)} 倍で互角`);
} else if (mode === 'gen') { // 同じ兵種どうしの世代差。E.FIELD を決めるのに使う
  for (const role of E.ROLES) for (const e of [1, 2, 3, 4]) if (e > (E.ROLE[role].era || 0)) console.log(`${E.ROLE[role].name} 世代${e} 対 ${e - 1}: 旧い側は ${parity({ era: e, u: { [role]: 5 } }, { era: e - 1, u: { [role]: 5 } }, 0.5, 12).toFixed(2)} 倍で互角`);
} else if (mode === 'rank') {
  for (const e of [0, 2, 4]) console.log(`時代${e}: 熟練度7 対 1: 熟練度1は ${parity(army(e, 6), army(e, 0), 0.5, 4).toFixed(2)} 倍で互角`);
} else if (mode === 'role') {
  for (const era of [1, 2, 3, 4]) for (const [x, y] of [['inf', 'cav'], ['cav', 'rng'], ['rng', 'inf']]) {
    const r = parity({ era, u: { [x]: 4 } }, { era, u: { [y]: 4 } }, 1 / 8, 8);
    console.log(`時代${era} ${E.ROLE[x].name}→${E.ROLE[y].name}: 相手は ${r.toFixed(2)} 倍で互角`);
  }
}
console.log('秒', ((Date.now() - t0) / 1000).toFixed(0));
