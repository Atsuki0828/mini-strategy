/* 指揮する戦闘。防衛モードの Sim から地形・経路・移動の計算だけを借りる。
   side 0 = プレイヤー (s.units)、side 1 = 敵 (s.foes) */
(function (G) {
  const E = G.E, D = G.D, T = D.TILE, DT = D.DT, W = D.W, H = D.H;
  const BASE = {
    inf: { hp: 92, speed: 62, range: 26, dmg: 11, rate: 1, r: 9 }, rng: { hp: 52, speed: 66, range: 135, dmg: 9, rate: 1.1, shot: 320, r: 8 },
    cav: { hp: 112, speed: 112, range: 28, dmg: 15, rate: 1, r: 11 }, sie: { hp: 80, speed: 40, range: 215, dmg: 27, rate: 2.5, shot: 230, aoe: 48, r: 12, wreck: 3.5 },
  };
  const SHAPE = { inf3: { range: 92, shot: 420, dmg: 9.5 }, inf4: { range: 112, shot: 480, dmg: 9.5 }, rng4: { range: 165, rate: .38, dmg: 4.4, shot: 520 }, cav4: { hp: 190, speed: 74, range: 120, shot: 420, aoe: 26, dmg: 22, rate: 1.7, r: 13 } };
  const F = E.FIELD, LIMIT = F.duration, MAX = F.max;
  const clamp = (v,min,max) => Math.max(min,Math.min(max,v));

  class Battle extends G.Sim {
    constructor(world, b, me) {
      const seed = world.seed ^ b.r * 991; super({ save: { state: { seed, diff: 'normal', t: 0, wave: 0, timer: 0, res: {}, blds: [], units: [], foes: [], spawn: [], tech: { done: {}, queue: [], prog: 0 }, boons: [], id: 1, over: null, stat: {} } } });
      this.rand = G.rng(seed ^ b.id);
      this.squads = [[],[]];
      this.stats = [0,1].map(()=>({flanks:0,charges:0,blocks:0,routes:0}));
      this.rallyReady = 0;
      this.formation = 'line'; this.world = world; this.b = b; this.me = me; const S = world.sides(b); this.mySide = S[0].some(a => a.own === me) ? 0 : 1; this.attacker = this.mySide === 0; this.land = world.map.regs[b.r].land; this.shape(seed);
      this.own = [S[this.mySide].some(a => a.own === me) ? me : S[this.mySide][0].own, S[1 - this.mySide][0].own]; const g = world.s.reg[b.r]; this.fort = b.fort ? world.count(b.r, 'fort') : 0; this.count = [{}, {}]; this.full = [{}, {}];
      const camp = { x: (D.HQ.x + 1) * T, y: (D.HQ.y + 1) * T }; this.camp = camp; this.spots = this.attacker ? [{ x: 30 * T, y: camp.y }, { x: camp.x + (b.fort ? 130 : 90), y: camp.y }] : [{ x: camp.x + (b.fort ? 130 : 90), y: camp.y }, { x: 30 * T, y: camp.y }];
      [0, 1].forEach(sd => this.deploy(sd, S[sd === 0 ? this.mySide : 1 - this.mySide]));
      if (b.fort) { const sd = this.attacker ? 1 : 0, own = g.own, add = (k, x, y) => { const q = D.BUILD[k], c = q.size * T / 2, e = { id: this.s.id++, k, tx: x, ty: y, x: x * T + c, y: y * T + c, lv: 1, hp: q.hp * Math.sqrt(E.ERA[world.s.nat[own].era].pow) * (k === 'hq' ? 1.8 : 1.3), build: 0, cd: 0, hit: -99, side: sd }; e.max = e.hp; this.s.blds.push(e); return e; }; this.hqb = add('hq', D.HQ.x, D.HQ.y); const era = world.s.nat[own].era, spot = [[16, 19], [16, 28], [19, 22], [19, 26], [13, 18]]; for (let i = 0; i < Math.min(5, this.fort); i++) add(era >= 3 && i % 2 ? 'cannon' : 'tower', ...spot[i]); }
      for (const e of this.s.blds) { const n = D.BUILD[e.k].size; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) this.map[(e.ty + y) * W + e.tx + x] = 'plain'; }
      this.reindex(); for (const u of [...this.s.units, ...this.s.foes]) if (this.blocked(u.x, u.y)) { const p = this.freeSpot(u.x, u.y); u.x = u.px = p.x; u.y = u.py = p.y; } for (const u of this.s.units) u.post = { x: u.x, y: u.y };
      this.hp0 = [this.hpOf(0), this.hpOf(1)]; this.think = 0;
    }
    /* 地域の地形に合わせて戦場を塗り替える。中央は必ず通れるようにする */
    shape(seed) {
      const r = G.rng(seed + 5), m = this.map; for (let y = 10; y < 38; y++) for (let x = 6; x < 46; x++) if (m[y * W + x] === 'water') m[y * W + x] = this.land === 'marsh' ? 'mud' : 'plain';
      const fill = { forest: ['forest', 16, 3.2], hill: ['hill', 13, 3], mountain: ['hill', 20, 3.4], desert: ['hill', 6, 2.6], marsh: ['mud', 15, 3.2], plain: ['forest', 4, 2] }[this.land]; if (this.land === 'desert' || this.land === 'plain' || this.land === 'mountain') for (let i = 0; i < m.length; i++) if (m[i] === 'forest' && r() < (this.land === 'plain' ? .4 : .9)) m[i] = 'plain';
      for (let i = 0; i < fill[1]; i++) { const cx = 8 + r() * 42, cy = 8 + r() * 32, R = fill[2] * (.6 + r() * .7); for (let y = cy - R | 0; y <= cy + R; y++) for (let x = cx - R | 0; x <= cx + R; x++) if (x >= 0 && y >= 0 && x < W && y < H && Math.hypot(x - cx, y - cy) < R && m[y * W + x] !== 'water') m[y * W + x] = fill[0]; }
      // 防衛用マップの城道と採掘跡は野戦には持ち込まない。
      for (let i = 0; i < m.length; i++) {
        if (m[i] === 'ore' || m[i] === 'road' || (this.land === 'plain' && m[i] === 'mud')) m[i] = 'plain';
      }
    }
    /* 演習は複製した世界で実施する。本国の資金・兵・乱数は変わらない。 */
    static practice(world,actual=false) {
      const w = new G.World({save:world.save()}), s = w.s, i = s.me, j = i ? 0 : 1, r = s.nat[i].cap;
      const add = (o,k,count,name) => {
        const a = w.addArmy(o,r,{[k]:count});
        a.name = name;
        return a;
      };
      const b = {r,fort:false,drill:true,id:0};
      if (actual) {
        const l = s.arm.filter(a => a.own === i && !a.gar && !a.bat);
        if (!l.length) return null;
        b.a = l.map(a => a.id);
        s.nat[j].era = s.nat[i].era;
        b.d = l.map(a => w.addArmy(j,r,a.u).id);
      } else {
        s.nat[i].era = s.nat[j].era = 2;
        const troop = o => [add(o,'inf',8,'近衛歩兵隊'), add(o,'inf',6,'槍兵隊'),
          add(o,'rng',6,'弩兵隊'), add(o,'cav',4,'遊撃騎兵隊')];
        const l = troop(i);
        l[0].kit = {plate:8}; l[1].kit = {spear:6}; l[2].kit = {bow:6}; l[3].kit = {lance:4};
        b.a = l.map(a => a.id); b.d = troop(j).map(a => a.id);
      }
      return new Battle(w,b,i);
    }
    deploy(sd,armies) {
      const total = armies.reduce((v,a) => v + G.World.sum(a.u),0);
      const scale = Math.max(1,total/MAX);
      const list = sd ? this.s.foes : this.s.units, center = this.spots[sd];
      const sign = center.x > this.camp.x + 200 ? 1 : -1;
      for (const k of E.ROLES) {
        let index = 0;
        const groups = armies.filter(a => a.u[k]>0).map(a => ({a,n:Math.max(1,Math.round(a.u[k]/scale))}));
        const count = this.full[sd][k] = groups.reduce((v,g) => v + g.n,0);
        for (const {a,n} of groups) {
          const own = a.own, spec=E.CORPS[a.corps], era = spec?.era ?? (own < 0 ? 0 : this.world.s.nat[own].era);
          const stats = this.world.gearStats(a,k), weight = a.u[k]/n;
          const squad = {army:a.id,k,side:sd,original:a.u[k],name:this.world.squadName(a),own,era,
            gear:Object.keys(a.kit || {}).filter(v => E.GEAR[v].role === k), members:[]};
          this.squads[sd].push(squad);
          for (let j=0;j<n;j++,index++) {
            const row = Math.floor(index/F.group), width = Math.min(F.group,count-row*F.group);
            const slot = (index%F.group - (width-1)/2)*F.front;
            const y = center.y + (k==='cav' ? (index%2 ? 1 : -1)*(160+Math.floor(index/2)%5*30) : slot);
            const x = center.x + sign*((k==='cav' ? Math.floor(index/10) : row)*30 + (k==='sie' ? 120 : k==='rng' ? 72 : 0));
            const st = this.stat(own,era,k);
            if (spec) {
              st.type=spec.type; st.beats=spec.beats; st.terrain=spec.doctrine.terrain;
              st.hp*=spec.hp; st.dmg*=spec.atk; st.speed*=spec.speed;
              st.range=spec.range; st.rate*=spec.reload;
              st.shot=spec.range>=55 ? (st.shot || 380) : 0;
              if (spec.type==='bolt') st.aoe=0;
              if (['flame','assault'].includes(st.type)) st.aoe=25;
              if (['ram','engineer'].includes(st.type)) st.wreck=5;
              if (spec.doctrine.siege) st.wreck=(st.wreck||.55)*spec.doctrine.siege;
              if (st.type==='shield') st.guard=.09;
            }
            if (j < Math.round(stats.firearm*n) && !st.shot) { st.shot=380; st.range=90; }
            st.hp *= weight*(1+stats.hp);
            st.dmg *= weight*(1+stats.atk);
            st.speed *= 1+stats.speed;
            st.range += stats.range;
            st.guard = (st.guard||0)+stats.guard;
            st.shock = stats.shock;
            if (st.wreck) st.wreck *= 1+stats.siege;
            const ammo = st.shot ? F.ammo[k] + Math.round(stats.ammo) : 0;
            const u = {id:this.s.id++,side:sd,own,k,era,army:a.id,st,x,y,px:x,py:y,weight,
              hp:st.hp,max:st.hp,cd:this.rand()*.5,f:-sign,fx:-sign,fy:0,hit:-99,post:{x,y},order:null,focus:0,
              hold:false,stuck:0,morale:100*a.mor,fatigue:0,ammo,stock:ammo,broken:false,
              safe:0,rush:0,rushReady:0,volley:0,volleyReady:0,run:0,fired:-99};
            list.push(u);
            squad.members.push(u);
          }
        }
      }
    }

    stat(own, era, k) { const b = { ...BASE[k], ...(SHAPE[k + era] || {}) }, q = Math.sqrt(own < 0 ? .8 : E.ERA[era].pow) * (own < 0 ? 1 : Math.sqrt(this.world.m(own, k))); b.hp *= q * 3.6; b.dmg *= q; return b; }
    hpOf(sd) { return (sd ? this.s.foes : this.s.units).reduce((a, u) => a + Math.max(0, u.hp), 0); }
    ratio(sd) { return this.hp0[sd] ? this.hpOf(sd) / this.hp0[sd] : 0; }
    keep(sd) {
      const byArmy = {}, ratios = {byArmy};
      for (const k of E.ROLES) {
        let all = 0, left = 0;
        for (const q of this.squads[sd]) if (q.k === k) {
          const live = q.members.reduce((v,u) => v + (u.hp>0 ? (.35+.65*u.hp/u.max)*u.weight : 0),0);
          (byArmy[q.army] ??= {})[k] = Math.min(1,live/q.original);
          left += live; all += q.original;
        }
        ratios[k] = all ? left/all : 0;
      }
      return ratios;
    }
    result(win) {
      const k = [this.keep(0),this.keep(1)];
      return this.attacker ? {win,keep:k} : {win:1-win,keep:k.reverse()};
    }
    terrainAt(u) { return this.map[(u.y/T|0)*W + (u.x/T|0)]; }
    range(u) {
      if (u.st.shot && !u.ammo) return F.close - 10;
      return u.st.range * (u.st.shot && this.terrainAt(u)==='hill' ? F.high : 1);
    }
    squadInfo(q) {
      const list = q.members.filter(u => u.hp>0), n = list.length || 1;
      const avg = key => list.reduce((v,u) => v+u[key],0)/n;
      return {list,x:avg('x'),y:avg('y'),mor:avg('morale'),fat:avg('fatigue'),ammo:avg('ammo'),stock:avg('stock'),
        alive:list.reduce((v,u)=>v+u.weight,0),hp:list.reduce((v,u)=>v+u.hp,0)/q.members.reduce((v,u)=>v+u.max,0),
        broken:list.filter(u => u.broken).length, line:list.filter(u=>u.hold).length};
    }
    able(ids) { return ids.map(id=>this.byId.get(id)).filter(u=>u && u.st && u.hp>0 && !u.broken); }
    focus(ids,target) { super.focus(this.able(ids).filter(u=>this.byId.get(target)?.side!==u.side).map(u=>u.id),target); }
    hold(ids,on) { const l=this.able(ids); super.hold(l.map(u=>u.id),on); if (on) for (const u of l) u.rush=0; }
    arrange(ids,x,y) {
      const a = this.spots[0], dir = this.attacker ? -1 : 1;
      if (Math.abs(x-a.x)>F.prep || Math.abs(y-a.y)>F.prep*2) return '自軍の青い配置範囲を選んでください';
      const list = this.able(ids), form = E.FORMATION[this.formation], cols = Math.ceil(Math.sqrt(list.length*form.width));
      const places = list.map((u,j)=>{
        const row = Math.floor(j/cols), count=Math.min(cols,list.length-row*cols);
        const p = this.freeSpot(clamp(x-dir*row*form.gap,a.x-F.prep,a.x+F.prep),
          clamp(y+(j%cols-(count-1)/2)*form.gap,a.y-2*F.prep,a.y+2*F.prep));
        return p;
      });
      if (places.some(p=>this.blocked(p.x,p.y) || Math.abs(p.x-a.x)>F.prep || Math.abs(p.y-a.y)>2*F.prep)) return '建物から少し離してください';
      list.forEach((u,j)=>{
        const p=places[j]; u.x=u.px=p.x; u.y=u.py=p.y;
        u.post=p; u.order=null; u.focus=0; u.fx=u.f=dir; u.fy=0;
      });
      return null;
    }
    tactic(ids,key) {
      const t=this.s.t;
      if (key==='rally') {
        if (t<this.rallyReady) return '再集結の準備中です';
        const units = this.s.units.filter(u=>ids.includes(u.id) && u.morale<99);
        if (!units.length) return '士気の下がった兵を選んでください';
        for (const u of units) {
          u.morale=Math.min(100,u.morale+F.rally); u.broken=false; u.safe=0;
          u.post={x:u.x,y:u.y};
        }
        this.rallyReady=t+F.rallyCD;
        return null;
      }
      const l=this.able(ids);
      if (key==='charge') {
        const ready=l.filter(u=>!u.st.shot && u.fatigue<75 && u.rushReady<=t);
        if (!ready.length) return '突撃できる近接兵がいません';
        for (const u of ready) {
          const e=this.near(u.side?this.s.units:this.s.foes,u.x,u.y,W*T*2,v=>v.hp>0 && !v.broken);
          if (!e) continue;
          this.focus([u.id],e.id); u.rush=t+F.chargeTime; u.rushReady=t+F.chargeCD;
        }
        return null;
      }
      if (key==='volley') {
        const ready=l.filter(u=>u.ammo && u.volleyReady<=t);
        if (!ready.length) return '弾薬のある射撃兵が必要です';
        for (const u of ready) { u.volley=t+F.chargeTime; u.volleyReady=t+F.volleyCD; u.cd=0; }
        return null;
      }
      return '命令を選んでください';
    }

    command(ids, x, y, attack = true) {
      const us = this.able(ids); if (!us.length) return; const cx = us.reduce((a, u) => a + u.x, 0) / us.length, cy = us.reduce((a, u) => a + u.y, 0) / us.length, l = Math.hypot(x - cx, y - cy) || 1, dx = (x - cx) / l, dy = (y - cy) / l; const ord = { inf: 0, cav: 1, rng: 2, sie: 3 }; us.sort((a, b) => ord[a.k] - ord[b.k]);
      // 進む向きに対して横列を組む。近接が前、射手と攻城が後ろ
      const form = E.FORMATION[us[0].side ? 'line' : this.formation];
      const n = Math.max(2, Math.ceil(Math.sqrt(us.length * form.width)));
      us.forEach((u, i) => {
        const row = Math.floor(i / n), count = Math.min(n, us.length - row * n);
        const side = (i % n - (count - 1) / 2) * form.gap, back = row * form.gap;
        const p = this.freeSpot(
          Math.max(8, Math.min(W * T - 8, x - dx * back - dy * side)),
          Math.max(8, Math.min(H * T - 8, y - dy * back + dx * side)));
        u.order = { ...p, attack }; u.post = p; u.focus = 0; u.hold = false; u.stuck = 0;
      });
    }
    tick() {
      const s = this.s; if (s.over) return; s.t += DT; for (const l of [s.units, s.foes, this.shots]) for (const e of l) { e.px = e.x; e.py = e.y; }
      if (s.t >= this.think) { this.think = s.t + F.aiThink; this.plan(); }
      for (const u of s.units) this.step(u, s.foes); for (const u of s.foes) this.step(u, s.units); for (const b of s.blds) this.tower(b); this.separate();
      for (const p of this.shots) { const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), v = p.v * DT; if (d <= v + 4) { p.dead = true; this.land2(p); } else { p.x += dx / d * v; p.y += dy / d * v; } } this.shots = this.shots.filter(p => !p.dead);
      const live = e => e.hp > 0 || (this.byId.delete(e.id), false); s.units = s.units.filter(live); s.foes = s.foes.filter(live); const a = this.ratio(0), b = this.ratio(1);
      if (this.hqb && this.hqb.hp <= 0) this.end(this.attacker ? 0 : 1);
      else if (a < .2 || !s.units.some(u=>!u.broken)) this.end(1); else if (b < .2 || !s.foes.some(u=>!u.broken)) this.end(0); else if (s.t > LIMIT) this.end(this.attacker ? 1 : 0);
    }
    end(win) { this.s.over = win === 0 ? 'win' : 'lose'; this.events.push({ type: 'over' }); }
    left() { return Math.max(0, LIMIT - this.s.t); }
    enemyB(e) { let b = null, bd = 1e9; for (const o of this.s.blds) if (o.side !== e.side) { const g = this.edge(e, o); if (g < bd) { bd = g; b = o; } } return [b, bd]; }
    // 矢は発射時に着弾点を決める。発射後に向きを変えれば回避できる。
    fire(src,tgt,o) {
      super.fire(src,tgt,o);
      const p=this.shots.at(-1);
      const time=Math.hypot(p.x-p.tx,p.y-p.ty)/p.v;
      if (tgt.st) {
        p.tx+=(tgt.x-tgt.px)*time/DT*.82;
        p.ty+=(tgt.y-tgt.py)*time/DT*.82;
      }
      p.dist=Math.hypot(p.tx-p.x,p.ty-p.y);
      p.arc=(o.kind==='u_rng' && src.era<3 || o.kind==='u_sie' && src.era<3) ? Math.min(38,p.dist*.18) : 0;
    }
    turn(ids,x,y) {
      const l=this.able(ids);
      this.hold(ids,true);
      if (!l.length) return;
      const dx=x-l.reduce((a,u)=>a+u.x,0)/l.length, dy=y-l.reduce((a,u)=>a+u.y,0)/l.length;
      for (const u of l) this.face(u,u.x+dx,u.y+dy);
    }
    face(u,x,y) {
      const d=Math.hypot(x-u.x,y-u.y);
      if (d<1) return;
      u.fx=(x-u.x)/d; u.fy=(y-u.y)/d;
      if (Math.abs(u.fx)>.1) u.f=Math.sign(u.fx);
    }
    maneuver(u,x,y) {
      const rush=u.rush>this.s.t, ox=u.x, oy=u.y;
      this.walk(u,x,y,u.st.speed*(rush?F.chargeSpeed:1)*(1-F.fatigue*u.fatigue/100));
      const moved=Math.hypot(u.x-ox,u.y-oy);
      if (moved>.1) {
        this.face(u,2*u.x-ox,2*u.y-oy);
        u.run=Math.min(150,u.run+moved);
        u.fatigue=Math.min(100,u.fatigue+DT*(rush?F.runCost:F.stride));
        u.stuck=0;
      } else if ((u.stuck+=DT)>1.5) {
        u.order=null; u.focus=0; u.stuck=0; u.post={x:u.x,y:u.y};
      }
    }
    // 守備側の向きと攻撃方向の内積で側撃・背撃を判定。
    impact(u,t) {
      const dx=u.x-t.x, dy=u.y-t.y;
      const dot=(dx*t.fx+dy*t.fy)/(Math.hypot(dx,dy)||1);
      const flank=dot<F.flank, rear=dot<F.rear, braced=t.hold && !flank && t.k==='inf';
      const charge=!u.st.shot && u.run>=F.front*1.5 && (u.rush>this.s.t || u.k==='cav');
      let factor=(u.st.beats||E.ROLE[u.k].beats)===t.k ? 1.5 : 1;
      const type=u.st.type;
      if (u.st.terrain && this.terrainAt(u)===u.st.terrain || type==='forest' && this.terrainAt(u)==='forest' || type==='hill' && this.terrainAt(u)==='hill') factor*=1.35;
      if (type==='spear' && t.k==='cav' && u.hold) factor*=1.3;
      if (type==='shock' && flank) factor*=1.17;
      if (type==='anti' && t.k==='cav') factor*=1.3;
      if (type==='lancer' && charge) factor*=1.26;
      if (type==='beast') t.morale=Math.max(0,t.morale-4);
      if (flank) factor*=rear?F.rearHit:F.sideHit;
      if (braced) factor*= (u.k==='cav'?F.braceCav:F.brace) - t.st.guard;
      if (charge && !braced && this.terrainAt(u)!=='mud') factor*=F.rush+u.st.shock;
      if (u.st.shot && u.ammo) {
        if (this.terrainAt(t)==='forest') factor*=F.cover;
        if (this.terrainAt(u)==='hill' && this.terrainAt(t)!=='hill') factor*=F.highGround;
        if (Math.hypot(dx,dy)<F.close && ['rng','sie'].includes(u.k)) factor*=.55;
      }
      return {factor,flank,rear,charge:charge && !braced,braced};
    }
    resolveMorale(u) {
      const s=this.s, friends=u.side?s.foes:s.units;
      if (u.morale<=F.breakAt && !u.broken) {
        u.broken=true; u.hold=false; u.focus=0; u.rush=0; u.order=null; u.safe=0;
        this.stats[u.side].routes++;
        for (const v of friends) if (v!==u && !v.broken && Math.hypot(u.x-v.x,u.y-v.y)<F.support) v.morale=Math.max(0,v.morale-F.panic*.35);
      }
      if (!u.broken) return false;
      const base=this.spots[u.side], retreat=base.x>this.spots[1-u.side].x ? 1 : -1;
      const target=base.x+retreat*F.prep;
      if (Math.hypot(target-u.x,base.y-u.y)>20) this.maneuver(u,target,base.y);
      if (s.t-u.hit>2) u.safe+=DT; else u.safe=0;
      if (u.safe>=F.regroup) {
        u.broken=false; u.morale=F.rally; u.post={x:u.x,y:u.y}; u.run=0;
      }
      return true;
    }
    step(u,foes) {
      if (u.hp<=0 || this.resolveMorale(u)) return;
      if (u.rush<=this.s.t) u.rush=0;
      const d=u.st, s=this.s, range=this.range(u), shooting=d.shot && u.ammo>0;
      if (['medic','supply','morale','engineer'].includes(d.type) && s.t>=(u.aid||0)) {
        u.aid=s.t+6;
        for(const v of u.side?s.foes:s.units) {
          if(v.hp<=0 || Math.hypot(v.x-u.x,v.y-u.y)>110) continue;
          if(d.type==='medic') v.hp=Math.min(v.max,v.hp+v.max*.045);
          if(d.type==='morale') v.morale=Math.min(100,v.morale+7);
          if(d.type==='supply') v.ammo=Math.min(v.stock,v.ammo+2);
          if(d.type==='engineer' && ['sie','cav'].includes(v.k)) v.hp=Math.min(v.max,v.hp+v.max*.055);
        }
      }
      u.cd-=DT;
      const run=u.order && !u.order.attack;
      let t=u.focus ? this.byId.get(u.focus) : null;
      if (u.focus && (!t || t.hp<=0 || t.broken)) {
        u.focus=0; t=null; u.post={x:u.x,y:u.y};
      }
      if (!t && !run) {
        const ag=u.hold ? range+14 : Math.max(range+55,d.type==='recon'||d.type==='scout'?240:165);
        t=this.near(foes,u.x,u.y,ag,e=>e.hp>0 && !e.broken && (!u.hold || (e.x-u.x)*u.fx+(e.y-u.y)*u.fy >= -d.r));
        if (t && !shooting && !u.hold) {
          const c=this.near(foes,u.x,u.y,ag,e=>e.hp>0 && !e.broken && (u.st.beats||E.ROLE[u.k].beats)===e.k);
          if (c && Math.hypot(c.x-u.x,c.y-u.y)<Math.hypot(t.x-u.x,t.y-u.y)+50) t=c;
        }
        if (!t || u.k==='sie' && shooting) {
          const [b,g]=this.enemyB(u);
          if (b && g<range+(u.hold?0:60)) t=b;
        }
      }
      if (t) {
        const building=t.tx!==undefined;
        const gap=building ? this.edge(u,t) : Math.hypot(t.x-u.x,t.y-u.y)-t.st.r;
        if (gap<=range) {
          if (!u.hold) this.face(u,t.x,t.y);
          if (u.cd>0) return;
          const volley=shooting && u.volley>s.t;
          if (u.hold && !building && (t.x-u.x)*u.fx+(t.y-u.y)*u.fy < -d.r) return;
          const h=building ? {factor:d.wreck || .55} : this.impact(u,t);
          if (h.flank) this.stats[u.side].flanks++;
          if (h.charge) this.stats[u.side].charges++;
          if (h.braced) this.stats[t.side].blocks++;
          const factor=h.factor*(1-F.exhaustion*u.fatigue/100)*(.75+.25*u.morale/100);
          const damage=d.dmg*factor*(volley?F.volley:1)*(d.shot && !shooting ? .38 : 1);
          u.fatigue=Math.min(100,u.fatigue+(shooting?F.bowCost:F.meleeCost));
          u.cd=d.rate*(1+u.fatigue/250); u.fired=s.t; u.run=0; u.rush=0;
          const shock=(h.rear?F.rearShock:h.flank?F.flankShock:0)+(h.charge?7:0);
          if (shooting) {
            u.ammo--; u.volley=0;
            this.fire(u,t,{v:d.shot,dmg:damage,aoe:d.aoe,side:u.side,kind:'u_'+u.k,isB:building,shock});
          } else {
            this.ev('melee',{x:t.x,y:t.y}); this.hit(t,damage,shock);
          }
          return;
        }
        if (!u.hold) return this.maneuver(u,t.x,t.y);
      }
      const g=u.order || u.post, l=Math.hypot(g.x-u.x,g.y-u.y);
      if (l<6) u.order=null;
      if (u.order || !u.hold && l>=14) return this.maneuver(u,g.x,g.y);
      u.run=0;
      u.fatigue=Math.max(0,u.fatigue-F.recover*DT);
      if (s.t-u.hit>4) u.morale=Math.min(100,u.morale+DT*F.rest);
    }
    hit(e,q,shock=0) {
      if (e.hp<=0) return;
      e.hp-=q; e.hit=this.s.t;
      if (e.st) {
        e.morale=Math.max(0,e.morale-(q/e.max*F.moraleDmg+shock)*(e.hold?.78:1));
        if (shock) e.shaken=this.s.t+1;
      }
      if (e.hp>0) return;
      this.ev('die',{x:e.x,y:e.y,foe:e.side===1,k:e.k,b:e.tx!==undefined});
      if (e.tx!==undefined) {
        this.mark(e,0); this.byId.delete(e.id); this.s.blds.splice(this.s.blds.indexOf(e),1); this.fields.clear();
      } else {
        for (const u of (e.side?this.s.foes:this.s.units)) {
          if (u.hp>0 && Math.hypot(e.x-u.x,e.y-u.y)<F.support) u.morale=Math.max(0,u.morale-F.loss);
        }
      }
    }

    tower(b) { const d = D.BUILD[b.k]; if (!d.dmg) return; b.cd -= DT; if (b.cd > 0) return; const t = this.near(b.side ? this.s.units : this.s.foes, b.x, b.y, d.range, e => e.hp > 0); if (!t) return; b.cd = d.rate; this.fire(b, t, { v: d.shot, dmg: d.dmg * Math.sqrt(b.max / d.hp / 1.3) * 1.2, aoe: d.aoe, side: b.side, kind: b.k }); }
    land2(p) { if (p.aoe) { this.ev('boom', { x: p.tx, y: p.ty, r: p.aoe, k: p.kind }); for (const e of (p.side ? this.s.units : this.s.foes)) { const d = Math.hypot(e.x - p.tx, e.y - p.ty); if (d < p.aoe + e.st.r) this.hit(e, p.dmg * (d < p.aoe * .5 ? 1 : .6)); } if (p.isB) { const e = this.byId.get(p.id); if (e) this.hit(e, p.dmg); } } else { const e = this.byId.get(p.id); if (e && (e.tx !== undefined || Math.hypot(e.x-p.tx,e.y-p.ty) <= e.st.r+13)) this.hit(e, p.dmg,p.shock); } }
    separate() { const l = [...this.s.units, ...this.s.foes]; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], dx = b.x - a.x, dy = b.y - a.y, m = (a.st.r + b.st.r) * .9; if (Math.abs(dx) > m || Math.abs(dy) > m) continue; const d = Math.hypot(dx, dy); if (!d) { this.slide(a,-1,0); this.slide(b,1,0); continue; } if (d >= m) continue; const p = Math.min(1.6, (m - d) * .3); this.slide(a, -dx / d * p, -dy / d * p); this.slide(b, dx / d * p, dy / d * p); } }
    /* 敵の作戦。攻め手なら前進、守り手なら引きつけて迎え撃つ。優勢なら打って出る */
    plan() {
      const player=this.s.units.filter(u=>!u.broken), foe=this.s.foes.filter(u=>!u.broken);
      if (!player.length || !foe.length) return;
      const mean = list => ({x:list.reduce((a,u)=>a+u.x,0)/list.length,y:list.reduce((a,u)=>a+u.y,0)/list.length});
      const m=mean(player), e=mean(foe), t=this.s.t;
      const advance=this.b.drill ? t>F.drillAdvance : !this.attacker ? t>4 : t>25 && this.hpOf(1)>this.hpOf(0)*(this.fort?1.9:1.15) || t>145 && !this.fort;
      const close=this.near(player,e.x,e.y,330);
      const line=[];
      for (const u of foe) {
        const target=this.near(player,u.x,u.y,Math.max(this.range(u)+25,145));
        if (target) {
          if (u.k==='cav' && !u.st.shot && !u.rush && u.rushReady<=t) this.tactic([u.id],'charge');
          if (u.k==='inf' && !advance && !u.hold && target.k==='cav') {
            this.face(u,target.x,target.y); this.hold([u.id],true);
          }
          if (u.ammo && u.volleyReady<=t) this.tactic([u.id],'volley');
          continue;
        }
        if (u.order || u.focus || !advance && !close) continue;
        if (u.k==='cav') {
          const rear=player.filter(v=>v.k==='rng' || v.k==='sie');
          const p=rear.length ? mean(rear) : m;
          if (!u.wing) {
            u.wing=true;
            this.command([u.id],p.x,p.y+(u.y<e.y?-210:210),false);
          } else this.command([u.id],p.x,p.y);
        } else line.push(u.id);
      }
      if (line.length) this.command(line,m.x,m.y);
    }
  }
  G.Battle = Battle;
})(globalThis.MS);
