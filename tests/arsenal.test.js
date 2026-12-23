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
  n.stock.gold=-2;ok.ok(w.strength(a)<boosted);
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
  for(let j=0;j<7;j++)w.tickForge(0);
  w.issue(0,a.id,'shield',1);
  const copy=new G.World({save:w.save()});
  ok.deepEqual(copy.save(),w.save());ok.equal(copy.s.nat[0].forge[0].left,3);
  for(let j=0;j<5;j++){w.tick();copy.tick()}
  ok.deepEqual(copy.save(),w.save());
});
test('演習は本国の状態を変更せず、部隊別の士気、方向、陣地、疲労、弾薬が機能する',()=>{
  const {w}=setup(), snap=w.save(), b=G.Battle.practice(w);
  const cav=b.s.units.find(u=>u.k==='cav'), def=b.s.foes[0], bow=b.s.units.find(u=>u.k==='rng');
  ok.equal(b.arrange([bow.id],b.spots[0].x,b.spots[0].y),null);ok.ok(b.arrange([bow.id],1,2));
  def.hold=true; def.fx=1;def.fy=0;cav.x=def.x+25;cav.y=def.y;cav.run=120;
  const front=b.impact(cav,def);ok.ok(front.braced);
  cav.x=def.x-25;ok.ok(b.impact(cav,def).factor>front.factor);
  bow.x=def.x+80;bow.y=def.y;bow.cd=0;
  const ammo=bow.ammo;ok.equal(b.tactic([bow.id],'volley'),null);ok.ok(b.tactic([bow.id],'volley'));
  b.step(bow,[def]);ok.equal(bow.ammo,ammo-1);ok.ok(bow.fatigue>0);
  bow.ammo=0;ok.ok(b.range(bow)<40);
  bow.morale=1;b.resolveMorale(bow);ok.ok(bow.broken);ok.equal(b.tactic([bow.id],'rally'),null);ok.ok(!bow.broken);
  ok.ok(b.tactic([bow.id],'rally'));
  for(let j=0;j<200;j++)b.tick();
  ok.deepEqual(w.save(),snap);
});
test('同じ兵種の別分隊には被害を転嫁しない。全滅した勝者は復活しない',()=>{
  const {w,a,r}=setup(), b=w.addArmy(0,r,{inf:2});
  w.s.war.push({id:900,a:[1],d:[0],t:0,sc:0});w.recalc();
  const e=w.addArmy(1,r,{inf:6});w.engage(e);
  const battle=w.s.bat[0], x=new G.Battle(w,battle,0);
  for(const u of x.s.units.filter(u=>u.army===b.id)) x.hit(u,u.max);
  const q=x.result(0);
  w.settleBattle(battle.id,q.win,q.keep);
  ok.equal(w.arm(b.id),undefined);ok.equal(a.u.inf,3);ok.equal(a.xp,1);
  ok.ok(!w.s.arm.some(x=>x.bat));
});
test('倉庫の空きを超える購入と不正な数量は決済しない',()=>{
  const {w,n}=setup();n.stock.food=w.storeLimit(0)-1;
  const prev=w.save();for(const q of [NaN,Infinity,0,20])ok.ok(w.deal(0,'food',q));
  ok.deepEqual(w.save(),prev);
});
