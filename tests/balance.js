/* 開発用。簡単な自動プレイで難易度を測る:  node tests/balance.js [試行数] */
const G = require('./load.js'), D = G.D, T = 32;
function play(seed, diff, skill) {
  const s = new G.Sim({ seed, diff }); let log = [];
  const best = k => { let b = null, bv = -1; for (let y = 12; y < 36; y++) for (let x = 2; x < 26; x++) if (!s.placeError(k, x, y)) { const v = s.coverage(k, x, y) - Math.hypot(x - 12, y - 23) * .02; if (v > bv) { bv = v; b = [x, y]; } } return b; };
  const cnt = k => s.s.blds.filter(b => b.k === k).length;
  const towerSpot = (k) => { const ls = s.waveDef(s.s.wave + 1).lanes, r = s.route(ls[cnt(k) % ls.length]), p = r[Math.max(0, r.length - 6 - cnt('tower') % 4)]; if (!p) return null; let b = null, bd = 9e9; for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const X = p[0] + x, Y = p[1] + y; if (Math.hypot(x, y) < 1.6 || s.placeError(k, X, Y)) continue; const d = Math.hypot(x, y); if (d < bd) { bd = d; b = [X, Y]; } } return b; };
  let think = 0;
  while (!s.s.over && s.s.t < 1500) {
    s.tick(); if (s.s.offer) s.chooseBoon(s.s.offer[0]); if (s.s.t < think) continue; think = s.s.t + skill;
    { const r = s.s.res, lo = D.RES.reduce((a, b) => r[a] < r[b] ? a : b), hi = D.RES.reduce((a, b) => r[a] > r[b] ? a : b); if (r[lo] < 80 && r[hi] > 400) s.trade(hi, lo); }
    const put = k => { const p = D.BUILD[k].prod || k === 'house' || k === 'barracks' ? best(k) : towerSpot(k); return p && !s.build(k, ...p); };
    const inc = cnt('mine') + cnt('lumber') + cnt('quarry'), tw = cnt('tower') + cnt('cannon') + cnt('frost');
    const want = tw < 1 + s.s.wave * .6 ? (s.has('cannon') && cnt('cannon') < tw / 3 ? 'cannon' : s.has('frost') && cnt('frost') < 2 ? 'frost' : 'tower') : null;
    if (inc < 3) { put(['lumber', 'mine', 'quarry'][inc]); continue; }
    if (want && tw < 1) { put(want); continue; }
    if (inc < 6) { put(['mine', 'lumber', 'quarry'][inc % 3]); continue; }
    if (!cnt('barracks')) { put('barracks'); continue; }
    if (want) { if (put(want)) continue; }
    const tc = ['fletch', 'forge', 'gunner', 'cannon', 'frost', 'sight', 'arcane', 'lumber', 'mine', 'quarry', 'fort', 'armor'].find(i => s.techState(i) === 'open'); if (tc && !s.s.tech.queue.length) s.research(tc);
    for (const b of s.s.blds) if (b.k === 'barracks') s.train(b.id, ['soldier', 'archer', s.has('gunner') ? 'gunner' : 'knight'][s.s.units.length % 3]);
    if (s.popUsed() >= s.popCap() && cnt('house') < 5) put('house');
    if (s.s.res.gold > 350) { const b = s.s.blds.filter(b => s.upCost(b) && s.can(s.upCost(b)) && D.BUILD[b.k].dmg)[0] || s.s.blds.filter(b => s.upCost(b) && s.can(s.upCost(b)))[0]; if (b) s.upgrade(b.id); }
  }
  const r = s.s.res; return { seed, diff, skill, over: s.s.over, wave: s.s.wave, t: s.s.t | 0, hq: Math.round(100 * Math.max(0, s.hq.hp) / s.maxHp(s.hq)), lost: s.s.stat.lost, kills: s.s.stat.kills, units: s.s.units.length, tw: cnt('tower') + '/' + cnt('cannon') + '/' + cnt('frost'), bank: [r.gold | 0, r.wood | 0, r.stone | 0].join('/') };
}
if (process.argv[3]) { console.time('run'); console.log(play(101, process.argv[3], 2)); console.timeEnd('run'); process.exit(); }
const n = +process.argv[2] || 4, rows = [];
for (const diff of (process.env.D || "easy,normal,hard").split(",")) for (const skill of [2, 8]) for (let i = 1; i <= n; i++) rows.push(play(i * 101, diff, skill));
console.table(rows);
