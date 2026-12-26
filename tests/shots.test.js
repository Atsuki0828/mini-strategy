/* 弾は飛んだ線が体に触れたときだけ当たる */
const test = require('node:test'), ok = require('node:assert/strict'), G = require('./load.js');
const E = G.E, Sim = globalThis.MSF.Sim, DATA = globalThis.MSF.DATA;
const key = (n) => Object.keys(DATA.units).find((k) => DATA.units[k].name === n), DT = 1 / 30;
const shooter = Object.keys(DATA.units).find((k) => { const r = Sim.resolve({ key: k }); return r.shot?.shape === 'bow' && !r.mount; });
const gunner = Object.keys(DATA.units).find((k) => { const r = Sim.resolve({ key: k }); return r.shot?.shape === 'longgun' && !r.mount && !r.shot.splash; });
const foot = Object.keys(DATA.units).find((k) => { const r = Sim.resolve({ key: k }); return r.melee && !r.shot && !r.mount && !r.veh && r.def.era === 1; });
const field = (list, rand) => Sim.create(list, { rand: rand || G.rng(5), limit: 600, squads: [{ team: 0, order: 'free', id: 0 }, { team: 1, order: 'hold', id: 1 }, { team: 0, order: 'hold', id: 2 }] });
const at = (s, i) => s.f[i];
function shoot(s, by, steps = 200, each) { const c = s.f.map(() => ({})); at(s, by).cd = 0; for (let k = 0; k < steps; k++) { c[by] = { fire: k === 0 }; if (each) each(k); Sim.step(s, c, DT); if (k && !s.shots.length) break; } }

test('当たった弾は、必ずその瞬間に相手の体の位置にある（動く騎兵でも）', () => {
  for (const [era, mine, foe] of [[1, { rng: 8 }, { cav: 8 }], [2, { rng: 8 }, { cav: 6, inf: 4 }], [3, { rng: 6, inf: 4 }, { inf: 8 }]]) {
    const w = new G.World({ seed: 11, size: 's' }), r = w.s.nat[0].cap; w.s.arm = []; w.s.war.push({ id: 900, a: [1], d: [0], t: 0, sc: 0 }); w.grant(0, era); w.grant(1, era); w.recalc(); w.addArmy(0, r, mine); w.engage(w.addArmy(1, r, foe));
    const b = new G.Battle(w, w.s.bat[0], 0); let n = 0, miss = 0;
    for (let k = 0; k < 4000 && !b.over; k++) { b.tick(); for (const e of b.sim.events) { if (e.type === 'ground') miss++; if (!e.shot) continue; const o = b.sim.f[e.to]; n++; ok.ok(Math.hypot(e.ox - e.x, e.oz - e.z) < o.radius + 0.6, `${Math.hypot(e.ox - e.x, e.oz - e.z)}`); ok.ok(e.y >= 0 && e.y < 9); } }
    ok.ok(n > 40 && miss > 40, `${n} ${miss}`);
  }
});
test('撃たれたあとに相手がどけば当たらず、後ろにいた敵に当たる', () => {
  const s = field([{ key: gunner, team: 0, x: 0, z: 0, yaw: Math.PI / 2, squad: 0 }, { key: foot, team: 1, x: 40, z: 0, yaw: -Math.PI / 2, squad: 1 }, { key: foot, team: 1, x: 42, z: 0, yaw: -Math.PI / 2, squad: 1 }], () => 0.5);
  s.f[0].target = 1; s.f[0].retarget = 99; const hp = [s.f[1].hp, s.f[2].hp]; shoot(s, 0, 60, (k) => { if (k >= 1) s.f[1].z = 6; }); ok.equal(s.f[1].hp, hp[0]); ok.ok(s.f[2].hp < hp[1]);
});
test('銃は、別の隊の味方の後ろからは撃てない。弓は頭上を越えて撃てる。味方は傷つかない', () => {
  for (const [k, can] of [[gunner, false], [shooter, true]]) { const s = field([{ key: k, team: 0, x: 0, z: 0, yaw: Math.PI / 2, squad: 0 }, { key: foot, team: 1, x: 45, z: 0, yaw: -Math.PI / 2, squad: 1 }, { key: foot, team: 0, x: 10, z: 0, yaw: Math.PI / 2, squad: 2 }], () => 0.5); s.f[0].target = 1; s.f[0].retarget = 99; s.f[0].cd = 0; Sim.step(s, [{ fire: true }, {}, {}], DT); ok.equal(s.shots.length > 0 || s.f[0].cd > 1, can, k); const hp = s.f[2].hp; for (let i = 0; i < 100; i++) Sim.step(s, [{}, {}, {}], DT); ok.equal(s.f[2].hp, hp); }
});
test('盾は弾が来た向きで防ぐ。背中からの矢は防げない', () => {
  const sh = Object.keys(DATA.units).find((k) => { const r = Sim.resolve({ key: k }); return r.shield && r.shield.J > 40 && !r.mount && !r.shot && r.def.era <= 2; }); let front = 0, back = 0;
  for (const [yaw, add] of [[-Math.PI / 2, (v) => { front += v; }], [Math.PI / 2, (v) => { back += v; }]]) for (let i = 0; i < 60; i++) { const s = field([{ key: shooter, team: 0, x: 0, z: 0, yaw: Math.PI / 2, squad: 0 }, { key: sh, team: 1, x: 12, z: 0, yaw, squad: 1 }], G.rng(i + 1)); s.f[0].target = 1; shoot(s, 0, 40, () => { s.f[1].yaw = yaw; }); add(s.f[1].blocks); }
  ok.ok(front > 3, `${front}`); ok.equal(back, 0);
});
