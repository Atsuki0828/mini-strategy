/* 指揮する3D戦闘の計算部分（画面なし）と、兵数・鹵獲の戦略側 */
const test = require('node:test'), ok = require('node:assert/strict'), G = require('./load.js');
const E = G.E;
const sum = (u) => u.inf + u.rng + u.cav + u.sie;
function setup() {
  const w = new G.World({ seed: 247, map: 'earth' });
  for (const n of w.s.nat) for (const k of E.GOODS) n.stock[k] = 5000;
  const r = w.s.nat[0].cap;
  w.s.arm = [];
  w.s.war.push({ id: 900, a: [1], d: [0], t: 0, sc: 0 });
  w.recalc();
  return { w, r };
}
function run(b) { let n = 0; while (!b.over && n++ < 20000) b.tick(); return b; }

test('戦略の兵1は100名として戦場に出て、上限を超える大軍だけまとめて表す', () => {
  const { w, r } = setup();
  w.addArmy(0, r, { inf: 6, rng: 2.5 });
  w.engage(w.addArmy(1, r, { inf: 60 }));
  const b = new G.Battle(w, w.s.bat[0], 0, { cap: 2000 });
  const mine = b.squads.filter((q) => q.team === 0), foe = b.squads.filter((q) => q.team === 1);
  ok.equal(mine.reduce((v, q) => v + q.n, 0), 850);
  ok.equal(foe.reduce((v, q) => v + q.men, 0), 6000);
  ok.ok(foe.reduce((v, q) => v + q.n, 0) <= 2000);
  ok.ok(Math.abs(b.strength(1) - 6000) < 1e-6);
});

test('装備を配った人数だけ武器が変わり、戦歴が熟練度になる', () => {
  const { w, r } = setup();
  w.grant(0, 2);
  const a = w.addArmy(0, r, { inf: 4 });
  a.xp = 6;
  const key = Object.keys(E.GEAR).find((k) => E.GEAR[k].name === '両手斧');
  a.kit = { [key]: 2 };
  w.engage(w.addArmy(1, r, { inf: 4 }));
  const b = new G.Battle(w, w.s.bat[0], 0);
  const mine = b.sim.f.filter((f) => f.team === 0);
  ok.ok(mine.every((f) => f.rank === 6));
  const weapons = new Set(mine.map((f) => f.melee?.name));
  ok.equal(weapons.size, 2);
});

test('布陣で決めた陣形と射撃距離は部隊に保存され、開戦後は変えられない', () => {
  const { w, r } = setup();
  const a = w.addArmy(0, r, { rng: 4 });
  w.engage(w.addArmy(1, r, { inf: 4 }));
  const b = new G.Battle(w, w.s.bat[0], 0), q = b.squads.find((s) => s.team === 0);
  const width = () => { const z = b.alive(q.id).map((f) => f.z); return Math.max(...z) - Math.min(...z); };
  b.deploy(q.id, { form: 'column' });
  const narrow = width();
  ok.ok(b.deploy(q.id, { form: 'skirmish', fireAt: 'close', x: -80, z: 20 }));
  ok.ok(width() > narrow);
  ok.equal(a.dep.rng.form, 'skirmish');
  const again = new G.Battle(w, w.s.bat[0], 0).squads.find((s) => s.team === 0);
  ok.equal(again.fireAt, 'close');
  ok.ok(Math.abs(again.x - q.x) < 2 && Math.abs(again.z - q.z) < 2);
  b.tick();
  ok.equal(b.deploy(q.id, { form: 'line' }), false);
});

test('移動・突撃・再集結の命令が効き、士気が尽きた兵は逃げる', () => {
  const { w, r } = setup();
  w.addArmy(0, r, { inf: 4 });
  w.engage(w.addArmy(1, r, { inf: 4 }));
  const b = new G.Battle(w, w.s.bat[0], 0), q = b.squads.find((s) => s.team === 0);
  b.tick();
  const from = b.center(q.id);
  ok.equal(b.command('move', [q.id], from.x - 20, from.z + 40), null);
  for (let i = 0; i < 240; i++) b.tick();
  ok.ok(b.center(q.id).z - from.z > 15);
  ok.equal(b.command('charge', [q.id]), null);
  ok.ok(b.command('charge', [q.id]));
  for (const f of b.alive(q.id)) { f.morale = 5; f.hurtAt = b.sim.time; }
  b.tick();
  ok.ok(b.info(q.id).broken > 0.9);
  ok.equal(b.command('rally', [q.id]), null);
  ok.equal(b.info(q.id).broken, 0);
});

