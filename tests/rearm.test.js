/* 支給した武器が、指揮する戦闘で実際に使われるか */
const { test } = require('node:test'), ok = require('node:assert'), G = require('./load.js'), E = G.E, Sim = globalThis.MSF.Sim, { equip, unitKey } = G.Battle;
const corps = n => Object.values(E.CORPS).find(c => c.name === n), gear = n => Object.keys(E.GEAR).find(k => E.GEAR[k].name === n);
const arm = (c, g, hand = true) => { const u = corps(c), s = { key: unitKey(u.key, u.role, u.era) }; equip(s, gear(g), hand); return Sim.resolve(s); };
const field = (name, items, hand = true) => {
  const w = new G.World({ seed: 5, size: 's' }), c = corps(name), r = w.s.nat[0].cap; w.s.nat.forEach((n, i) => w.grant(i, 2)); const a = w.addArmy(0, r, { [c.role]: 6 }); a.corps = c.key; a.kit = {}; for (const n of items) { const k = gear(n), g = E.GEAR[k]; a.kit[k] = 6; if (hand) (a.std ??= {})[g.role + g.slot] = k; }
  w.s.arm = [a, w.addArmy(1, r, { inf: 6 })]; w.declare(0, 1); w.engage(w.s.arm[1]); const b = new G.Battle(w, w.s.bat[0], 0); return { b, q: b.squads.find(q => q.army === a.id) };
};

test('遊牧民斥候に弓と矢を渡すと、馬上から弓を撃ち、短剣は予備に残る', () => {
  const f = arm('遊牧民斥候', '短弓'); ok.equal(f.shot.name, '短弓'); ok.equal(f.melee.name, '短剣'); ok.equal(f.mount, 'horse');
  const { b, q } = field('遊牧民斥候', ['短弓', '鉄矢']); ok.equal(q.shot.name, '短弓'); ok.ok(b.byId[q.id].every(f => f.shot)); let shots = 0; b.started = true; const e = b.sim.f; for (let k = 0; k < 30 * 90 && !b.over; k++) { b.tick(); shots += b.sim.events.filter(v => v.type === 'fire' && e[v.by].squad === q.id).length; b.sim.events.length = 0; } ok.ok(shots > 0);
});
test('徒歩と騎乗のどの兵も、手で渡した飛び道具を撃てる', () => { for (const c of Object.values(E.CORPS)) for (const k in E.GEAR) { const g = E.GEAR[k]; if (g.role !== c.role || g.slot) continue; const s = { key: unitKey(c.key, c.role, c.era) }, base = Sim.resolve(s); if (base.veh || base.shot || base.mm) continue; equip(s, k, true); const w = globalThis.MSF.DATA.find(globalThis.MSF.DATA.weapons, g.era + 1, g.name); if (w?.kind === 'ranged') ok.ok(Sim.resolve(s).shot, c.name + '+' + g.name); } });
test('射手に近接武器を渡しても射撃は続け、近接だけ強くなる', () => { const a = arm('騎馬弓兵', '骨製短剣'), b = arm('騎馬弓兵', '騎槍'); ok.ok(b.shot); ok.equal(b.melee.name, '騎槍'); ok.ok(b.melee.J > a.melee.J); });
test('自動支給は白兵の兵に飛び道具を配らず、以前に配られた投槍でも持ち替えない', () => { const w = new G.World({ seed: 1, size: 's' }); for (const era of [1, 2, 3]) { w.grant(0, era); w.kits = {}; for (const n of ['ファランクス槍兵', '重装槍兵', '胸甲騎兵']) { const c = corps(n), k = w.stdKit(0, { own: 0, corps: c.key, u: {} }, c.role)[0]; if (k) ok.doesNotMatch(E.GEAR[k].name, /投槍|騎兵銃/); } } ok.equal(field('重装槍兵', ['鉄製投槍'], false).q.shot, null); ok.equal(field('重装槍兵', ['鉄製投槍']).q.shot.name, '鉄製投槍'); });
test('装備画面の説明が、実際の使い方と合う', () => { const f = (c, g) => { const u = corps(c); return G.Battle.useOf(u.key, u.role, u.era, gear(g)); }; ok.equal(f('遊牧民斥候', '短弓'), '持ち替えて撃つ'); ok.equal(f('騎馬弓兵', '騎槍'), '接近戦で使う'); ok.match(f('軽砲兵', '重量大砲'), /補正だけ/); ok.equal(f('原始弓兵', '原始弓'), '元からの武器'); ok.equal(f('遊牧民斥候', '鉄矢'), ''); });
