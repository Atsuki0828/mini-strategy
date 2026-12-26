/* node --test tests/arsenal.test.js */
const test = require('node:test'), ok = require('node:assert/strict'), G = require('./load.js');
const setup = () => {
  const w=new G.World({seed:247,map:'earth'}), n=w.s.nat[0], a=w.s.arm[0];
  return {w,n,a,r:n.cap};
};
const same=(a,b)=>ok.ok(Math.abs(a-b)<.000001,`${a} vs ${b}`);
test('兵器工房は材料を先払いし、包囲で停止、取消で返却する',()=>{
  const {w,n,r}=setup(), stock={...n.stock};
  for (const [k,q] of [['bow',1],['shield',-1],['shield',13],['shield',.2],['unknown',1]]) ok.ok(w.produce(0,k,q));
  ok.deepEqual(n.stock,stock);
  ok.equal(w.produce(0,'spear',3),null);
  ok.equal(n.stock.wood,stock.wood-21);
  w.s.reg[r].siege={by:1};
  w.tickForge(0); ok.equal(n.forge[0].left,G.E.GEAR.spear.time);
  w.s.reg[r].siege=null;
  w.tickForge(0); ok.equal(w.cancelForge(0,0),null);
  ok.equal(n.stock.wood,stock.wood-14);
  for(let j=0;j<8;j++) w.tickForge(0);
  ok.equal(n.depot.spear,2); ok.equal(n.forge.length,0);
});
test('装備は実際に金を消費し、赤字で効果が低下する',()=>{
  const {w,n,a}=setup(), before=w.income(0), power=w.strength(a);
  n.depot.spear=4;n.depot.shield=4;
  ok.ok(w.issue(0,a.id,'spear',4)); ok.equal(w.issue(0,a.id,'spear',3),null);
  ok.ok(w.issue(0,a.id,'spear',1)); ok.equal(w.issue(0,a.id,'shield',3),null);
  ok.ok(w.issue(0,a.id,'spear',-4));ok.ok(w.issue(1,a.id,'spear',1));
  same(before.gold-w.income(0).gold,3*(G.E.GEAR.spear.fee+G.E.GEAR.shield.fee));
  const boosted=w.strength(a);
  ok.ok(boosted>power);
  const expected=n.stock.gold+w.income(0).gold; w.tickNation(0);same(n.stock.gold,expected);
  n.unpaid=1;ok.ok(w.strength(a)<boosted);n.unpaid=0;
  a.bat=77;ok.ok(w.issue(0,a.id,'spear',-1));a.bat=0;
  ok.equal(w.issue(0,a.id,'spear',-1),null); ok.equal(n.depot.spear,2);
});
test('分隊の編成・統合・解散は兵数、補充枠、装備数を維持する',()=>{
  const {w,n,a,r}=setup(); n.depot={shield:3,pouch:1}; w.issue(0,a.id,'shield',3);w.issue(0,a.id,'pouch',1);
  const orig=w.save();
  ok.ok(w.detach(0,a.id,{inf:3,rng:1})); ok.ok(w.detach(0,a.id,{inf:-1}));
  ok.ok(w.detach(0,a.id,{inf:1},'<x>'));ok.deepEqual(w.save(),orig);
  ok.equal(w.detach(0,a.id,{inf:1,rng:1},'近衛隊'),null);
  const b=w.s.arm.at(-1);
  ok.equal(b.name,'近衛隊'); ok.deepEqual(b.kit,{shield:1,pouch:1});ok.equal(a.kit.shield,2);
  ok.equal(w.army(0),4);ok.equal(w.lost(a)+w.lost(b),0);
  b.path=[1];ok.ok(w.merge(r,0));b.path=[];
  ok.equal(w.merge(r,0),null);ok.equal(a.kit.shield,3);
  a.u.inf=2;w.trimGear(a);ok.equal(a.kit.shield,2);
  w.disband(a.id);ok.deepEqual(n.depot,{shield:2,pouch:1});
});
test('工房・分隊名・装備の保存、バージョン6からの再開',()=>{
  const {w,n,a}=setup();
  const old=w.save();old.v=old.state.v=6;
  for(const country of old.state.nat){delete country.depot;delete country.forge}
  const migrated=new G.World({save:old});
  ok.deepEqual(migrated.save(),w.save());
  w.rename(0,a.id,'盾の一隊');w.produce(0,'shield',2);
  for(let j=0;j<3;j++)w.tickForge(0);
  w.issue(0,a.id,'shield',1);
  const copy=new G.World({save:w.save()});
  ok.deepEqual(copy.save(),w.save());ok.equal(copy.s.nat[0].forge[0].left,1);
  for(let j=0;j<5;j++){w.tick();copy.tick()}
  ok.deepEqual(copy.save(),w.save());
});
test('倉庫の空きを超える購入と不正な数量は決済しない',()=>{
  const {w,n}=setup();n.stock.food=w.storeLimit(0)-1;
  const prev=w.save();for(const q of [NaN,Infinity,0,20])ok.ok(w.deal(0,'food',q));
  ok.deepEqual(w.save(),prev);
});