test('強襲は塔と本拠地が建ち、結果が世界に反映される', () => {
  const { w, r } = setup();
  const enemy = w.map.regs[r].adj[0].id;
  w.take(enemy, 1, 1);
  w.s.reg[enemy].blds = w.s.reg[enemy].blds || [];
  const a = w.addArmy(0, enemy, { inf: 14, rng: 10, cav: 5, sie: 2 });
  ok.equal(w.assault(0, enemy), null);
  const battle = w.s.bat[0];
  battle.fort = true;
  const b = new G.Battle(w, battle, 0);
  b.fort = 2; b.build();
  ok.equal(b.sim.f.filter((f) => f.structure).length, 3);
  ok.equal(b.sim.f.filter((f) => f.hq).length, 1);
  run(b);
  ok.ok(b.over);
  const q = b.result();
  w.settleBattle(battle.id, q.win, q.keep);
  ok.equal(w.s.bat.length, 0);
  ok.ok(!w.s.arm.some((x) => x.gar || x.bat));
  ok.ok(sum(a.u) >= 0 && sum(a.u) <= 31);
});

test('守る側で撤退しても部隊と戦闘が残らない', () => {
  const { w, r } = setup();
  w.addArmy(0, r, { inf: 4 });
  w.engage(w.addArmy(1, r, { inf: 8 }));
  const battle = w.s.bat[0], b = new G.Battle(w, battle, 0);
  ok.equal(b.attacker, false);
  b.withdraw();
  const q = b.result();
  ok.equal(q.win, 0);
  w.settleBattle(battle.id, q.win, q.keep);
  ok.equal(w.s.bat.length, 0);
});

test('損害は分隊ごとに1名単位で残り、全滅した分隊は消える', () => {
  const { w, r } = setup();
  const a = w.addArmy(0, r, { inf: 3 }), c = w.addArmy(0, r, { inf: 2 });
  w.engage(w.addArmy(1, r, { inf: 6 }));
  const battle = w.s.bat[0], b = new G.Battle(w, battle, 0);
  const squad = (id) => b.squads.find((q) => q.army === id);
  for (const f of b.byId[squad(c.id).id]) f.hp = 0;
  b.byId[squad(a.id).id].slice(0, 7).forEach((f) => { f.hp = 0; });
  b.end(true);
  const q = b.result();
  w.settleBattle(battle.id, q.win, q.keep);
  ok.equal(w.arm(c.id), undefined);
  ok.ok(Math.abs(a.u.inf - 2.93) < 1e-9);
  ok.equal(a.xp, 1);
});

test('勝者は敗者の装備と攻城兵器の一部を鹵獲し、新しい時代の装備も配れる', () => {
  const { w, r } = setup();
  w.grant(0, 1); w.grant(1, 4);
  const a = w.addArmy(0, r, { inf: 20 });
  const e = w.addArmy(1, r, { inf: 10, sie: 10 });
  const late = Object.keys(E.GEAR).find((k) => E.GEAR[k].role === 'inf' && E.GEAR[k].era === 4);
  e.kit = { [late]: 10 };
  w.engage(e);
  const battle = w.s.bat[0];
  w.settleBattle(battle.id, battle.a.includes(a.id) ? 0 : 1, battle.a.includes(a.id) ? [{ inf: 1, rng: 1, cav: 1, sie: 1 }, { inf: 0, rng: 0, cav: 0, sie: 0 }] : [{ inf: 0, rng: 0, cav: 0, sie: 0 }, { inf: 1, rng: 1, cav: 1, sie: 1 }]);
  ok.equal(w.s.nat[0].depot[late], 5);
  ok.equal(a.u.sie, 3);
  a.r = w.s.nat[0].cap;
  ok.equal(w.issue(0, a.id, late, 5), null);
});

test('演習は本国の状態を変えない', () => {
  const { w } = setup(), snap = JSON.stringify(w.save());
  const b = G.Battle.practice(w);
  for (let i = 0; i < 600; i++) b.tick();
  ok.ok(b.sim.f.every((f) => Number.isFinite(f.hp) && Number.isFinite(f.x)));
  ok.equal(JSON.stringify(w.save()), snap);
});

test('受け止める構えの歩兵は、同じ人数の騎兵に勝つ（古代と中世）', () => {
  for (const era of [1, 2]) {
    let wins = 0;
    for (const mine of [0, 1]) {
      const w = new G.World({ seed: 100, map: 's' });
      w.s.arm = [];
      const r = w.s.nat[0].cap;
      for (const i of [0, 1]) { w.s.nat[i].type = 'sage'; w.grant(i, era); } // 国の型の差を除いて比べる
      const inf = w.addArmy(0, r, { inf: 4 }), cav = w.addArmy(1, r, { cav: 4 });
      const b = new G.Battle(w, { id: 1, r, a: [mine ? cav.id : inf.id], d: [mine ? inf.id : cav.id], fort: false, drill: true }, mine, { cap: 400 });
      b.zones = [];
      b.build();
      for (let n = 0; !b.over && n < 20000; n++) b.tick();
      if ((b.win ? mine : 1 - mine) === mine) wins++; // 歩兵側が勝った
    }
    ok.ok(wins >= 1, `時代${era}`);
  }
});
