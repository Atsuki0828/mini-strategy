/* 編制：兵の種類・訓練・装備から部隊の中身を決める。world.js の World に足す。画面には触らない。
   s.tpl: [{ k:'t12', own, fam, v, kind, body, tr, g:[枠ごとの品。並びは E.SLOTS], name, old, roll, hide, told }]
     中身は書き換えず、変えるときは新しい版（同じ fam）を足す。old: 旧版  roll: 旧版の部隊を順に更新する
     body: 車体・砲・支援・文明固有の土台になる兵科（E.CORPS のキー）。徒歩と騎乗はふつう空で、武器から性格が決まる
     g の値: 装備のキー、null=おまかせ、'-'=なし
   部隊の a.corps が編制のキー。C(key) が、編制も昔の兵科も同じ形の仕様にして返す
   a.ref: 編制を変える訓練中 { k, left, tot, c }  a.green: 弓などに持ち替えた直後で、腕がまだ伴わない期限（s.e） */
(function (G) {
  const E = G.E, T = E.MUSTER, GEAR = E.GEAR, N = E.STUDY.NODE, sum = G.World.sum, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const add = o => { for (const k of Object.getOwnPropertyNames(o)) Object.defineProperty(G.World.prototype, k, Object.getOwnPropertyDescriptor(o, k)); };
  const TWO = /両手|大剣|パイク|ハルバード/, THROW = /投槍/, bad = v => [...v].length > 12 || /[<>"&'\x00-\x1f]/.test(v);
  const ranged = g => g && (g.cat === 'bow' || g.cat === 'cross' || THROW.test(g.name)), gun = g => g && g.cat === 'rifle';
  /* 兵科がどの種類の土台か */
  const KIND = c => c.role === 'sie' || c.name === '迫撃砲兵' ? 'gun' : ['morale', 'medic', 'supply', 'engineer'].includes(c.type) || c.name === '伝令騎兵' || c.name === '観測兵' ? 'aid' : c.role !== 'cav' ? 'foot' : /戦象|象上/.test(c.name) ? 'horse' : c.era === 4 || /チャリオット|戦車弓兵|戦闘車/.test(c.name) ? 'car' : 'horse';
  /* 土台として選べる兵科。徒歩と馬の普通の兵科は、武器と防具の組み合わせで作るので含めない */
  for (const c of Object.values(E.CORPS)) { c.kind = KIND(c); c.solid = !!c.civ || !['foot', 'horse'].includes(c.kind) || /象/.test(c.name); }
  const quality = (k, sc = 1) => { const g = GEAR[k]; return g.era * 2 + N[g.node].stage * .5 + (g.atk || 0) + (g.hp || 0) + (g.guard || 0) + (g.shock || 0) * .5 + (g.range || 0) / 200 + (g.speed || 0) * .5; };
  /* 武器の仲間。同じ仲間の中で新しい物に更新する */
  const family = g => /火炎/.test(g.name) ? 'flame' : /対戦車/.test(g.name) ? 'anti' : g.name === '手榴弾' || /拳銃|散弾/.test(g.name) ? 'side' : g.name === '投石紐' ? 'sling' : THROW.test(g.name) ? 'throw' : g.name === '狙撃銃' ? 'sniper' : g.name === '戦車砲' ? 'tank' : g.name === '騎兵銃' ? 'carbine' : g.name === 'サーベル' ? 'sabre' : g.cat;
  function typeOf(t) {
    const g = GEAR[t.g[0]], b = GEAR[t.g[3]], f = g && family(g); if (!g) return 'spear';
    if (t.kind === 'horse') return ranged(g) || gun(g) || f === 'carbine' ? 'mounted' : g.cat === 'horse' && f !== 'sabre' ? 'lancer' : 'horse';
    if (f === 'flame' || f === 'anti' || f === 'sniper') return f; if (gun(g)) return /手榴弾|短機関銃|自動小銃|散弾/.test(g.name) && !/半自動/.test(g.name) ? 'assault' : 'shot';
    if (f === 'throw' || f === 'sling') return 'skirmish'; if (g.cat === 'bow') return /長弓/.test(g.name) ? 'long' : 'bow'; if (g.cat === 'cross') return /連弩|機関銃/.test(g.name) ? 'rapid' : 'cross';
    if (g.cat === 'pole') return 'spear'; if (b?.cat === 'wall') return 'shield'; return t.tr === 2 ? 'elite' : 'shock';
  }
  const chassis = {}; // 見た目と、武器が届くまでの手持ちの武器に使う兵科
  function chassisOf(role, type, era) { return chassis[role + type + era] ??= (l => (l.filter(c => c.type === type).sort((a, b) => Math.abs(a.era - era) - Math.abs(b.era - era) || a.era - b.era)[0] || l.sort((a, b) => Math.abs(a.era - era) - Math.abs(b.era - era))[0]).key)(Object.values(E.CORPS).filter(c => !c.solid && c.role === role)); }
  function autoName(t) {
    if (t.body) return (t.tr === 1 ? '' : T.TRAIN[t.tr].tag) + E.CORPS[t.body].name; const g = GEAR[t.g[0]], b = GEAR[t.g[1]], n = g.name, heavy = b && (/全身|板金|重/.test(b.name) || b.cat === 'mail' && b.era >= 1), f = family(g);
    let s; if (t.kind === 'horse') s = f === 'carbine' || gun(g) ? '騎銃兵' : g.cat === 'bow' ? '弓騎兵' : g.cat === 'cross' ? '弩騎兵' : f === 'throw' ? '投槍騎兵' : f === 'sabre' ? '軽騎兵' : GEAR[t.g[10]] ? '重装騎兵' : '槍騎兵';
    else s = f === 'throw' ? '投槍兵' : f === 'sling' ? '投石兵' : g.cat === 'bow' ? (/長弓/.test(n) ? '長弓兵' : '弓兵') : /ボルト|半自動/.test(n) ? '小銃兵' : /^自動小銃/.test(n) ? '自動小銃兵' : /ライフル/.test(n) && !/対戦車/.test(n) ? 'ライフル兵' : /対戦車/.test(n) ? '対戦車兵' : /手榴弾/.test(n) ? '擲弾兵' : gun(g) || g.cat === 'cross' ? n.replace(/器$/, '') + '兵' : g.cat === 'pole' ? (/パイク|ハルバード|長槍/.test(n) ? n + '兵' : '槍兵') : g.cat === 'axe' ? (/両手|大剣/.test(n) ? n + '兵' : '斧兵') : '剣兵';
    if (heavy && t.kind === 'foot' && !ranged(g) && !gun(g)) s = '重装' + s; return (T.TRAIN[t.tr].tag + s).slice(0, 12);
  }
  function compile(t) {
    if (t.g.length !== E.SLOTS.length) t = { ...t, g: E.fitG(t.g) };
    const R = T.TRAIN[t.tr], base = { key: t.k, tpl: t, g: t.g, civ: '', trait: '', doctrine: {}, name: t.name || autoName(t), tr: t.tr, kind: t.kind };
    if (t.body) { const b = E.CORPS[t.body]; return { ...b, ...base, civ: b.civ, trait: b.trait, doctrine: b.doctrine, chassis: b.key, atk: b.atk * R.grade, hp: b.hp * R.grade, speed: b.speed * R.speed, cost: Object.fromEntries(Object.entries(b.cost).map(([k, v]) => [k, Math.max(1, Math.ceil(v * R.cost))])), fee: b.fee * R.fee, train: Math.ceil(b.train * R.time) }; }
    const g = GEAR[t.g[0]], type = typeOf(t), [pr, beats, power, health, pace, range, trait] = E.PATTERN[type], role = t.kind === 'horse' ? 'cav' : ranged(g) ? 'rng' : pr === 'rng' && type !== 'sniper' ? 'rng' : g.cat === 'cross' ? 'rng' : 'inf', era = Math.max(E.ROLE[role].era || 0, g.era);
    const rate = .42 * power + .37 * health + .21 * pace + (range > 160 ? .08 : 0), cost = {}; for (const [k, v] of Object.entries(E.ROLE[role].cost[era])) cost[k] = Math.max(1, Math.ceil(v * rate * R.cost)); cost.gold = (cost.gold || 0) + Math.ceil(rate * (2 + era * 2) * R.cost * (t.tr ? 1 : .4));
    // 銃の時代に白兵の武器を選んでも、銃兵の強さにはならない
    const cold = era >= 3 && role === 'inf' && !gun(g), field = cold ? E.FIELD.inf[2] : E.FIELD[role][era];
    return { ...base, role, era, type, beats, trait, range, field, atk: power * R.grade, hp: health * R.grade, speed: pace * R.speed, cost, chassis: chassisOf(role, type, cold ? 2 : era), node: g.node, fee: +(.115 * (1 + era * .3) * rate * (role === 'cav' ? 1.35 : 1) * R.fee).toFixed(3), train: Math.ceil(E.TRAIN * rate * R.time), reload: type === 'rapid' ? .58 : type === 'sniper' ? 1.65 : type === 'cross' ? 1.3 : 1 };
  }

  add({
    /* 兵の絵の名前。部隊の編制（番号か中身）から決める。当てはまる物がなければ空で、兵種と時代の絵になる */
    lookOf(c) { if (typeof c === 'string') c = this.C(c); if (!c) return ''; const b = c.tpl ? c.tpl.body && E.CORPS[c.tpl.body] : c.solid && c; if (b) return E.LOOK.BODY.find(([, re]) => re.test(b.name))?.[0] || ''; const g = c.g && GEAR[c.g[0]]; return g && E.LOOK.GEAR[c.kind || c.tpl?.kind]?.[g.name] || ''; },
    C(key) { if (!key) return undefined; const c = E.CORPS[key]; if (c) return c; this.specs ??= {}; if (this.specs[key]) return this.specs[key]; const t = this.s.tpl.find(t => t.k === key); return t && (this.specs[key] = compile(t)); },
    /* まだ保存していない案の仕様（画面の見積もり用） */
    draft(t) { return compile({ k: 'draft', ...t }); },
    bodyOf(key) { return this.C(key)?.chassis || key; },
    /* その部隊で、その装備を持つ兵種。編制で選んだ物は、弓騎兵の弓のように本来と違う兵種も持てる */
    gr(a, k) {
      const g = GEAR[k], c = this.C(a.corps), share = r => r !== 'sie' && ['inf', 'rng'].includes(g.role) && ([1, 2, 4, 5, 6].includes(g.slot) || E.SIDE[k]); // 兜・鎧・弾・短剣などは、兵種をまたいで使える
      if (c) return c.role === g.role || c.g?.includes(k) || share(c.role) ? c.role : g.role;
      if (a.u[g.role] > 0) return g.role; const l = E.ROLES.filter(r => a.u[r] > 0); return l.length === 1 && share(l[0]) && !E.slotError(this.ctx(undefined, Math.max(0, this.unitEra(a, l[0])), l[0]), g.slot || 7, k) ? l[0] : g.role;
    },
    tpls(i, all) { return this.s.tpl.filter(t => t.own === i && !t.old && (all || !t.hide)); },
    tpl(key) { return this.s.tpl.find(t => t.k === key); },
    newest(key) { const t = this.tpl(key); return t && this.s.tpl.find(x => x.fam === t.fam && !x.old) || t; },

    // ---- 作れるかどうか -----------------------------------------------
    trainOpen(i, tr) { return tr < 2 || !!this.s.nat[i].sd[T.ELITE]; },
    bodies(i, kind) { const n = this.s.nat[i]; return Object.values(E.CORPS).filter(c => c.solid && c.kind === kind && this.corpsOpen(i, c.key) && (!c.civ || this.s.mapk === 'earth' && c.civ === n.name)); },
    kindOpen(i, kind) { return kind === 'foot' || (kind === 'horse' && this.gen(i, 'cav') >= 0) || this.bodies(i, kind).length > 0; },
    /* その枠にその装備を選べない理由。選べるなら null */
    partError(t, slot, k) {
      if (!k || k === '-') return slot || t.body || k !== '-' && k !== null && k !== undefined ? null : '武器を選んでください'; const g = GEAR[k]; if (!g || g.slot !== slot && !(slot === 7 && E.SIDE[k])) return '装備を選び直してください';
      if (slot) return E.slotError(this.ctxOf(t), slot, k); if (t.body) { const b = E.CORPS[t.body]; return this.fits(b.key, b.era, b.role, k) ? null : 'この兵では扱えません'; }
      if (t.kind === 'horse') return g.name === '戦車砲' || !(g.cat === 'horse' || g.cat === 'bow' && !['投石紐', '長弓'].includes(g.name) || ['初期型弩', '弩'].includes(g.name) || THROW.test(g.name) || ['カービン銃', '4:拳銃', '拳銃'].includes(g.name)) ? '馬上では扱えません' : null;
      return ['pole', 'blade', 'axe', 'bow', 'cross', 'rifle'].includes(g.cat) && k !== 'gun' ? null : '徒歩の兵の武器ではありません';
    },
    /* 編制の案が持てる枠 */
    ctxOf(t) { const w = GEAR[t.g[0]]; if (t.body) { const b = E.CORPS[t.body]; return this.ctx(b.key, b.era, b.role, w); } return { kind: t.kind === 'horse' ? 'horse' : 'foot', arm: E.armOf(w) || 'melee' }; },
    slotsFor(t) { return E.slotsFor(this.ctxOf(t)); },
    tplError(i, t) {
      if (!T.KIND[t.kind] || !T.TRAIN[t.tr] || !Array.isArray(t.g) || t.g.length !== 3 && t.g.length !== E.SLOTS.length) return '編制を確認してください'; if (t.g.length === 3) t = { ...t, g: E.fitG(t.g) }; if (!this.trainOpen(i, t.tr)) return `精鋭には「${N[T.ELITE].name}」の研究が必要です`;
      if (t.body) { const b = E.CORPS[t.body], n = this.s.nat[i]; if (!b || b.kind !== t.kind) return '編制を確認してください'; if (b.civ && (this.s.mapk !== 'earth' || b.civ !== n.name)) return b.civ + '固有です'; if (!this.corpsOpen(i, b.key)) return `「${N[b.node].name}」の研究が必要です`; }
      else { if (!['foot', 'horse'].includes(t.kind)) return `${T.KIND[t.kind].body}を選んでください`; if (t.kind === 'horse' && this.gen(i, 'cav') < 0) return `「${N.cav11.name}」の研究が必要です`; }
      for (let s = 0; s < E.SLOTS.length; s++) { const k = t.g[s], e = this.partError(t, s, k); if (e) return e; if (GEAR[k] && !this.gearOpen(i, k)) return `${GEAR[k].name}には「${N[GEAR[k].node].name}」の研究が必要です`; } if (t.name && bad(t.name)) return '名前は記号を避けて12文字までです'; return null;
    },
    same(a, b) { a = this.pack(a); b = this.pack(b); return a.kind === b.kind && (a.body || '') === (b.body || '') && a.tr === b.tr && a.g.every((k, s) => (k || '') === (b.g[s] || '')); },
    pack(t) { return { kind: t.kind, body: t.body || '', tr: t.tr, g: E.fitG(t.g) }; },
    /* 編制を保存する。from を渡すと、その編制の新しい版になる。返り値は { err } か { k } */
    saveTpl(i, t, from) {
      const err = this.tplError(i, t); if (err) return { err }; const old = from && this.newest(from), name = (t.name || '').trim(); if (old && old.own !== i) return { err: '自国の編制を選んでください' };
      if (old && this.same(old, t)) { old.name = name; if (this.specs) delete this.specs[old.k]; return { k: old.k }; } if (!old && this.tpls(i).length >= T.MAX) return { err: `編制は${T.MAX}個までです。使わない物を消してください` };
      const id = this.s.id++, n = { k: 't' + id, own: i, fam: old ? old.fam : id, v: old ? old.v + 1 : 1, ...this.pack(t), name }; if (old) { old.old = 1; delete old.roll; } this.s.tpl.push(n); return { k: n.k };
    },
    /* 同じ中身の編制があればそれを、なければ作って返す */
    ensureTpl(i, t) { const x = this.tpls(i, true).find(x => this.same(x, t)); if (x) { delete x.hide; return x.k; } return this.saveTpl(i, t).k; },
    dropTpl(i, key) { const t = this.tpl(key); if (!t || t.own !== i || t.old) return '編制を選んでください'; t.hide = 1; delete t.roll; this.tidyTpl(); return null; },
    usedTpl() { const u = new Set(); for (const a of this.s.arm) { if (a.corps) u.add(a.corps); if (a.ref) u.add(a.ref.k); } for (const g of this.s.reg) for (const k of g.rq) u.add(k); return u; },
    tidyTpl() { const u = this.usedTpl(), fam = new Set(this.s.tpl.filter(t => u.has(t.k)).map(t => t.fam)); this.s.tpl = this.s.tpl.filter(t => u.has(t.k) || (t.old || t.hide || t.own !== this.s.me ? !t.old && fam.has(t.fam) : true)); },
    /* その編制の部隊。old を付けると旧版だけ */
    unitsOf(i, key, old) { const t = this.newest(key), f = new Set(this.s.tpl.filter(x => x.fam === t.fam && (!old || x.old)).map(x => x.k)); return this.s.arm.filter(a => a.own === i && f.has(a.corps)); },

    // ---- おすすめと更新 -----------------------------------------------
    bestPart(i, t, slot, ok) { let b = null, v = -1; for (const k in GEAR) { const g = GEAR[k]; if (g.slot !== slot && !(slot === 7 && E.SIDE[k] && k !== t.g[0]) || !ok(g, k) || !this.gearOpen(i, k) || this.partError(t, slot, k)) continue; const q = quality(k); if (q > v) { v = q; b = k; } } return b; },
    /* 時代に合うおすすめの編制 [{ tag, t }] */
    reco(i) {
      const n = this.s.nat[i], o = [], era = this.gen(i, 'inf'), put = (tag, t) => { if (t && !this.tplError(i, t) && !o.some(x => this.same(x.t, t))) o.push({ tag, t }); };
      const make = (tag, kind, tr, fams) => { const t = { kind, tr: this.trainOpen(i, tr) ? tr : 1, g: E.fitG([null]) }, w = this.bestPart(i, t, 0, g => fams.includes(family(g))); if (w) { t.g[0] = w; put(tag, t); } };
      for (const c of Object.values(E.CORPS)) if (c.civ && c.era >= n.era - 1) put('文明固有', { kind: c.kind, body: c.key, tr: 1, g: E.fitG([null]) });
      const armed = this.bestPart(i, { kind: 'foot', tr: 1, g: E.fitG([null]) }, 0, g => g.cat === 'rifle' && g.era >= 3), main = armed ? ['rifle'] : ['pole'];
      make(armed ? '主力の銃兵' : '主力。騎兵に強い', 'foot', 1, main); if (era < 3) { make('歩兵を切り崩す', 'foot', 1, ['axe', 'blade']); make('遠くから撃つ', 'foot', 1, ['bow']); if (!o.some(x => GEAR[x.t.g[0]]?.cat === 'bow')) make('遠くから投げる', 'foot', 1, ['sling']); }
      make(era > 3 ? '機関銃で面を抑える' : '訓練が短い射手', 'foot', 1, ['cross']); make('精鋭の切り札', 'foot', 2, armed ? ['rifle'] : ['blade', 'axe']); make('安くて早い民兵', 'foot', 0, main); if (era < 2) make('投げてから戦う', 'foot', 1, ['throw']);
      make('突撃の騎兵', 'horse', 1, ['horse']); if (n.era < 4) { make('馬上から撃つ', 'horse', 1, era >= 3 ? ['carbine'] : ['bow']); } make('戦車を止める', 'foot', 1, ['anti']); make('狙って撃つ', 'foot', 2, ['sniper']);
      const worth = c => this.corpsWorth(i, c), pick = (tag, kind, q, ok = () => true) => { const l = this.bodies(i, kind).filter(c => !c.civ && ok(c)), top = Math.max(-1, ...l.map(c => c.era)); for (const c of l.filter(c => c.era === top).sort((a, b) => worth(b) - worth(a)).slice(0, q)) put(tag, { kind, body: c.key, tr: 1, g: E.fitG([null]) }); };
      pick('車両', 'car', 2, c => c.era === n.era); pick('砦と隊列を崩す', 'gun', 2); pick('象', 'horse', 1, c => c.era >= n.era - 1); pick('傷を手当てする', 'aid', 1, c => c.type === 'medic'); pick('砦を削る', 'aid', 1, c => c.type === 'engineer'); pick('味方を励ます', 'aid', 1, c => c.type === 'morale'); return o;
    },
    /* もっと新しい装備に替えた案。なければ null */
    better(i, key) {
      const t = this.newest(key); if (!t) return null; let u = this.pack(t);
      if (t.body) { const b = E.CORPS[t.body]; if (b.solid) return null; u = { kind: b.kind, body: '', tr: t.tr, g: E.fitG([null]) }; const f = b.kind === 'horse' ? (b.type === 'mounted' ? ['bow'] : ['horse']) : { spear: ['pole'], shield: ['blade', 'axe'], shock: ['axe', 'blade'], elite: ['blade', 'axe'], bow: ['bow'], long: ['bow'], skirmish: ['throw', 'sling'], cross: ['cross'], rapid: ['cross'], sniper: ['sniper'] }[b.type] || ['rifle']; const w = this.bestPart(i, u, 0, g => f.includes(family(g)) && g.era > b.era); if (!w) return null; u.g[0] = w; return u; }
      let hit = false; t.g.forEach((k, s) => { const g = GEAR[k]; if (!g) return; const x = this.bestPart(i, u, s, h => family(h) === family(g) && h.era >= g.era); if (x && quality(x) > quality(k) + .3) { u.g[s] = x; hit = true; } }); return hit && !this.tplError(i, u) ? u : null;
    },
    /* 新しい装備の版を作り、旧版の部隊を順に更新する */
    upgradeTpl(i, key) { const t = this.newest(key); if (!t || t.own !== i) return '編制を選んでください'; const u = this.better(i, key); if (u) { const r = this.saveTpl(i, { ...u, name: t.name }, key); if (r.err) return r.err; } return this.rollTpl(i, key); },
    rollTpl(i, key) { const t = this.newest(key); if (!t || t.own !== i) return '編制を選んでください'; if (!this.unitsOf(i, key, true).length) return null; t.roll = 1; return null; },
    tellTpl(i) { for (const t of this.tpls(i)) { const u = this.better(i, t.k); if (!u) continue; const w = u.g.filter((k, s) => k && k !== t.g[s]).map(k => GEAR[k].name).join('・'); if (t.told === w) continue; t.told = w; this.note(`編制「${this.C(t.k).name}」を、${w}に更新できます（軍事の「編制と徴兵」）`, { good: 1 }); } },

    // ---- 部隊の編制を変える -------------------------------------------
    refitCost(i, a, key) { const men = sum(a.u), c = this.specialistCost(i, key), role = E.ROLES.reduce((p, q) => a.u[p] >= a.u[q] ? p : q), o = a.corps ? this.specialistCost(i, a.corps) : this.gen(i, role) >= 0 ? this.unitCost(i, role) : {}, r = {}; for (const k in c) { const v = Math.ceil(Math.max(c[k] * T.REFIT[0], c[k] - (o[k] || 0) * T.REFIT[1]) * men); if (v > 0) r[k] = v; } return r; },
    refitTime(a, key) { const c = this.C(key), o = this.C(a.corps); return Math.ceil(this.trainTime(a.own, key) * (o && o.type === c.type ? T.REFIT[3] : T.REFIT[2])); },
    refitError(i, id, key) { const a = this.arm(id), t = this.tpl(key), e = this.readyError(i, a); if (e) return e; if (a.ref) return '編制を変える訓練の途中です'; if (!t || t.own !== i || t.old) return '編制を選んでください'; if (a.corps === key) return 'すでにこの編制です'; const c = this.refitCost(i, a, key); return this.has(i, c) ? null : this.lack(i, c); },
    refit2(i, id, key) { const e = this.refitError(i, id, key); if (e) return e; const a = this.arm(id), c = this.refitCost(i, a, key), n = this.refitTime(a, key); this.pay(i, c, 'refit'); a.ref = { k: key, left: n, tot: n, c }; return null; },
    cancelRefit(i, id) { const a = this.arm(id); if (!a?.ref || a.own !== i) return '編制を変える訓練はしていません'; this.give(i, a.ref.c); this.booking(i, a.ref.c, 1, 'refit'); delete a.ref; return null; },
    tickRefit(a) {
      if (this.readyError(a.own, a) || --a.ref.left > 0) return; const key = a.ref.k, c = this.C(key), men = Math.round(sum(a.u) * 10) / 10, was = this.shape(a, E.ROLES.reduce((p, q) => a.u[p] >= a.u[q] ? p : q)); const full = Math.max(men, E.ROLES.reduce((v, k) => v + (a.pk?.[k] || 0), 0)); delete a.ref; if (!c) return;
      this.returnKit(a); delete a.std; for (const k of E.ROLES) { a.u[k] = k === c.role ? men : 0; a.pk ??= {}; a.pk[k] = k === c.role ? full : 0; } a.corps = key; const now = c.g ? G.Battle.shapeOf(c.chassis, c.role, c.era, GEAR[c.g[0]] ? c.g[0] : undefined) : ''; if (E.SKILL[now] && E.SKILL[now].train > 1 && now !== was) a.green = this.s.e + Math.ceil(this.trainTime(a.own, key)); else delete a.green;
      if (a.own === this.s.me) this.note(`${this.squadName(a)}が「${c.name}」に変わりました`, { good: 1, r: a.r });
    },
    /* その部隊が今使っている飛び道具の形 */
    shape(a, role) { let g; for (const x in a.kit || {}) if (this.gr(a, x) === role && !this.sl(a, x) && a.kit[x] >= a.u[role] * .5) g = x; return G.Battle.shapeOf(this.bodyOf(a.corps), role, Math.max(0, this.unitEra(a, role)), g); },
    /* 飛び道具の腕前に使う熟練度。持ち替えた直後は、いちばん低い扱い */
    aimXp(a) { return a.green > this.s.e ? 0 : a.xp || 0; },
    startXp(key) { return T.TRAIN[this.C(key)?.tr ?? 1].xp; },
    tickTpl(i) {
      const n = this.s.nat[i], s = this.s, me = i === s.me; for (const a of s.arm) if (a.own === i && a.ref) this.tickRefit(a); if ((s.e + i) % 4 === 0) { const floor = 60 + 60 * n.era; for (const t of s.tpl) { if (t.own !== i || !t.roll) continue; const l = this.unitsOf(i, t.k, true); if (!l.length) { delete t.roll; if (me) this.note(`「${this.C(t.k).name}」への更新がすべて終わりました`, { good: 1 }); continue; } if (l.some(a => a.ref)) continue; const a = l.find(a => !this.readyError(i, a)); if (!a) continue; const c = this.refitCost(i, a, t.k); if (n.stock.gold - (c.gold || 0) >= floor && this.has(i, c)) this.refit2(i, a.id, t.k); } }
      if ((s.e + i) % 200 === 0 && i === 0) this.tidyTpl();
    },

    // ---- 昔の兵科からの引き継ぎ ---------------------------------------
    /* 版 14 までの3枠の指定を、今の枠に移す */
    adoptSlots() { for (const t of this.s.tpl) t.g = E.fitG(t.g); for (const a of this.s.arm) if (a.std) { const o = {}; for (const x in a.std) { const role = x.slice(0, 3), s = +x.slice(3), k = a.std[x]; if (k === '-') { for (const q of s === 1 ? [1, 3] : s === 2 ? [2, 4, 5, 6] : [s]) o[role + q] = '-'; } else if (GEAR[k]) o[role + GEAR[k].slot] = k; } a.std = o; } this.specs = {}; this.kits = {}; },
    adopt() {
      const map = {}, conv = (i, k) => map[i + k] ??= (c => { const t = { kind: c.kind, body: k, tr: 1, g: E.fitG([null]) }, id = this.s.id++; this.s.tpl.push({ k: 't' + id, own: i, fam: id, v: 1, ...this.pack(t), name: c.name }); return 't' + id; })(E.CORPS[k]);
      for (const a of this.s.arm) if (a.own >= 0 && E.CORPS[a.corps]) a.corps = conv(a.own, a.corps); this.s.reg.forEach(g => { if (g.own >= 0) g.rq = g.rq.map(k => E.CORPS[k] ? conv(g.own, k) : k); });
    },
  });
  G.musterFamily = family;
})(globalThis.MS);
