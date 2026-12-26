/* 研究の進み方と時代の移り変わり、兵の世代、装備の自動支給。world.js の World に足す。画面には触らない。
   n.sd: おえた研究 {id:1}  n.sp: 途中の進み具合 {id:0〜1}  n.st: 分野ごとの今の研究  n.sw: 分野への配分（なければ自動） */
(function (G) {
  const E = G.E, S = E.STUDY, N = S.NODE, FIELDS = Object.keys(S.FIELD), sum = G.World.sum, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const add = o => { for (const k of Object.getOwnPropertyNames(o)) Object.defineProperty(G.World.prototype, k, Object.getOwnPropertyDescriptor(o, k)); };
  add({
    // ---- 兵の世代 -----------------------------------------------------
    /* その国の基本兵の世代（0〜4）。まだいない兵種は -1 */
    gen(i, role) { return i < 0 ? 0 : this.gens[i][role]; },
    genOf(sd) { const g = { inf: 0, rng: 0, cav: -1, sie: -1 }; for (const k in sd) { const n = N[k]; if (n?.base) g[n.base] = Math.max(g[n.base], n.era); } return g; },
    /* 部隊の兵の世代。専門兵は兵科の時代のまま、鹵獲した兵器は扱える最低の世代 */
    unitEra(a, role) { if (a.own < 0) return 0; const c = this.C(a.corps); return c && (c.role === role || !c.tpl) ? c.era : Math.max(E.ROLE[role].era || 0, this.gen(a.own, role)); },
    force(a, role) { if (a.own < 0) return .8; const c = this.C(a.corps); return (c?.field && c.role === role ? c.field : E.FIELD[role][this.unitEra(a, role)]) * this.ammo(a, role); },
    unitName(a, role) { const c = this.C(a.corps); return c && (c.role === role || !c.tpl) ? c.name : E.ROLE[role].names[this.unitEra(a, role)]; },
    baseName(i, role) { return E.ROLE[role].names[Math.max(E.ROLE[role].era || 0, this.gen(i, role))]; },

    // ---- 地形と塹壕 ---------------------------------------------------
    footing(a, k, land) { const t = E.FOOTING[land], u = this.C(a.corps), tank = k === 'cav' && this.unitEra(a, k) === 4 && (!u || ['armor', 'tankhunter', 'scout'].includes(u.type)); return t[tank ? 1 : { cav: 0, rng: 2, sie: 3, inf: 4 }[k]]; },
    /* 研究で決まる陣地の段階（0〜3） */
    digLevel(i) { if (i < 0) return 0; const sd = this.s.nat[i].sd; let v = 0; E.DIG.NODE.forEach((k, j) => { if (sd[k]) v = j + 1; }); return v; },
    /* その戦いで守り手が使える陣地の段階。半分以上掘れた分隊と守備隊だけが使える */
    battleDig(b) { let v = 0; for (const id of b.d) { const a = this.arm(id); if (a && (a.gar || (a.dig || 0) >= .5)) v = Math.max(v, this.digLevel(a.own)); } return v; },
    /* 陣地による守り手の打たれ強さの倍率。敵に戦車が多いと効き目が落ちる */
    cover(b, A, D) { let q = 0, n = 0; for (const a of D) { const lv = this.digLevel(a.own), dug = a.gar ? 1 : a.dig || 0; for (const k of E.ROLES) { const u = a.u[k] || 0; n += u; if (lv && k !== 'cav') q += u * (E.DIG.LV[lv] - 1) * dug; } } if (!q || !n) return 1; let tank = 0, m = 0; for (const a of A) for (const k of E.ROLES) { const v = (a.u[k] || 0) * this.force(a, k); m += v; if (k === 'cav' && a.own >= 0 && this.unitEra(a, k) === 4) tank += v; } const lv = Math.max(...D.map(a => this.digLevel(a.own))); return 1 + q / n * (1 - E.DIG.TANK[lv] * (m ? tank / m : 0)); },

    // ---- 研究 ---------------------------------------------------------
    /* 史実の年が、遊ぶ期間のどこにあたるか（0〜1） */
    yearPos(y) { const k = E.CAL_K, q = Math.exp(-k), f = clamp((E.CAL[1] - y) / (E.CAL[1] - E.CAL[0]), 0, 1); return -Math.log(f * (1 - q) + q) / k; },
    /* 交流のある国のうち、その研究をおえている数 */
    spread(i, id) { const n = this.s.nat[i]; if (!n.seen || n.seen.e + 40 < this.s.e) { n.seen = { e: this.s.e, l: this.s.nat.map((m, j) => j).filter(j => j !== i && !this.s.nat[j].dead && (n.trade[j] || this.known(i, j))) }; } let c = 0; for (const j of n.seen.l) if (this.s.nat[j].sd[id]) c++; return c; },
    early(id) { return clamp((this.yearPos(N[id].year) - this.s.e / this.END - S.FREE) * S.EARLY, 0, S.MAX - 1); },
    studyCost(i, id) { const x = N[id], n = this.s.nat[i]; const [s0, s1] = S.STEP[x.era ? 1 : 0]; return S.COST[x.era] * x.w * this.KP * (s0 + s1 * Math.min(20, this.doneIn(i, x.era))) * (1 + this.early(id)) * (1 - Math.min(S.SPREAD_MAX, S.SPREAD * this.spread(i, id))) * (x.era < n.era ? S.OLD : 1) * (x.line ? this.m(i, 'mil') : 1); },
    /* 馬のいない新大陸の国は、旧大陸の国と交流するまで騎兵を研究できない */
    horses(i) { const R = this.map.regs, n = this.s.nat[i]; if (!R[n.cap].newWorld || n.met) return true; if (!n.seen || n.seen.e + 40 < this.s.e) this.spread(i, 'inf00'); if (n.seen.l.some(j => !R[this.s.nat[j].cap].newWorld)) { n.met = 1; return true; } return false; },
    doneIn(i, era) { const n = this.s.nat[i]; let d = 0; for (const f of FIELDS) for (const k of S.BY[era][f]) if (n.sd[k] && !S.START.includes(k)) d++; return d; },
    /* 同じ系統の前の段階をおえていれば始められる（民生は時代ごとに順番） */
    studyError(i, id) { const x = N[id], n = this.s.nat[i]; if (!x) return '研究を選んでください'; if (n.sd[id]) return '研究ずみです'; if (x.era > n.era) return `${E.ERA[x.era].name}から研究できます`; if (x.line === 'cav' && x.era < 4 && !this.horses(i)) return '新大陸には馬がいません。旧大陸の国と接触すると研究できます'; const prev = (x.line || x.field) + x.era + (x.j - 1); if (x.j && !n.sd[prev]) return `先に「${N[prev].name}」が必要です`; return null; },
    canStudy(i, f) { const n = this.s.nat[i], o = []; for (let e = n.era; e >= 0; e--) for (const k of S.BY[e][f]) if (!this.studyError(i, k)) o.push(k); return o; },
    /* 時代の進み具合 { all, need, f:{分野:[おえた数, 要る数, 総数]}, ok, p } */
    eraState(i, era = this.s.nat[i].era) { const n = this.s.nat[i], b = S.BY[era], q = S.NEED[era], f = {}; let all = 0, ok = true, p = 0; for (const k of FIELDS) { const d = b[k].filter(x => n.sd[x]).length; f[k] = [d, q[k], b[k].length]; all += d; if (d < q[k]) ok = false; p += Math.min(d, q[k]); } const least = FIELDS.reduce((a, k) => a + q[k], 0), extra = Math.max(0, q.all - least), over = Math.min(extra, all - p); return { all, need: q.all, sum: q.sum, f, ok: ok && all >= q.all, p: Math.min(1, (p + over) / (least + extra)) }; },
    /* その時代までに終わった研究の割合 */
    eraShare(i, era) { const n = this.s.nat[i]; let d = 0; for (const f of FIELDS) for (const k of S.BY[era][f]) if (n.sd[k]) d++; return d / S.NEED[era].sum; },
    /* おまかせで次に選ぶ研究。時代に足りない分野では今の時代の安いものを、そうでなければ国の気質に合うものを */
    pickStudy(i, f) {
      const n = this.s.nat[i], l = this.canStudy(i, f); if (!l.length) return null; const T = this.type(i), st = this.eraState(i), war = this.inWar(i);
      const like = id => { const x = N[id]; let v = 1; if (x.era < n.era) v *= x.base ? 1.6 : .45; if (x.line) { v *= { inf: 1.05, rng: 1, cav: .95, sie: .85, log: .9 }[x.line]; if (x.base) v *= 1.5; if (war) v *= 1.1; } for (const [k, q] of x.eff) { const d = Math.abs(q - 1) * 4; if (k === 'food' && (n.net.food || 0) < .5) v += d * 2; if (k === 'gold' && (n.net.gold || 0) < 0) v += d * 2; if (k === 'know') v += d * T.know; if ((k === 'adm' || k === 'calm') && this.over(i) > .5) v += d * 2; if (['inf', 'rng', 'cav', 'sie', 'army'].includes(k)) v += d * T.war * .5; } if (st.f[f][0] < st.f[f][1] && x.era === n.era) v *= 1.5; return v / this.studyCost(i, id); };
      return l.sort((a, b) => like(b) - like(a))[0];
    },
    /* 分野への配分。自動なら、時代に足りない分野へ多く回す */
    studyShare(i) {
      const n = this.s.nat[i]; if (n.sw) return n.sw; const st = this.eraState(i), T = this.type(i), o = {}; let t = 0;
      const lack = st.need - st.all; for (const f of FIELDS) { const [d, q, c] = st.f[f], left = Math.max(0, q - d), taste = { mil: .5 * T.war + (this.inWar(i) ? .25 : 0), prod: .45 * T.grow, trade: .45 * T.gold, soc: .45 * T.know }[f]; o[f] = left + (c - d > 0 ? taste * (1 + Math.max(0, lack) * .15) : .05); t += o[f]; } for (const f of FIELDS) o[f] /= t; return o;
    },
    /* 知識を各分野の研究へ流し込む */
    addKnow(i, v) {
      const n = this.s.nat[i]; if (!(v > 0)) return 0; const w = this.studyShare(i), on = [];
      for (const f of FIELDS) { let id = n.st[f]; if (!id || this.studyError(i, id)) id = n.st[f] = n.want?.[f] && !this.studyError(i, n.want[f]) ? n.want[f] : this.pickStudy(i, f); if (id && w[f] > 0) on.push([f, id, w[f]]); }
      const t = on.reduce((a, x) => a + x[2], 0); if (!t) return 0;
      for (const [f, id, q] of on) { let left = v * q / t, k = id; for (let g = 0; g < 6 && k && left > 0; g++) { const c = this.studyCost(i, k), p = n.sp[k] || 0, need = (1 - p) * c; if (left < need) { n.sp[k] = p + left / c; left = 0; } else { left -= need; this.finishStudy(i, k); k = n.st[f] = n.want?.[f] && !this.studyError(i, n.want[f]) ? n.want[f] : this.pickStudy(i, f); } } }
      return v;
    },
    finishStudy(i, id) {
      const n = this.s.nat[i], x = N[id], me = i === this.s.me; n.sd[id] = 1; delete n.sp[id]; for (const f in n.want || {}) if (n.want[f] === id) delete n.want[f];
      this.remod(i); if (me) { this.tellTpl(i); this.note(`研究「${x.name}」が完成しました`, { good: 1, study: id }); this.ev.push({ type: 'study', id }); }
      if (this.eraState(i).ok && E.ERA[n.era + 1]) this.eraUp(i);
    },
    setStudy(i, id) { const e = this.studyError(i, id); if (e) return e; const n = this.s.nat[i], f = N[id].field; n.want ??= {}; n.want[f] = id; n.st[f] = id; return null; },
    /* 配分を決める。w が null なら自動に戻す */
    setShare(i, w) { const n = this.s.nat[i]; if (!w) { delete n.sw; return null; } const t = FIELDS.reduce((a, f) => a + Math.max(0, w[f] || 0), 0); if (!(t > 0)) return '配分を確認してください'; n.sw = Object.fromEntries(FIELDS.map(f => [f, Math.max(0, w[f] || 0) / t])); return null; },
    /* 今の時代の残りにかかる知識の目安 */
    eraWork(i) { const n = this.s.nat[i], st = this.eraState(i); return Math.max(0, st.need - st.all) * S.COST[n.era] * this.KP; },
    /* 研究の残り時間（刻）。知識が入らなければ Infinity */
    studyEta(i, id) { const n = this.s.nat[i], w = this.studyShare(i), v = Math.max(0, n.net.know || 0) * w[N[id].field]; return v > 0 ? (1 - (n.sp[id] || 0)) * this.studyCost(i, id) / v : Infinity; },
    /* 国の方針（二択）を選べるか */
    policyLeft(i, k) { const t = E.TECH[k], n = this.s.nat[i]; if (t.era > n.era) return 99; let d = 0; for (const f of FIELDS) for (const x of S.BY[t.era][f]) if (n.sd[x]) d++; return t.era < n.era ? 0 : Math.max(0, S.POLICY[t.pair] - d); },
    /* 試験・演習・計測用：指定の時代までの研究をすべておえた状態にする */
    grant(i, era, all = true) { const n = this.s.nat[i]; n.era = era; n.sd = {}; for (const k in N) if (N[k].era < era || N[k].era === era && all) n.sd[k] = 1; n.sp = {}; n.st = {}; this.remod(i); },

    // ---- 標準装備と自動支給 ------------------------------------------
    gearOpen(i, k) { return !!this.s.nat[i].sd[E.GEAR[k].node]; },
    /* その兵がその装備を使えるか（車両に馬具、古い兵に銃などは合わない） */
    /* 武器の持ち方と兵の種類。枠の決まり（E.slotError）に渡す。w: 主武器の品 */
    ctx(corps, era, role, w) {
      const c = this.C(corps), t = c?.type, kind = role === 'sie' || c?.kind === 'gun' ? 'gun' : role === 'cav' ? (era === 4 && (!c || c.kind === 'car' || ['armor', 'tankhunter'].includes(t)) ? 'car' : c && /象/.test(c.name) ? 'beast' : 'horse') : 'foot';
      return { kind, arm: E.armOf(w || E.GEAR[c?.g?.[0]]) || E.armOfShape(G.Battle.shapeOf(this.bodyOf(corps), role, era)) };
    },
    /* w: 主武器の品（わかっているとき）。枠を省くと、その品の本来の枠 */
    fits(corps, era, role, k, slot = E.GEAR[k].slot, w) {
      const g = E.GEAR[k]; if (g.era > era) return false; const c = this.C(corps); if (slot) return !E.slotError(this.ctx(corps, era, role, w), slot, k); if (g.role !== role && !(c?.tpl && !c.tpl.body)) return false; if (c?.tpl && !c.tpl.body) return c.g[0] === k; const T = c?.type, veh = role === 'cav' && era === 4 && (!c || ['armor', 'tankhunter', 'scout'].includes(T));
      if (role === 'cav') { const vg = g.cat === 'vehicle' || /戦車/.test(g.name); if (veh !== vg) return false; }
      if (role === 'inf' && /投槍/.test(g.name) && T !== 'skirmish' || role === 'cav' && g.name === '騎兵銃' && !['mounted', 'scout'].includes(T)) return false; // 白兵の兵に飛び道具を自動では配らない
      if (role === 'inf') { const gun = g.cat === 'rifle' || !!g.firearm, sh = era >= 3 || T === 'shot'; if (gun !== sh) return false; if (/火炎|対戦車|手榴弾/.test(g.name) && !['flame', 'anti'].includes(T)) return false; if (T === 'flame' && !/火炎/.test(g.name) || T === 'anti' && !/対戦車/.test(g.name)) return false; if (T === 'spear' && era < 3 && g.cat !== 'pole') return false; if (T === 'shock' && era < 3 && g.cat === 'pole') return false; }
      if (role === 'rng') { if (['cross', 'rapid'].includes(T) ? g.cat !== 'cross' : ['bow', 'long'].includes(T) && g.cat !== 'bow') return false; if (era >= 3 && g.cat === 'bow') return false; }
      return true;
    },
    /* 兵科ごとの標準装備。研究ずみの中で最も新しく性能の高いもの。まず武器を決め、それに合う品をほかの枠に選ぶ */
    stdKit(i, a, role) {
      const n = this.s.nat[i], era = this.unitEra(a, role), hand = a.std?.[role + 0], key = `${i}|${a.corps || ''}|${role}|${era}|${hand || ''}`; this.kits ??= {}; if (this.kits[key]) return this.kits[key]; const o = E.SLOTS.map(() => null);
      const pick = (slot, w) => { let v = 0; for (const k in E.GEAR) { const g = E.GEAR[k]; if (g.slot !== slot && !(slot === 7 && E.SIDE[k] && k !== w) || g.era < era - 1 || !this.gearOpen(i, k) || !this.fits(a.corps, era, role, k, slot, E.GEAR[w])) continue; const q = g.era * 2 + N[g.node].stage * .5 + (g.atk || 0) + (g.hp || 0) + (g.guard || 0) + (g.siege || 0) + (g.shock || 0) * .5 + (g.range || 0) / 200 + (g.ammo || 0) / 100 + (g.speed || 0) * .5 + (slot === 7 && g.name === '銃剣' ? 3 : 0); if (q > v) { v = q; o[slot] = k; } } };
      pick(0); const w = hand && hand !== '-' ? hand : this.C(a.corps)?.g?.[0] || o[0]; for (const s of E.slotsFor(this.ctx(a.corps, era, role, E.GEAR[w]))) if (s) pick(s, w);
      return this.kits[key] = o;
    },
    /* 分隊が持つべき装備。手で決めたもの（a.std）が優先 */
    wants(i, a, role, slot) { const m = a.std?.[role + slot]; if (m) return m === '-' ? null : m; if (this.s.nat[i].autoKit === false) return null; const c = this.C(a.corps), t = c?.g && c.role === role ? c.g[slot] : null; return t === '-' ? null : t && !(slot && a.std?.[role + 0]) ? t : this.stdKit(i, a, role)[slot]; },
    /* その分隊のその兵種が持てる枠（画面用） */
    slotsOf(i, a, role) { return E.slotsFor(this.ctx(a.corps, this.unitEra(a, role), role, E.GEAR[this.wants(i, a, role, 0)])); },
    setStd(i, id, k, slot) {
      const a = this.arm(id); if (!a || a.own !== i || a.gar) return '自軍の分隊を選んでください'; const g = E.GEAR[k], role = g && this.gr(a, k); if (!g || !a.u[role]) return '対象の兵がいません'; slot ??= g.slot;
      if (slot) { const e = E.slotError(this.ctx(a.corps, this.unitEra(a, role), role, E.GEAR[this.wants(i, a, role, 0)]), slot, k); if (e) return e; }
      if (this.sl(a, k) !== slot && a.kit?.[k]) { const n = this.s.nat[i]; n.depot[k] = (n.depot[k] || 0) + a.kit[k]; delete a.kit[k]; this.asSide(a, k, false); } (a.std ??= {})[role + slot] = k; return null;
    },
    clearStd(i, id) { const a = this.arm(id); if (!a || a.own !== i) return '自軍の分隊を選んでください'; delete a.std; return null; },
    /* 数刻ごとに、自領で待機中の分隊へ装備を配る。足りなければ工房に発注する。金に余裕がないときは作らない */
    autoKit(i) {
      if ((this.s.e + i) % 4) return; const n = this.s.nat[i], floor = 60 + 60 * n.era, rich = n.stock.gold > floor && ((n.net.gold || 0) > 0 || n.stock.gold > floor * 4), used = new Set(); n.kitHold = !rich;
      for (const a of this.s.arm) { if (a.own !== i || a.gar) continue; const ready = !this.readyError(i, a);
        for (const role of E.ROLES) if (a.u[role] >= 1) { if (ready && a.kit) { const ok = this.slotsOf(i, a, role); for (const o in { ...a.kit }) if (this.gr(a, o) === role && !ok.includes(this.sl(a, o))) { n.depot[o] = (n.depot[o] || 0) + a.kit[o]; delete a.kit[o]; this.asSide(a, o, false); } } for (const slot of E.SLOT_ORDER) {
          const k = this.wants(i, a, role, slot); if (!k) continue; used.add(k); if (!ready) continue; if (a.kit?.[k] && this.sl(a, k) !== slot) continue; const need = Math.floor(a.u[role] - (a.kit?.[k] || 0) + 1e-6); if (need < 1) continue; const have = Math.floor(n.depot[k] || 0);
          if (have > 0) { let q = Math.min(need, have), room = this.vacant(a, k, slot); if (room < q) for (const o in { ...a.kit }) { if (room >= q) break; const g = E.GEAR[o]; if (o === k || this.gr(a, o) !== role || this.sl(a, o) !== slot) continue; const c = Math.min(a.kit[o], Math.ceil(q - room)); a.kit[o] -= c; n.depot[o] = (n.depot[o] || 0) + c; if (a.kit[o] < .05) delete a.kit[o]; room = this.vacant(a, k, slot); } q = Math.min(q, room); if (q > 0) this.issue(i, a.id, k, q, slot); }
          else if (rich && this.gearOpen(i, k) && n.forge.length < 6 && !n.forge.some(q => q.k === k)) { const q = Math.min(need, 3), c = this.gearCost(i, k); if (Object.keys(c).every(x => n.stock[x] - c[x] * q >= (x === 'gold' ? floor * .6 : 25))) this.produce(i, k, q); }
        } } }
      // 型落ちで誰も使わない在庫は、材料の一部に戻す
      if ((this.s.e + i) % 40 === 0 && n.autoKit !== false) for (const k in n.depot) if (!used.has(k) && n.depot[k] >= 1 && E.GEAR[k].era < n.era) { { const c = this.gearCost(i, k); for (const x in c) n.stock[x] += c[x] * .35 * n.depot[k]; } delete n.depot[k]; }
    },
    /* 専門兵のうち、費用に見合って強いもの。CPUの徴兵と「主力」の表示に使う */
    corpsWorth(i, u) { const c = this.specCost(i, u); let v = 0; for (const k in c) v += c[k] * E.GOOD[k].price; const role = ['morale', 'medic', 'supply', 'engineer', 'recon', 'scout'].includes(u.type) ? .6 : 1; return (u.field || E.FIELD[u.role][u.era]) * (u.atk + u.hp) / 2 * role / Math.sqrt(v || 1); },
    corpsOpen(i, key) { const u = this.C(key); return u.tpl ? !this.tplError(i, u.tpl) : !!this.s.nat[i].sd[u.node]; },
    /* 今の主力：研究ずみのうち、系統ごとに新しいもの。固有兵はいつも出す */
    mainCorps(i) { const n = this.s.nat[i], o = []; const ok = Object.values(E.CORPS).filter(u => this.corpsOpen(i, u.key) && (!u.civ || this.s.mapk === 'earth' && u.civ === n.name)); for (const line of Object.keys(S.LINE)) { const l = ok.filter(u => N[u.node].line === line && !u.civ).sort((a, b) => N[b.node].year - N[a.node].year); if (!l.length) continue; const top = N[l[0].node].year, last = l.filter(u => N[u.node].year === top); const more = l.filter(u => N[u.node].year !== top).sort((a, b) => this.corpsWorth(i, b) - this.corpsWorth(i, a)); o.push(...last.concat(more).slice(0, line === 'log' ? 2 : 3)); } return ok.filter(u => u.civ && u.era >= n.era - 1).concat(o).map(u => u.key); },
  });
})(globalThis.MS);
