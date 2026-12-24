const { test } = require('node:test'), ok = require('node:assert'), G = require('./load.js'), E = G.E;
const FX = ['ctl', 'un', 'pop', 'popPct', 'trust', 'rel', 'rn', 'know', 'mor', 'ww', 'cred', 'infl', 'pr', 'units', 'b', 't', 'risk'], MOD = ['food', 'wood', 'stone', 'gold', 'good', 'know', 'cap', 'adm', 'calm', 'trade', 'upkeep', 'recruit', 'build', 'fort', 'move', 'inf', 'rng', 'cav', 'sie'], CON = ['at', 'who', 'war', 'pr', 'lo', 'sd', 'no', 'un', 'reg', 'gold', 'debt', 'infl', 'w', 'good'];
test('出来事：150件以上あり、書き方がそろっている', () => {
  ok.ok(E.EVENT.length >= 150); ok.equal(new Set(E.EVENT.map(e => e.k)).size, E.EVENT.length); ok.equal(new Set(E.EVENT.map(e => e.text)).size, E.EVENT.length); for (let a = 0; a < 5; a++) ok.ok(E.EVENT.filter(e => e.lo <= a && e.hi >= a).length >= 40, `時代${a}`);
  for (const e of E.EVENT) {
    for (const k in e.c) ok.ok(CON.includes(k), `${e.k} 条件 ${k}`); for (const k of ['sd', 'no']) if (e.c[k]) ok.ok(E.STUDY.NODE[e.c[k]], `${e.k} 研究`); if (/\{n\}/.test(e.text) || JSON.stringify(e.opt).includes('"rn"')) ok.ok(e.c.who, `${e.k} 相手国`); if (/\{r\}/.test(e.text)) ok.ok(e.c.at, `${e.k} 舞台`);
    ok.ok(e.opt.length >= 2 && e.opt.some(o => !Object.keys(o[1]).some(g => E.GOOD[g] && o[1][g] < 0)), `${e.k} 払わずに選べる道`);
    for (const o of e.opt) for (const f of [o[1], ...(o[1].risk ? o[1].risk.slice(1) : [])]) { for (const x in f) ok.ok(E.GOOD[x] || FX.includes(x), `${e.k} 効果 ${x}`); ok.equal(!!f.b, !!f.t, `${e.k} 期間`); for (const [k, v] of f.b || []) ok.ok(MOD.includes(k) && v > .7 && v < 1.3, `${e.k} ${k}`); }
  }
});
test('出来事：すべての選択肢が、どの時代でも壊れずに効く', () => {
  const w = new G.World({ seed: 3, size: 's' }); for (const e of E.EVENT) for (let k = 0; k < e.opt.length; k++) { const n = w.s.nat[0]; if (n.era < e.lo) w.grant(0, e.lo); for (const g of E.GOODS) n.stock[g] = 5000; w.s.event = { k: e.k, r: n.cap, n: 1 }; const r = w.resolveEvent(k); ok.ok(r === null || typeof r === 'boolean', `${e.k} ${r}`); ok.equal(w.s.event, null); for (const g of E.GOODS) ok.ok(n.stock[g] >= 0 && Number.isFinite(n.stock[g]), e.k); ok.ok(!/\{|undefined/.test(w.eventText({ k: e.k, r: n.cap, n: 1 }))); }
  ok.ok(w.s.reg.every(g => g.pop >= 0 && Number.isFinite(g.pop)));
});
test('出来事：払えない選択は断り、一時的な効果は期限で消える', () => {
  const w = new G.World({ seed: 3, size: 's' }), n = w.s.nat[0], ev = { k: 'windmill', r: n.cap, n: -1 }; n.stock.wood = 0; w.s.event = ev; ok.match(w.resolveEvent(0), /足りません/); ok.ok(w.s.event); n.stock.wood = 900; const a = w.m(0, 'food'); ok.equal(w.resolveEvent(0), null); ok.ok(w.m(0, 'food') > a); w.s.e = n.fx[0].e; w.s.nextEvent = 1e9; w.tickEvent(); ok.equal(n.fx.length, 0); ok.equal(w.m(0, 'food'), a);
});
test('出来事：ほかに候補がある限り、同じものを繰り返さない', () => {
  const w = new G.World({ seed: 8, size: 's' }), seen = []; for (let k = 0; k < 24; k++) { const ev = w.pickEvent(0); ok.ok(ev); seen.push(ev.k); (w.s.evlog ??= []).push(ev.k); if (k % 6 === 5 && w.s.nat[0].era < 4) w.grant(0, w.s.nat[0].era + 1); } ok.ok(new Set(seen).size >= 23, seen.join());
});
test('年表：終わりにも1こま足し、同じ時刻は重ねない', () => { const w = new G.World({ seed: 2, size: 's', spectate: 1 }); for (let k = 0; k < 130; k++) w.tick(); const n = w.s.hist.e.length; w.sample(); w.sample(); ok.equal(w.s.hist.e.length, n + 1); ok.equal(w.s.hist.nat[0].reg.length, n + 1); ok.equal(w.s.hist.own.length, n + 1); });
