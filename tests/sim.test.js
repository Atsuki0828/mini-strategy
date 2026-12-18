/* node --test tests/sim.test.js */
const test = require('node:test'), ok = require('node:assert/strict'), G = require('./load.js'), D = G.D;
const mk = (o = {}) => new G.Sim({ seed: 5, ...o }), rich = s => { s.s.res = { gold: 9e4, wood: 9e4, stone: 9e4 }; return s; };
const run = (s, t) => { for (let i = 0; i < t / D.DT; i++) { s.tick(); if (s.s.offer) s.chooseBoon(s.s.offer[0]); } };
const spot = (s, k, f = () => true) => { for (let y = 10; y < 38; y++) for (let x = 2; x < 34; x++) if (!s.placeError(k, x, y) && f(x, y)) return [x, y]; };
const put = (s, k, f) => { ok.equal(s.build(k, ...spot(s, k, f)), null); const b = s.s.blds.at(-1); b.build = 0; return b; };

test('建設・訓練・研究に失敗したら資源は減らない', () => {
  const s = mk(); s.s.res = { gold: 10, wood: 10, stone: 10 }; const r = { ...s.s.res };
  ok.equal(s.build('tower', ...spot(s, 'tower')), '資源が足りません'); ok.ok(s.research('forge')); ok.deepEqual(s.s.res, r);
  rich(s); const b = put(s, 'barracks'), g = { ...s.s.res }; ok.ok(s.train(b.id, 'gunner')); ok.ok(s.build('cannon', 1, 1)); ok.ok(s.build('mine', D.HQ.x, D.HQ.y)); ok.deepEqual(s.s.res, g);
});
test('表示額と決済額が一致し、取り消すと全額戻る', () => {
  const s = rich(mk()), c = s.buildCost('mine'), g = s.s.res.gold; put(s, 'mine'); ok.equal(g - s.s.res.gold, c[0]); ok.ok(s.buildCost('mine')[0] > c[0]);
  const b = put(s, 'barracks'), g2 = s.s.res.gold; s.train(b.id, 'knight'); ok.equal(g2 - s.s.res.gold, D.UNIT.knight.cost[0]); s.untrain(b.id); ok.equal(s.s.res.gold, g2);
});
test('産出は重なり面積 × 密度。1 を超えても丸めない', () => {
  const s = mk(), i = (x, y) => y * D.W + x; for (const [x, y] of [[3, 3], [4, 3], [3, 4], [4, 4]]) s.map[i(x, y)] = 'ore';
  ok.equal(+s.coverage('mine', 3, 3).toFixed(6), 1.2); s.map[i(3, 3)] = s.map[i(4, 3)] = 'mud'; ok.equal(+s.coverage('mine', 3, 3).toFixed(6), .6); ok.equal(s.coverage('house', 3, 3), 0);
  s.map[i(4, 4)] = 'water'; ok.equal(s.placeError('mine', 3, 3), '水の上には建てられません');
});
test('人口：家で増え、上限は30、訓練待ちも数える', () => {
  const s = rich(mk()); ok.equal(s.popCap(), 4); const h = put(s, 'house'); ok.equal(s.popCap(), 6); s.upgrade(h.id); ok.equal(s.popCap(), 8); for (let i = 0; i < 14; i++) put(s, 'house'); ok.equal(s.popCap(), 30);
  const t = rich(mk()), b = put(t, 'barracks'); for (let i = 0; i < 4; i++) ok.equal(t.train(b.id, 'soldier'), null); ok.match(t.train(b.id, 'soldier'), /人口/);
});
test('研究：前提・時間・効果が一度だけ効く。ロード後も同じ', () => {
  const s = rich(mk()); ok.match(s.research('mine'), /前の研究/); s.research('lumber'); s.research('mine'); ok.equal(s.mod('prod', 'wood'), 1); run(s, 18.5); ok.equal(s.mod('prod', 'wood'), 1.25); ok.equal(s.mod('prod', 'gold'), 1);
  const l = new G.Sim({ save: s.save() }); ok.equal(l.mod('prod', 'wood'), 1.25); ok.deepEqual(l.map, s.map); ok.ok(l.s.tech.prog > 0);
  const g = l.s.res.gold; l.unresearch('mine'); ok.equal(l.s.res.gold, g + D.TECH.mine.cost[0]);
});
test('セーブの続きは、続けて遊んだ場合と一致する', () => {
  const s = rich(mk()); const b = put(s, 'barracks'); s.train(b.id, 'soldier'); put(s, 'tower'); run(s, 12); s.shots = []; const l = new G.Sim({ save: s.save() }); run(s, 20); run(l, 20);
  ok.equal(l.s.units.length, s.s.units.length); ok.equal(l.s.wave, s.s.wave); ok.equal(Math.round(l.s.res.gold), Math.round(s.s.res.gold));
});
test('兵：移動し、命令取消で止まる', () => {
  const s = mk(), u = s.spawnUnit('soldier', s.hq); run(s, 3); const x = u.x; s.command([u.id], u.x + 200, u.y); run(s, 1); ok.ok(u.x > x + 30); s.stop([u.id]); const y = u.x; run(s, 2); ok.ok(Math.abs(u.x - y) < 3); ok.equal(u.order, null);
});
test('敵の進路はどの地図でも本拠地まで届き、壁で囲んでも壊して来る', () => {
  for (let i = 1; i <= 60; i++) { const s = mk({ seed: i * 7717 }), f = s.foeField(); for (const l of D.LANES) { const p = s.route(D.LANES.indexOf(l)).at(-1); ok.equal(f[p[1] * D.W + p[0]], 0, 'seed ' + i); } }
  const s = rich(mk()); for (let y = -2; y < 4; y++) for (let x = -2; x < 4; x++) if (x < -1 || y < -1 || x > 2 || y > 2) s.build('wall', D.HQ.x + x, D.HQ.y + y);
  run(s, 200); ok.ok(s.s.over === 'lose' || s.hq.hp < s.maxHp(s.hq));
});
test('どの地図でも本拠地の近くに三種の適地がある', () => { for (let i = 1; i <= 60; i++) { const s = mk({ seed: i * 7717 }); for (const k of ['mine', 'lumber', 'quarry']) ok.ok(spot(s, k, (x, y) => s.coverage(k, x, y) >= .75 && Math.hypot(x - D.HQ.x, y - D.HQ.y) < 13), k + ' seed ' + i); } });
test('何もしなければ負ける。恩恵は5波ごと', () => { const s = mk(); run(s, 300); ok.equal(s.s.over, 'lose'); const t = mk(); t.s.wave = 4; t.startWave(); ok.equal(t.s.offer.length, 3); });

