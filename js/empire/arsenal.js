/* 既存の兵営と部隊を使った軍需・分隊編成。kit は品目別の配備数。 */
(function (G) {
  const E = G.E, R = E.SUPPLY, gear = E.GEAR, sum = G.World.sum;
  const bonus = ['hp','atk','speed','ammo','range','siege','guard','shock'];
  const valid = k => Object.hasOwn(gear, k);
  Object.assign(G.World.prototype, {
    specialistError(i,r,key) {
      const spec=this.C(key), n=this.s.nat[i], g=this.s.reg[r];
      if (!spec) return '編制を選んでください';
      if (spec.civ && (this.s.mapk!=='earth' || spec.civ!==n.name)) return spec.civ+'固有';
      if (spec.tpl) { if (spec.tpl.own!==i || spec.tpl.old) return '編制を選んでください'; const e=this.tplError(i,spec.tpl); if (e) return e; }
      else if (!this.corpsOpen(i,key)) return '「'+E.STUDY.NODE[spec.node].name+'」の研究が必要です';
      if (!g || g.own!==i || g.occ>=0 || !this.count(r,'camp') || this.besieged(r)) return '稼働中の兵営が必要です';
      if (g.rq.length>=6) return '訓練待ちがいっぱいです';
      if (this.army(i)>=this.cap(i)) return '兵力上限です';
      if (g.pop<2) return '人口不足';
      const cost=this.specialistCost(i,key);
      return this.has(i,cost)?null:this.lack(i,cost);
    },
    specialistCost(i,key) { return this.specCost(i,this.C(key)); },
    specCost(i,spec) {
      const rate=this.m(i,'recruit');
      return this.mix(i,Object.fromEntries(Object.entries(spec.cost).map(([k,v])=>[k,Math.ceil(v*rate)])));
    },
    enlist(i,r,key) {
      const err=this.specialistError(i,r,key);
      if (err) return err;
      const g=this.s.reg[r];
      const cost=this.specialistCost(i,key);
      this.pay(i,cost,'train'); g.pop-=this.draftPop(r);
      this.fitPop(r); this.enqueue(r,key,cost);
      return null;
    },
    finishTraining(r,i) {
      const g=this.s.reg[r], key=g.rq.shift(), spec=this.C(key), role=spec?.role || key;
      g.rp=0; g.rc?.shift();
      const to=this.s.div.length?this.postFor(i,r):null, div=to?.here?to.div:0, want=to&&!to.here?to.div:0; // 新兵の配属先の師団
      let a=this.at(r).find(o=>o.own===i && !o.bat && !o.gar && !o.path.length && !o.flee && !o.ref && o.corps===spec?.key && (o.div||0)===div && (o.want||0)===want);
      if (!a) {
        a=this.addArmy(i,r,{});
        if (spec) a.corps=key;
        if (div) a.div=div; if (want) a.want=want;
      }
      const t=sum(a.u);
      a.mor=(a.mor*t+.8)/(t+1);
      a.u[role]++;
      a.xp=((a.xp||0)*t+this.startXp(spec?.key))/(t+1);
      if (a.pk) a.pk[role]=Math.max((a.pk[role]||0)+1,a.u[role]);
      if (spec && i===this.s.me) this.note(spec.name+'の訓練が完了しました',{r,good:1});
    },
    storeLimit(i) { return 600 * (1 + this.s.nat[i].era) + this.regsOf[i].length * 60; },
    forgeRate(i) {
      let camps = 0;
      for (const r of this.regsOf[i]) if (this.ctrl(r) === i && !this.besieged(r)) camps += this.count(r,'camp');
      return camps ? Math.min(R.speedCap, 1 + (camps-1)*R.extraCamp) : 0;
    },
    forgeError(i,k,qty) {
      const n = this.s.nat[i];
      if (!valid(k) || !Number.isInteger(qty) || qty < 1 || qty > R.queue) return '生産数を確認してください';
      const g = gear[k];
      if (!this.gearOpen(i,k)) return '「'+E.STUDY.NODE[g.node].name+'」の研究が必要です';
      if (!this.forgeRate(i)) return '包囲・占領されていない自国の兵営が必要です';
      if (n.forge.length + qty > R.queue) return '生産待ちがいっぱいです';
      const c = Object.fromEntries(Object.entries(this.gearCost(i,k)).map(([key,v]) => [key,v*qty]));
      return this.has(i,c) ? null : this.lack(i,c);
    },
    produce(i,k,qty=1) {
      const error = this.forgeError(i,k,qty);
      if (error) return error;
      const n = this.s.nat[i], g = gear[k];
      const c = this.gearCost(i,k); this.give(i,c,-qty); this.booking(i,c,-qty,'gear');
      for (let j=0;j<qty;j++) n.forge.push({k,left:g.time,c});
      return null;
    },
    cancelForge(i,index) {
      const n = this.s.nat[i];
      if (!Number.isInteger(index) || !n.forge[index]) return '生産予定がありません';
      const [job] = n.forge.splice(index,1);
      this.give(i,job.c); this.booking(i,job.c,1,'gear');
      return null;
    },
    tickForge(i) {
      const n = this.s.nat[i];
      if (!n.forge.length) return;
      const q = n.forge[0];
      q.left -= this.forgeRate(i);
      if (q.left > 0) return;
      n.forge.shift();
      if (n.forge.length) n.forge[0].left += q.left;
      n.depot[q.k] = (n.depot[q.k] || 0) + 1;
      if (i === this.s.me && n.autoKit === false) this.note(gear[q.k].name + 'が完成。軍事の「装備」で支給できます', {good:1});
    },
    squadName(a) {
      if (a.name) return a.name;
      if (a.corps) return this.C(a.corps).name+' 第'+a.id+'隊';
      if (a.gar) return '守備隊';
      const k = E.ROLES.reduce((p,q) => a.u[p] >= a.u[q] ? p : q);
      return '第' + a.id + E.ROLE[k].name + '隊';
    },
    readyError(i,a) {
      if (!a || a.own !== i || a.gar || i < 0) return '自軍の分隊を選んでください';
      if (a.bat || a.path.length || a.flee > 0) return '行軍・交戦・退却中は変更できません';
      if (this.s.reg[a.r].own !== i || this.ctrl(a.r) !== i || this.besieged(a.r)) return '包囲されていない自領で整備してください';
      return null;
    },
    rename(i,id,name) {
      const a = this.arm(id);
      if (!a || a.gar || a.own !== i || typeof name !== 'string') return '分隊を選んでください';
      name = name.trim();
      if (!name || [...name].length > 12 || /[<>"&'\x00-\x1f]/.test(name)) return '記号を避けて12文字以内で命名してください';
      a.name = name;
      return null;
    },
    // 同じ部位の装備は兵数まで。異なる武器の混在と一部配備に対応。
    vacant(a,k,slot=this.sl(a,k)) {
      const role = this.gr(a,k);
      let n = a.u[role];
      for (const v in a.kit) if (this.gr(a,v) === role && this.sl(a,v) === slot) n -= a.kit[v];
      return Math.max(0,Math.floor(n + 1e-6));
    },
    issue(i,id,k,qty,slot) {
      const a = this.arm(id), err = this.readyError(i,a);
      if (err) return err;
      if (!valid(k) || !Number.isInteger(qty) || !qty) return '装備を確認してください';
      const n = this.s.nat[i], count = a.kit?.[k] || 0;
      if (qty > 0) {
        // 鹵獲した装備は、自国の時代より新しくても使える
        slot ??= this.sl(a,k); if (!(a.kit?.[k] > 0) || slot === 7) this.asSide(a,k,slot === 7);
        if (qty > this.vacant(a,k)) return '対象の兵種に空きがありません';
        if ((n.depot[k] || 0) < qty) return '在庫が足りません';
      } else if (count + qty < 0) {
        if (count > 0 && -qty < count + 1) qty = -count; // 損耗で端数になった分はまとめて返す
        else return '返却できる数を超えています';
      }
      n.depot[k] = (n.depot[k] || 0) - qty;
      a.kit ??= {};
      a.kit[k] = count + qty;
      if (!a.kit[k]) { delete a.kit[k]; this.asSide(a,k,false); }
      return null;
    },
    returnKit(a) {
      const n = this.s.nat[a.own];
      for (const k in a.kit) n.depot[k] = (n.depot[k] || 0) + a.kit[k];
      delete a.kit; delete a.side;
    },
    /* その部隊が品を入れている枠。短剣や拳銃は、副武器として配ったら 7 */
    sl(a,k) { return a.side?.[k] ? 7 : gear[k].slot; },
    asSide(a,k,on) { if (on) (a.side ??= {})[k] = 1; else if (a.side) { delete a.side[k]; if (!Object.keys(a.side).length) delete a.side; } },
    // 戦死者の装備は失う。分割の場合は受け取り側へそのまま渡す。
    trimGear(a,to) {
      if (!a.kit) return;
      const left = {};
      for (const k of Object.keys(a.kit)) {
        const role = this.gr(a,k), slot = role + this.sl(a,k);
        left[slot] ??= Math.max(0,Math.round(a.u[role]*10)/10);
        const move = Math.max(0,a.kit[k] - left[slot]);
        if (to && move) { to.kit ??= {}; to.kit[k] = (to.kit[k]||0) + move; if (a.side?.[k]) this.asSide(to,k,true); }
        a.kit[k] = Math.round((a.kit[k] - move)*10)/10;
        left[slot] = Math.round((left[slot] - a.kit[k])*10)/10;
        if (!a.kit[k]) delete a.kit[k];
      }
    },
    detach(i,id,counts,name) {
      const a = this.arm(id);
      if (!a || a.own !== i || i < 0 || a.gar || a.bat || a.path.length || a.flee > 0 || a.ref) return a?.ref ? '編制を変える訓練の途中です' : '待機中の分隊を選んでください';
      const u = {};
      for (const k of E.ROLES) {
        const v = counts?.[k] ?? 0;
        if (!(v >= 0) || Math.abs(v*10 - Math.round(v*10)) > 1e-6 || v > a.u[k] + 1e-6) return '兵数を確認してください';
        u[k] = v;
      }
      if (!sum(u) || sum(u) >= sum(a.u) - 1e-6) return '双方に兵を残してください';
      if (name && (!name.trim() || [...name].length > 12 || /[<>"&'\x00-\x1f]/.test(name))) return '分隊名を確認してください';
      const b = this.addArmy(i,a.r,u);
      if (name) b.name = name.trim();
      b.mor = a.mor;
      if (a.corps) b.corps=a.corps;
      if (a.div) b.div=a.div;
      if (a.norein) b.norein=1;
      if (a.std) b.std={...a.std};
      if (a.xp) b.xp = a.xp;
      if (a.green) b.green = a.green;
      a.pk ??= {...a.u};
      for (const k of E.ROLES) {
        a.u[k] = Math.max(0, Math.round((a.u[k] - u[k])*10)/10);
        a.pk[k] = Math.max(a.u[k], (a.pk[k] || 0)-u[k]);
      }
      this.trimGear(a,b);
      return null;
    },
    gearStats(a,k) {
      const stat = {firearm:0,atk:0,hp:0,speed:0,range:0,ammo:0,guard:0,shock:0,siege:0};
      if (!a.u[k] || !a.kit) return stat;
      const pay = 1 - (1 - R.unpaid) * Math.min(1, (this.s.nat[a.own].unpaid || 0) * 1.5);
      // 自動戦闘中の兵数は小数。装備の効果が損耗で増幅しないよう部位別に上限を設ける。
      const strength=Math.max(1,a.u[k]), occupied=E.SLOTS.map(()=>0);
      for (const key in a.kit) if (this.gr(a,key) === k) occupied[this.sl(a,key)]+=a.kit[key];
      for (const key in a.kit) {
        const g = gear[key];
        if (this.gr(a,key) !== k) continue;
        const slot = this.sl(a,key), share = pay * (slot === 7 ? E.SIDE_WEIGHT : 1) * a.kit[key] / Math.max(occupied[slot],strength);
        if (g.firearm) stat.firearm+=share;
        for (const attr of bonus) if (g[attr]) stat[attr] += share * g[attr];
      }
      return stat;
    },
    gearPower(a,k,siege=false) {
      const g = this.gearStats(a,k);
      return 1 + (g.atk + g.hp)*.5 + g.range/450 + g.ammo/200 + g.guard*.5 + g.shock*.12 + (siege ? g.siege : 0);
    },
    kitFee(a) {
      let fee = 0;
      for (const k in a.kit) fee += a.kit[k]*gear[k].fee*(a.side?.[k] ? .5 : 1);
      return fee;
    },
    armyBill(i,one) {
      const n = this.s.nat[i], total = this.army(i), size = one ? sum(one.u) : total;
      let far = 0, kit = 0, specialist = 0;
      for (const a of one ? [one] : this.s.arm) if (a.own === i) {
        far += sum(a.u)*R.march*Math.max(0,this.depth(a)-1);
        if (a.kit) kit += this.kitFee(a);
        if (a.corps) specialist+=sum(a.u)*(this.C(a.corps).fee-R.wage*(1+n.era*R.wageEra));
      }
      const rate = this.m(i,'upkeep'), base = R.wage*(1+n.era*R.wageEra)*rate;
      const extra = Math.max(0,total-this.cap(i))*R.excess*rate*size/(total || 1);
      const food = size*R.ration*(1+n.era*R.rationEra);
      return {food,wage:size*base+specialist*rate,far:far*base,extra,kit,gold:(size+far)*base+extra+kit+specialist*rate};
    },
  });
})(globalThis.MS);
