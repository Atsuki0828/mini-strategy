const test=require('node:test'), assert=require('node:assert/strict'), G=require('./load.js');
const E=G.E;
test('固有兵の訓練予約と兵科が保存され、演習の迎撃補正が働く',()=>{
  const w=setup(), r=w.s.nat[0].cap, key='エジプト・ナイル槍兵';
  assert.equal(w.enlist(0,r,key),null);
  const loaded=new G.World({save:w.save()});
  loaded.finishTraining(r,0);
  const b=G.Battle.practice(loaded,true);
  const u=b.s.units.find(v=>v.st.type==='spear'), t=b.s.foes[0];
  assert.equal(u.st.beats,'cav');
  t.k='cav';
  const base=b.impact(u,t).factor;
  u.hold=true;
  assert.ok(Math.abs(b.impact(u,t).factor/base-1.3)<1e-6);
  for(let n=0;n<200;n++) b.tick();
  assert.ok(b.s.units.every(x=>Number.isFinite(x.hp)));
});
function setup(){
  const w=new G.World({seed:247,map:'earth'});
  for(const n of w.s.nat) for(const k of E.GOODS) n.stock[k]=5000;
  return w;
}
test('全兵科の解禁時代・文明・徴兵費・分隊・軍費を照合',()=>{
  const w=setup();
  for(const u of Object.values(E.CORPS)){
    const i=u.civ?w.s.nat.findIndex(n=>n.name===u.civ):0;
    assert.ok(i>=0,u.key);
    const n=w.s.nat[i], r=n.cap;
    if(u.civ) assert.match(w.specialistError((i+1)%11,r,u.key),/固有/);
    if(u.era){n.era=u.era-1;assert.ok(w.specialistError(i,r,u.key));}
    n.era=u.era; for(const k of E.GOODS) n.stock[k]=5000;
    w.s.reg[r].pop=20;
    const before={...n.stock}, cost=w.specialistCost(i,u.key);
    assert.equal(w.enlist(i,r,u.key),null,u.key);
    for(const k in cost)assert.equal(n.stock[k],before[k]-cost[k],u.key);
    w.finishTraining(r,i);
    const a=w.s.arm.find(x=>x.corps===u.key);
    assert.equal(a.u[u.role],1,u.key);
    assert.ok(w.strength(a)>0 && w.armyBill(i).gold>0,u.key);
    w.drop(a);
  }
});
test('全装備を工房で生産し、支給・返却できる',()=>{
  const w=setup(), n=w.s.nat[0], a=w.addArmy(0,n.cap,{inf:1,rng:1,cav:1,sie:1});
  for(const [k,g] of Object.entries(E.GEAR)){
    n.era=g.era;
    assert.equal(w.produce(0,k),null,k);
    for(let t=0;t<100 && n.forge.length;t++)w.tickForge(0);
    assert.equal(n.depot[k],1,k);
    assert.equal(w.issue(0,a.id,k,1),null,k);
    assert.ok(w.strength(a)>0 && w.armyBill(0).kit>0,k);
    assert.equal(w.issue(0,a.id,k,-1),null,k);
    assert.equal(n.depot[k],1,k);
  }
});