test('軍令は移動命令と両立し、費用と再使用時間を共有する', () => {
  const s = mk(), b = put(s, 'tower'), u = s.spawnUnit('soldier', s.hq);
  const start = { ...s.s.res }, base = s.towerStat(b).dmg;
  ok.ok(s.issueCommand('assault')); ok.deepEqual(s.s.res, start);
  s.spawnFoe('grunt', 0, 1);
  ok.equal(s.issueCommand('assault'), null);
  D.RES.forEach((r, i) => ok.equal(s.s.res[r], start[r] - D.COMMAND.assault.cost[i]));
  rich(s); ok.ok(s.issueCommand('snare'));
  s.command([u.id], 700, 740); ok.ok(u.order);
  const l = mk({ save: s.save() });
  ok.equal(l.towerStat(b).dmg, base * D.COMMAND.assault.power);
  run(l, 13); ok.equal(l.towerStat(b).dmg, base); ok.ok(l.issueCommand('snare'));
  l.s.t = l.s.command.ready; l.hq.hp = 1;
  ok.equal(l.issueCommand('repair'), null);
  ok.equal(l.hq.hp, 1 + l.maxHp(l.hq) * D.COMMAND.repair.heal);
});
test('塔の優先目標と飛翔中の弾が保存される。旧データでも続行可能', () => {
  const s = rich(mk()), b = put(s, 'tower'), f = s.spawnFoe('runner', 0, 3), h = s.spawnFoe('ram', 0, 9);
  for (const e of [f, h]) { e.x = b.x + 70; e.y = b.y; }
  for (const [key, e] of [['heavy', h], ['fast', f]]) {
    ok.ok(s.setPriority(b.id, key)); b.cd = 0; s.tickBuilding(b); ok.equal(s.shots.at(-1).id, e.id);
  }
  const save = s.save(), l = mk({ save });
  ok.equal(l.byId.get(b.id).priority, 'fast'); ok.deepEqual(l.shots, save.shots);
  delete save.shots; delete save.state.command; save.v = save.state.v = 1;
  const old = mk({ save }); old.tick(); ok.equal(old.s.v, D.SAVE_VERSION); ok.equal(old.s.command.ready, 0);
});
test('減速した敵への砲撃は強化され、氷と足止めで二重に乗らない', () => {
  const s = rich(mk()), e = s.spawnFoe('brute', 0, 9);
  ok.equal(s.issueCommand('snare'), null); e.slowT = 1;
  s.impact({ kind: 'u_cannon', dmg: 10, foe: true, aoe: 60, tx: e.x, ty: e.y });
  ok.equal(e.max - e.hp, 10 * D.SHATTER);
});
test('特殊波の予告と出現数・方向は一致し、無限モードの99波でも有限', () => {
  for (const n of Object.keys(D.RAIDS).map(Number)) {
    const s = mk(), w = s.waveDef(n); s.s.wave = n - 1; s.startWave();
    const group = s.s.spawn.filter(q => q.k === w.raid.unit);
    ok.ok(group.length && group.every(q => q.lane === w.flank));
    ok.equal(group.length, w.foes[w.raid.unit]);
  }
  ok.ok(Object.values(mk().waveDef(99).foes).every(Number.isFinite));
});
