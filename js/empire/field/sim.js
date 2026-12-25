/* 戦闘シミュレーション。描画に依存しないので Node でもそのまま動く。
   殺傷力は運動エネルギー(J)と防具の必要エネルギー(J)、装甲は貫通力(mm)と厚さ(mm)で決まる。 */
(function (root) {
  'use strict';
  const D = root.DATA;
  /* 騎兵を受け止める歩兵。pole=長柄の兵、foot=陣を組んだ歩兵隊。
     hit: 騎乗の相手へ与える被害の倍率、take: 正面の騎兵から受ける被害の倍率、reach: 騎乗の相手に届く距離、
     lance: 受け止められた騎兵槍の威力（乱戦では取り回せない）。値は tools/calibrate-field.js role で調整 */
  const BRACE = { pole: { hit: 3, take: 0.35, reach: 4.6 }, foot: { hit: 2.4, take: 0.5, reach: 4.6 }, lance: 0.25, square: 1.15 };
  const C = { ST: 100, DT: 1 / 60, TURN: 7, X: 300, Z: 200, DODGE: { dur: 0.42, inv: 0.28, speed: 7.5, cost: 22 } };
  /* 熟練度(rank 0〜6)が1上がるごとの上乗せ。練習は全員 rank 0 */
  const BONUS = { power: 0.075, armor: -0.0625, speed: 0.024, regen: 0.075, acc: 0.08, reload: -0.05 };
  const body = (f, k) => 1 + BONUS[k] * f.rank;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  /* 名前だけの服装（装備一覧にないもの） */
  const LOOKS = { hair: 0, hood: 5, feather: 8, crest: 120, kabuto: 140, robe: 20, yoroi: 110 };
  const VEH = { // hp, 速さ, 半径, 分類
    chariot: [260, 7, 1.5, 'vehicle'], moto: [130, 12, 0.9, 'vehicle'], car: [180, 11, 1.7, 'vehicle'], truck: [260, 8, 2.2, 'vehicle'],
    armcar: [220, 9, 2.2, 'vehicle'], apc: [240, 7.5, 2.3, 'vehicle'], tankette: [170, 6, 1.7, 'vehicle'], ltank: [220, 7, 2.2, 'vehicle'],
    mtank: [300, 6, 2.7, 'vehicle'], htank: [380, 4, 3.1, 'vehicle'], shtank: [460, 2.5, 3.8, 'vehicle'], td: [300, 5.5, 2.7, 'vehicle'],
    assault: [300, 5, 2.6, 'vehicle'], spg: [240, 5, 2.7, 'vehicle'], spaa: [220, 6, 2.4, 'vehicle'], train: [600, 5, 5, 'vehicle'],
    ram: [320, 1.8, 1.8, 'siege'], tower: [450, 1.3, 2.2, 'siege'], wagon: [220, 2.8, 1.6, 'siege'], hospital: [260, 1.2, 2.6, 'siege'],
    ballista: [150, 1.2, 1.4, 'gun'], catapult: [190, 1, 1.8, 'gun'], trebuchet: [260, 0.6, 2.8, 'gun'], cannon: [170, 1.2, 1.5, 'gun'],
    howitzer: [190, 1.2, 1.8, 'gun'], mortar: [110, 2, 0.9, 'gun'], atgun: [160, 1.2, 1.5, 'gun'], aagun: [180, 1, 1.8, 'gun'],
    rocket: [170, 1.6, 1.8, 'gun'], multigun: [150, 1.4, 1.3, 'gun'], fort: [500, 0, 2.8, 'gun'], railgun: [700, 1.5, 5, 'gun'],
  };
  const lookup = (map, u, v) => (typeof v === 'string' ? D.find(map, u.era, v) : v || null);

  /* ユニット定義と装備の指定から、戦闘に使う値を作る */
  function resolve(spec) {
    const u = D.units[spec.key];
    if (!u) throw new Error('unknown unit ' + spec.key);
    const pick = (k) => (spec[k] !== undefined && spec[k] !== '' ? (spec[k] === '-' ? null : spec[k]) : u[k]);
    const arm = (k) => { const v = pick(k); if (!v) return null; return lookup(D.armors, u, v) || { name: v, J: LOOKS[v] || 0, weight: 0, look: v }; };
    const gear = lookup(D.gear, u, pick('gear')) || {};
    const weapon = lookup(D.weapons, u, pick('w'));
    const veh = u.veh ? VEH[u.veh] : null;
    const bodyA = arm('body'), head = arm('head'), limb = arm('limb'), shield = arm('sh'), barding = arm('barding');
    const hull = u.veh ? lookup(D.armors, u, pick('hull')) : null, plate = spec.plate ? D.find(D.armors, 5, spec.plate) : null;
    const cls = veh ? veh[3] : u.mount || 'foot';
    const weight = [bodyA, head, limb, shield].reduce((s, a) => s + (a ? a.weight : 0), 0);
    let hp = 100, speed = 3.2 * (1 - Math.min(0.3, weight * 0.006)) + (limb && limb.speed ? 0.13 : 0), radius = 0.45;
    if (u.mount === 'horse') { hp = 200; speed = 8 * (1 - Math.min(0.25, weight * 0.004)); radius = 0.85; }
    if (u.mount === 'elephant') { hp = 700; speed = 4.5; radius = 1.8; }
    if (veh) { hp = veh[0]; speed = veh[1]; radius = veh[2]; }
    const mod = spec.mod || {};
    hp = Math.round(hp * (u.hp || 1) * (1 + (gear.hp || 0)) * (1 + (mod.hp || 0)));
    speed *= (u.speed || 1) * (1 + (gear.speed || 0)) * (1 + (mod.speed || 0));
    let mm = u.mm || 0;
    if (hull) mm = hull.mm + (u.plus || 0);
    if (plate && mm) mm += plate.add;
    /* 主武器と予備の近接武器 */
    let shot = weapon && weapon.kind === 'ranged' ? weapon : null;
    let melee = weapon && weapon.kind === 'melee' ? weapon : null;
    const side = spec.side || u.side; // spec.side: 支給品を主武器にした兵が、予備として持つ近接武器
    if (!melee && side) melee = D.find(D.weapons, u.era, side);
    if (!melee && !veh) melee = shot && shot.shape === 'longgun' ? { J: 90, reach: 2.0, mass: 4, type: 'blunt' } : { J: 40, reach: 1.5, mass: 0.6, type: 'thrust' };
    if (u.veh === 'ram') melee = { J: 4000, reach: 3, mass: 12, type: 'blunt' };
    if (u.veh === 'chariot') melee = melee || { J: 80, reach: 2.4, mass: 1.5, type: 'thrust' };
    if (melee && (u.mount || u.veh === 'chariot')) melee = Object.assign({}, melee, { reach: melee.reach + (u.mount === 'elephant' ? 1.6 : 0.7) });
    const coax = u.coax ? D.find(D.weapons, 5, '軽機関銃') : null;
    const ammo = gear.ammo || 1;
    if (shot && mod.range) shot = Object.assign({}, shot, { range: shot.range + mod.range });
    const aura = Object.assign({}, gear.aura, u.aura);
    const support = Object.keys(aura).length > 0 && (!u.group || u.group === '特殊兵');
    return {
      def: u, cls, veh: u.veh || null, mount: u.mount || null, hpMax: hp, speed, radius, mm, shot, melee, coax, aura, support,
      ammo, penMult: gear.pen || 1, accMult: 1 + (gear.acc || 0), reloadMult: (1 - (gear.reload || 0)) * (1 + (mod.reload || 0)), regenMult: 1 + (gear.regen || 0), powerMult: (1 + (gear.power || 0)) * (1 + (mod.power || 0)), guardMult: 1 / (1 + (mod.guard || 0)),
      body: bodyA, head, limb, shield, barding, gear: gear.name ? gear : null, hide: bodyA && bodyA.hide || 0,
      fights: !!(shot || (melee && (!veh || u.veh === 'ram' || u.veh === 'chariot'))),
      pen: Math.max(shot ? (shot.pen || Math.min(12, shot.J / 450)) * (gear.pen || 1) : 0, u.veh === 'ram' ? 0 : 0),
    };
  }

  function attack(w, kind) {
    const k = kind === 'heavy' ? 2 : 1, wind = (0.16 + Math.min(w.mass, 8) * 0.04) * k;
    return { wind, act: 0.14, rec: wind * 0.9 + 0.12, reach: w.reach + (k - 1) * 0.3, arc: k > 1 ? 0.8 : 1.0, J: w.J * (k > 1 ? 1.35 : 0.75), cost: (9 + Math.min(w.mass, 8) * 2) * k };
  }

  /* list: [{key, team, rank, x, z, yaw, squad, player, w, body, head, limb, sh, gear, plate}]
     squads: [{team, order: 'advance'|'hold'|'free'}] */
  function create(list, opts) {
    const o = opts || {};
    const cache = new Map();
    const units = list.map((u, i) => {
      const sig = JSON.stringify([u.key, u.w, u.body, u.head, u.limb, u.sh, u.gear, u.plate, u.mod, u.side]);
      if (!cache.has(sig)) cache.set(sig, resolve(u));
      const k = Object.assign({}, cache.get(sig));
      if (u.structure) Object.assign(k, { structure: true, hq: !!u.hq, speed: 0, radius: u.radius || k.radius, hpMax: u.hp, fights: false, melee: null, support: false, aura: {} }, { mm: 0 }, u.hq ? { shot: null } : {});
      return Object.assign(k, {
        i, key: u.key, team: u.team, rank: u.rank || 0, aimRank: u.aim ?? (u.rank || 0), player: !!u.player, squad: u.squad === undefined ? -1 : u.squad,
        x: u.x, z: u.z, yaw: u.yaw || 0, hp: k.hpMax, st: C.ST, cd: k.shot ? Math.min(k.shot.reload, 1 + (i % 5) * 0.2) : 0, state: 'free', prev: 'free', t: 0,
        skirmish: !!(o.squads && o.squads[u.squad] && o.squads[u.squad].form === 'skirmish') && !k.veh,
        hit: false, evaded: false, dx: 0, dz: 0, moving: 0, target: -1, retarget: 0, dealt: 0, taken: 0, heavyDealt: 0, blocks: 0, evades: 0, breaks: 0, kills: 0,
        atk: k.melee ? { light: attack(k.melee, 'light'), heavy: attack(k.melee, 'heavy') } : null, buff: {}, trample: 0, coaxCd: 0, aim: u.yaw || 0,
        morale: u.morale === undefined ? 100 : u.morale, broken: false, hurtAt: -99, safeAt: 0, ox: 0, oz: 0, weight: u.weight || 1,
      });
    });
    const s = {
      f: units, X: o.X || C.X, Z: o.Z || C.Z, limit: o.limit || (units.length > 2 ? 600 : 60), time: 0, over: false, winner: -1, events: [], shots: [],
      squads: (o.squads || []).map((q) => Object.assign({ engaged: false, speed: Infinity, chargeT: 0, volleyT: 0, focus: -1 }, q)), rand: o.rand || Math.random, skill: o.skill || null, zones: o.zones || [], attacker: o.attacker === undefined ? -1 : o.attacker, lastHurt: 0, auraAt: 0, lastAct: 0, gap: Infinity, gapAt: 0,
    };
    for (const f of units) if (s.squads[f.squad]) s.squads[f.squad].speed = Math.min(s.squads[f.squad].speed, f.speed);
    index(s);
    for (const f of units) pickTarget(s, f);
    s.start = [0, 1].map((t) => units.filter((f) => f.team === t && f.fights).length);
    return s;
  }


  /* 近くの兵だけを調べるための格子。人数が増えても計算が急に重くならないようにする */
  const CELL = 8;
  const cellKey = (x, z) => (Math.floor(x / CELL) + 512) * 4096 + Math.floor(z / CELL) + 512;
  function index(s) {
    const g = s.grid || (s.grid = new Map());
    for (const a of g.values()) a.length = 0;
    for (const f of s.f) {
      if (f.hp <= 0) continue;
      const k = cellKey(f.x, f.z);
      let a = g.get(k);
      if (!a) g.set(k, (a = []));
      a.push(f);
    }
  }
  function near(s, x, z, r, fn) {
    const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL), z0 = Math.floor((z - r) / CELL), z1 = Math.floor((z + r) / CELL);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const a = s.grid.get((i + 512) * 4096 + j + 512);
      if (a) for (let n = 0; n < a.length; n++) fn(a[n]);
    }
  }
  /* 地形: 森は撃たれにくく少し遅い、丘は上から有利、泥は遅く突撃できない */
  function ground(s, f) {
    for (const z of s.zones) if (z.w ? Math.abs(f.x - z.x) < z.d / 2 && Math.abs(f.z - z.z) < z.w / 2 : (f.x - z.x) ** 2 + (f.z - z.z) ** 2 < z.r * z.r) return z.type;
    return '';
  }
  /* 地形ごとの足の速さ [徒歩, 馬や象, 車両]。森・泥・塹壕・鉄条網は、馬と車両をとくに止める */
  const SLOW = { forest: [0.85, 0.6, 0.45], hill: [0.92, 0.85, 0.75], mud: [0.6, 0.5, 0.3], trench: [0.7, 0.4, 0.55], wire: [0.3, 0.12, 0.8], ditch: [0.6, 0.3, 0.2] };
  const slow = (s, f) => { const g = SLOW[ground(s, f)]; return g ? g[f.veh ? 2 : f.mount ? 1 : 0] : 1; };
  /* 塹壕の中の徒歩の兵は、銃弾にも砲弾の破片にも当たりにくい */
  const dugIn = (s, o) => !o.mount && !o.veh && !o.structure && ground(s, o) === 'trench';
  const harmPen = (f) => (f.shot ? (f.shot.pen || Math.min(12, f.shot.J / 450)) * f.penMult : 0);
  const canHarm = (f, e) => !e.mm || harmPen(f) >= e.mm * 0.85;

  /* 傷つけられる敵のうち近いものを狙う。味方が多く狙っている敵は後回し */
  function pickTarget(s, f, c) {
    const crowd = s.crowd || (s.crowd = {});
    const want = c && (c.mx || c.mz) ? Math.atan2(c.mx, c.mz) : null;
    let best = -1, score = Infinity;
    const q = s.squads[f.squad], focus = q ? q.focus : -1;
    const look = (e) => {
      if (e.team === f.team || e.hp <= 0 || !canHarm(f, e)) return;
      let v = Math.hypot(e.x - f.x, e.z - f.z);
      if (f.player) { if (want !== null) v += Math.abs(wrap(Math.atan2(e.x - f.x, e.z - f.z) - want)) * 3; }
      else v += (crowd[f.team + ':' + e.i] || 0) * (f.shot ? 2.5 : 1.1);
      if (!e.fights) v += 25;
      if (e.broken) v += 30;
      if (focus >= 0 && e.squad === focus) v -= 1000;
      if (f.shot && f.shot.min && v < f.shot.min) v += 500; // 近すぎて撃てない相手は後回し
      if (e.i === f.target) v -= 1.5;
      if (v < score) { score = v; best = e.i; }
    };
    if (focus < 0) for (const r of [12, 40]) { near(s, f.x, f.z, r, look); if (score < r - 6) break; best = -1; score = Infinity; }
    if (best < 0) for (const e of s.f) look(e);
    if (f.target >= 0) crowd[f.team + ':' + f.target] = Math.max(0, (crowd[f.team + ':' + f.target] || 0) - 1);
    if (best >= 0) crowd[f.team + ':' + best] = (crowd[f.team + ':' + best] || 0) + 1;
    f.target = best;
  }

  const set = (f, st) => { f.prev = f.state; f.state = st; f.t = 0; f.hit = false; f.evaded = false; };
  const isAttack = (st) => st === 'light' || st === 'heavy';
  function phase(f, st, t) {
    st = st || f.state; t = t === undefined ? f.t : t;
    if (!isAttack(st) || !f.atk) return st;
    const a = f.atk[st];
    return t < a.wind ? 'wind' : t < a.wind + a.act ? 'act' : 'rec';
  }

  /* ---------- 被害の計算 ---------- */
  function harm(s, by, o, dmg, type) {
    dmg = Math.min(o.hp, Math.max(0, dmg * body(o, 'armor') * o.guardMult * (s.scale || 1)));
    if (dmg <= 0) return 0;
    o.hp -= dmg; o.taken += dmg; if (by) by.dealt += dmg; s.lastHurt = s.lastAct = s.time;
    if (!o.structure && !o.veh) {
      const behind = by && Math.abs(wrap(Math.atan2(by.x - o.x, by.z - o.z) - o.yaw)) > 1.9;
      o.morale = Math.max(0, o.morale - (dmg / o.hpMax) * (behind ? 75 : 40)); o.hurtAt = s.time;
    }
    if (s.squads[o.squad]) s.squads[o.squad].engaged = s.squads[o.squad].hurt = true;
    if (o.hp <= 0.5) {
      o.hp = 0; if (by) by.kills++; set(o, 'dead');
      near(s, o.x, o.z, 8, (m) => { if (m.team === o.team && m !== o && m.hp > 0 && !m.veh && !m.structure) m.morale = Math.max(0, m.morale - 2.5); });
    }
    else if (!o.veh && o.mount !== 'elephant' && dmg > 8 && o.state !== 'dodge' && type !== 'blast') set(o, 'hit');
    return dmg;
  }
  /* J: エネルギー, type: cut/thrust/blunt/bullet/fire, pen: 貫通mm */
  function impact(s, by, o, J, type, pen) {
    if (o.mm) { // 装甲
      if (pen < o.mm * (0.85 + s.rand() * 0.3)) return 0;
      return harm(s, by, o, 70 * Math.min(2.5, pen / o.mm), type);
    }
    if (o.veh) return harm(s, by, o, Math.min(100, 100 * (1 - Math.exp(-J / 8000)) + J * 0.015), type); // 非装甲の車両・兵器
    if (type === 'fire') return harm(s, by, o, 22 + s.rand() * 10, type);
    const zone = s.rand();
    let a, mult = 1;
    if (o.mount && zone > 0.65) a = o.barding;
    else if (zone < 0.12) { a = o.head; mult = 1.5; }
    else if (zone < 0.45) { a = o.limb || (o.body && o.body.full ? o.body : null); mult = 0.65; }
    else a = o.body;
    let need = a ? a.J : 0;
    if (a && a.thrust && type === 'thrust') need *= a.thrust;
    if (a && a.look === 'mail' && type === 'bullet') need *= 0.3;
    let eff = J - need;
    if (type === 'blunt') eff = Math.max(eff, J * 0.25); // 鎧を抜かなくても衝撃は伝わる
    if (eff <= 0) return 0;
    return harm(s, by, o, 100 * (1 - Math.exp(-eff / (150 + 0.35 * eff))) * mult, type);
  }

  /* ---------- 射撃 ---------- */
  const gauss = (r) => (r() + r() + r() - 1.5) * 1.15;
  function fire(s, f, o, w, isCoax) {
    const d = Math.hypot(o.x - f.x, o.z - f.z);
    const art = s.skill && !isCoax && s.skill[w.shape]; // 弓や投石紐は、熟練度で命中が大きく変わる
    const acc = f.accMult * (art ? art.acc[0] + (art.acc[1] - art.acc[0]) * Math.min(1, f.aimRank / 6) : body(f, 'acc')) * (1 + (f.buff.acc || 0));
    const muscle = w.shape === 'bow' || w.shape === 'longbow' || w.shape === 'sling' || w.shape === 'javelin' || w.shape === 'axe';
    const sq = s.squads[f.squad], high = ground(s, f) === 'hill' && ground(s, o) !== 'hill';
    const J = w.J * f.ammo * (muscle ? body(f, 'power') * f.powerMult : 1 + ((f.powerMult - 1) * 0.5)) * (sq && sq.volleyT > s.time ? 1.25 : 1) * (high ? 1.12 : 1);
    const lob = w.name && /石|迫撃|臼|榴弾砲|ロケット|火炎弾/.test(w.name) || w.shape === 'grenade';
    const speed = w.shape === 'javelin' || w.shape === 'axe' || w.shape === 'grenade' ? 25 : w.shape === 'sling' ? 40 : w.shape === 'bow' || w.shape === 'longbow' || w.shape === 'crossbow' ? 60 : lob ? 70 : 320;
    const shot = { by: f.i, to: o.i, w, J, x0: f.x, z0: f.z, t: 0, dur: Math.max(0.06, d / speed), lob, pen: (w.pen || Math.min(12, J / 450)) * f.penMult };
    s.lastAct = s.time;
    if (w.splash) {
      const err = d * (lob ? 0.03 : 0.012) / acc; // 直射砲は弾道が低く、散らばりにくい
      shot.x = o.x + gauss(s.rand) * err; shot.z = o.z + gauss(s.rand) * err;
    } else {
      const size = Math.pow(o.radius / 0.45, 0.8);
      const p = Math.min(0.95, (0.9 * acc * size * (1 - o.hide) * (o.moving > 0.3 ? 0.75 : 1) * (o.skirmish ? 0.65 : 1) * (ground(s, o) === 'forest' ? 0.72 : 1) * (dugIn(s, o) ? 0.3 : 1) * (high ? 1.1 : 1)) / (1 + (d / w.half) ** 2));
      shot.hit = s.rand() < p;
      shot.x = o.x + (shot.hit ? 0 : gauss(s.rand) * 2.5); shot.z = o.z + (shot.hit ? 0 : gauss(s.rand) * 2.5);
    }
    s.shots.push(shot);
    s.events.push({ type: 'fire', by: f.i, x: f.x, z: f.z, big: w.J > 20000, coax: !!isCoax });
  }
  function land(s, p) {
    const by = s.f[p.by], o = s.f[p.to], w = p.w;
    if (w.splash) {
      s.events.push({ type: 'boom', x: p.x, z: p.z, size: w.splash, fire: w.type === 'fire' });
      const tnt = w.tnt || 0, power = tnt ? Math.min(1.6, 0.6 + Math.cbrt(tnt) / 12) : 1;
      const hits = []; near(s, p.x, p.z, w.splash + 6, (e) => hits.push(e));
      for (const e of hits) {
        if (e.team === by.team || e.hp <= 0) continue;
        const r = Math.max(0, Math.hypot(e.x - p.x, e.z - p.z) - e.radius);
        if (r >= w.splash) continue;
        if (r < 0.4 && e.i === p.to) { // 直撃
          impact(s, by, e, p.J, w.type, p.pen);
          if (!tnt) continue;
        }
        if (e.mm > 15) continue; // 装甲車両は直撃で貫通しないと傷つかない
        if (w.type === 'fire') impact(s, by, e, p.J, 'fire', 0);
        else if (tnt) harm(s, by, e, 120 * power * (1 - r / w.splash) ** 1.5 * (e.veh ? 0.5 : 1) * (dugIn(s, e) ? 0.35 : 1), 'blast');
        else impact(s, by, e, p.J * (1 - r / w.splash) * 0.15, 'blunt', p.pen * 0.3);
      }
      return;
    }
    if (!p.hit || o.hp <= 0) return;
    const front = Math.abs(wrap(Math.atan2(p.x0 - o.x, p.z0 - o.z) - o.yaw)) < 1.2;
    let J = p.J;
    if (o.shield && front && s.rand() < (o.state === 'guard' ? 0.8 : 0.3)) {
      J -= o.shield.J;
      if (J <= 0) { o.blocks++; s.events.push({ type: 'block', by: p.by, to: o.i, x: o.x, z: o.z }); return; }
    }
    const got = impact(s, by, o, J, w.type, p.pen);
    s.events.push({ type: got ? 'hit' : 'block', by: p.by, to: o.i, x: o.x, z: o.z });
  }

  function control(s, f, c, dt) {
    f.moving = 0;
    if (f.state === 'dead') return;
    f.retarget -= dt; f.cd = Math.max(0, f.cd - dt / (f.reloadMult * body(f, 'reload') * (1 - (f.buff.reload || 0))));
    const busy = isAttack(f.state);
    if (f.target < 0 || s.f[f.target].hp <= 0 || (!busy && f.retarget <= 0)) {
      pickTarget(s, f, c); f.retarget = f.player ? 0.15 : 0.7 + (f.i % 7) * 0.05;
    }
    const o = s.f[f.target];
    const dist = o ? Math.hypot(o.x - f.x, o.z - f.z) : Infinity;
    if (o) f.aim = Math.atan2(o.x - f.x, o.z - f.z);
    // 車両は走る向きに車体を向け、砲塔だけが敵を向く
    let want = o ? f.aim : null;
    if ((c.mx || c.mz) && (f.veh || f.mount || dist > 12)) want = Math.atan2(c.mx, c.mz);
    if (want !== null && f.state !== 'dodge' && f.state !== 'stun' && phase(f) !== 'act') {
      const k = busy ? 0.45 : f.veh ? (f.radius > 2.5 ? 0.12 : 0.25) : f.mount ? 0.45 : 1, d = wrap(want - f.yaw), m = C.TURN * k * dt;
      f.yaw = wrap(f.yaw + Math.max(-m, Math.min(m, d)));
    }
    if (f.state !== 'free' && f.state !== 'guard' && f.state !== 'shoot') return;
    let mx = c.mx || 0, mz = c.mz || 0;
    const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    const nimble = !f.veh && !f.mount;
    if (c.dodge && nimble && f.st >= C.DODGE.cost) {
      f.st -= C.DODGE.cost;
      if (len < 0.1) { mx = -Math.sin(f.yaw); mz = -Math.cos(f.yaw); }
      const l = Math.hypot(mx, mz) || 1;
      f.dx = mx / l; f.dz = mz / l;
      return set(f, 'dodge');
    }
    const inMelee = o && f.atk && !o.mm && dist < f.atk.heavy.reach + o.radius + 0.3;
    if (c.fire && f.shot && o && f.cd <= 0 && dist <= f.shot.range && dist >= (f.shot.min || 0) && dist > (f.shot.splash > 5 ? f.shot.splash : 0)) {
      f.cd = f.shot.reload; fire(s, f, o, f.shot); set(f, 'shoot');
    } else if (f.atk && (!f.veh || f.veh === 'ram' || f.veh === 'chariot')) {
      for (const k of ['heavy', 'light']) if (c[k] && f.st >= f.atk[k].cost) { f.st -= f.atk[k].cost; return set(f, k); }
    }
    if (c.guard && nimble && f.st > 0 && (inMelee || f.shield)) { if (f.state !== 'guard') set(f, 'guard'); }
    else if (f.state === 'guard') set(f, 'free');
    if (f.state === 'shoot') return;
    const sq = s.squads[f.squad];
    const sp = f.speed * body(f, 'speed') * (1 + (f.buff.speed || 0)) * (f.state === 'guard' ? 0.45 : 1) * slow(s, f) * (sq && sq.chargeT > s.time ? 1.45 : 1) * (f.broken ? 1.15 : 1);
    f.x += mx * sp * dt; f.z += mz * sp * dt;
    f.moving = Math.min(1, len);
  }

  function advance(s, f, dt) {
    f.t += dt;
    if (f.state === 'dead') return;
    const a = isAttack(f.state) ? f.atk[f.state] : null;
    if (a && f.t >= a.wind + a.act + a.rec) set(f, 'free');
    else if (f.state === 'dodge') {
      const k = 1 - f.t / C.DODGE.dur;
      f.x += f.dx * C.DODGE.speed * k * dt; f.z += f.dz * C.DODGE.speed * k * dt;
      if (f.t >= C.DODGE.dur) set(f, 'free');
    } else if ((f.state === 'hit' && f.t >= 0.34) || (f.state === 'stun' && f.t >= 0.9) || (f.state === 'shoot' && f.t >= 0.35)) set(f, 'free');
    const regen = f.state === 'guard' ? 7 : isAttack(f.state) ? 0 : 20;
    f.st = Math.min(C.ST, f.st + regen * body(f, 'regen') * f.regenMult * (1 + (f.buff.regen || 0)) * dt);
    /* 戦車の同軸機銃と、象の踏みつけ */
    f.coaxCd -= dt;
    const o = s.f[f.target];
    if (f.coax && f.coaxCd <= 0) {
      let best = null, bd = f.coax.range * 0.6;
      near(s, f.x, f.z, bd, (e) => { if (e.team !== f.team && e.hp > 0 && !e.mm) { const d = Math.hypot(e.x - f.x, e.z - f.z); if (d < bd) { bd = d; best = e; } } });
      f.coaxCd = best ? 0.45 : 1;
      if (best) fire(s, f, best, f.coax, true);
    }
    if (f.mount === 'elephant' && (f.trample -= dt) <= 0 && o && Math.hypot(o.x - f.x, o.z - f.z) < f.radius + o.radius + 0.8) { f.trample = 1.6; impact(s, f, o, 600, 'blunt', 0); }
  }

  const LONG = { pike: 1, spear: 1, halberd: 1, bayonet: 1 };
  /* 徒歩で白兵武器を持ち、逃げていない兵だけが受け止められる。散兵は構えを作れない */
  function brace(s, f) {
    if (f.mount || f.veh || f.broken || f.skirmish || !f.melee) return null;
    const q = s.squads[f.squad], k = LONG[f.melee.shape] ? BRACE.pole : q && q.line ? BRACE.foot : null;
    if (!k || !q || q.form !== 'square') return k;
    return { hit: k.hit * BRACE.square, take: k.take / BRACE.square, reach: k.reach };
  }

  /* 近接の1振りで当たる敵は1体だけ。味方には当たらない */
  function strikes(s) {
    const found = [];
    for (const f of s.f) {
      if (!isAttack(f.state) || f.hit || phase(f) !== 'act') continue;
      const a = f.atk[f.state];
      let best = null, bd = Infinity;
      const k = brace(s, f); // 騎乗の相手には長柄で突ける
      near(s, f.x, f.z, a.reach + 8, (o) => {
        if (o.team === f.team || o.hp <= 0) return;
        const d = Math.hypot(o.x - f.x, o.z - f.z) - o.radius + 0.45;
        if (d > (k && o.mount ? Math.max(a.reach, k.reach) : a.reach) || d > bd || Math.abs(wrap(Math.atan2(o.x - f.x, o.z - f.z) - f.yaw)) > a.arc) return;
        if (o.state === 'dodge' && o.t < C.DODGE.inv) { if (!f.evaded) { f.evaded = true; o.evades++; } return; }
        best = o; bd = d;
      });
      if (best) found.push([f, best, f.state]);
    }
    // 先に全件を判定してから適用するので、相打ちに順番の有利がない
    for (const [f, o, kind] of found) {
      const a = f.atk[kind];
      f.hit = true;
      if (o.hp <= 0) continue;
      const front = Math.abs(wrap(Math.atan2(f.x - o.x, f.z - o.z) - o.yaw)) < 1.2;
      // 突撃は速さのぶん威力が増す。受け止める構えの歩兵の正面では勢いが使えず、逆に打ち倒される
      const mud = ['mud', 'wire', 'trench', 'ditch'].includes(ground(s, f)), sq = s.squads[f.squad];
      const rush = !mud && sq && sq.chargeT > s.time && !f.mount && !f.veh ? 1.4 : 1;
      const high = ground(s, f) === 'hill' && ground(s, o) !== 'hill' ? 1.12 : 1;
      const wall = f.mount && front ? brace(s, o) : null, spear = o.mount ? brace(s, f) : null;
      const charge = mud ? 1 : f.mount && f.moving > 0.5 ? (wall ? 0.8 : f.melee.shape === 'lance' ? 2.2 : 1.5) : 1;
      let J = a.J * body(f, 'power') * f.powerMult * (1 + (f.buff.power || 0)) * charge * rush * high, type = f.melee.type, ev = 'hit';
      if (o.state === 'guard' && front) {
        o.st -= Math.min(60, 6 + J / 6); o.blocks++; ev = 'block';
        J = J * 0.6 - (o.shield ? o.shield.J : 60);
        if (o.st <= 0) { o.st = 0; set(o, 'stun'); ev = 'break'; f.breaks++; J = a.J * 0.4; }
      }
      s.scale = (wall ? wall.take * (f.melee.shape === 'lance' ? BRACE.lance : 1) : 1) * (spear ? spear.hit : 1);
      const got = J > 0 ? impact(s, f, o, J, type, 0) : 0;
      s.scale = 1;
      if (kind === 'heavy') f.heavyDealt += got;
      s.events.push({ type: got || ev !== 'hit' ? ev : 'block', by: f.i, to: o.i, x: (f.x + o.x) / 2, z: (f.z + o.z) / 2 });
    }
  }

  function constrain(s) {
    for (const a of s.f) {
      if (a.hp <= 0) continue;
      near(s, a.x, a.z, a.radius + (a.radius > 1.4 ? 6 : 2.2), (b) => {
        if (b.hp <= 0 || b.i === a.i || (b.i < a.i && !(a.radius > 1.4 && b.radius <= 1.4))) return;
        const min = a.radius + b.radius;
        let dx = b.x - a.x, dz = b.z - a.z;
        if (Math.abs(dx) >= min || Math.abs(dz) >= min) return;
        let d = Math.hypot(dx, dz);
        if (d >= min) return;
        if (d < 1e-4) { dx = 1; dz = 0; d = 1; }
        const p = min - Math.min(d, min), ma = a.structure ? 1e9 : a.radius * a.radius, mb = b.structure ? 1e9 : b.radius * b.radius; // 大きいものほど押されにくい
        const wa = mb / (ma + mb), wb = 1 - wa;
        a.x -= (dx / d) * p * wa; a.z -= (dz / d) * p * wa; b.x += (dx / d) * p * wb; b.z += (dz / d) * p * wb;
      });
      if (!a.broken) { a.x = Math.max(-s.X, Math.min(s.X, a.x)); a.z = Math.max(-s.Z, Math.min(s.Z, a.z)); }
      else { a.x = Math.max(-s.X - 20, Math.min(s.X + 20, a.x)); a.z = Math.max(-s.Z, Math.min(s.Z, a.z)); }
    }
  }

  /* 旗・衛生・補給などの周囲への効果（同じ種類は重ならない） */
  function auras(s) {
    for (const f of s.f) f.buff = {};
    for (const a of s.f) {
      if (a.hp <= 0 || !Object.keys(a.aura).length) continue;
      near(s, a.x, a.z, 16, (f) => {
        if (f.team !== a.team || f.hp <= 0 || f === a) return;
        for (const k in a.aura) f.buff[k] = Math.max(f.buff[k] || 0, a.aura[k]);
      });
    }
    for (const f of s.f) {
      if (f.hp <= 0) continue;
      const add = f.veh ? f.buff.repair : f.buff.heal;
      if (add) f.hp = Math.min(f.hpMax, f.hp + add * 0.5);
    }
  }

  function teams(s) {
    const t = [{ alive: 0, hp: 0, max: 0, n: 0, fighters: 0 }, { alive: 0, hp: 0, max: 0, n: 0, fighters: 0 }];
    for (const f of s.f) { const k = t[f.team]; k.n++; k.hp += f.hp; k.max += f.hpMax; if (f.hp > 0) { k.alive++; if (f.fights && !f.broken) k.fighters++; } }
    return t;
  }

  function step(s, controls, dt) {
    dt = dt || C.DT;
    s.events.length = 0;
    if (s.over) { for (const f of s.f) f.t += dt; return; }
    s.time += dt;
    index(s);
    if (s.time >= s.auraAt) { s.auraAt = s.time + 0.5; auras(s); s.crowd = {}; for (const f of s.f) if (f.hp > 0 && f.target >= 0) s.crowd[f.team + ':' + f.target] = (s.crowd[f.team + ':' + f.target] || 0) + 1; }
    for (const f of s.f) control(s, f, controls[f.i] || {}, dt);
    for (const f of s.f) advance(s, f, dt);
    strikes(s);
    for (let i = s.shots.length - 1; i >= 0; i--) { const p = s.shots[i]; if ((p.t += dt) >= p.dur) { s.shots.splice(i, 1); land(s, p); } }
    constrain(s);
    morale(s, dt);
    const [a, b] = teams(s);
    /* 膠着: 撃っても当てても近づいてもいない状態が続いた */
    if (s.time >= s.gapAt) {
      s.gapAt = s.time + 3;
      let gap = 0, n = 0;
      for (const f of s.f) { const o = s.f[f.target]; if (f.hp > 0 && o) { gap += Math.hypot(o.x - f.x, o.z - f.z); n++; } }
      gap = n ? gap / n : 0;
      if (gap < s.gap - 3) { s.gap = gap; s.lastAct = s.time; }
    }
    const stale = s.time > 90 && s.time - s.lastAct > 45;
    const routed = (t, k) => !k.fighters || (s.start[t] >= 10 && k.fighters < s.start[t] * 0.15);
    const hq = s.f.find((f) => f.hq);
    const ra = routed(0, a), rb = routed(1, b);
    if (ra || rb || (hq && hq.hp <= 0) || s.time >= s.limit || stale) {
      s.over = true;
      if (hq && hq.hp <= 0) s.winner = 1 - hq.team;
      else if (ra !== rb) s.winner = ra ? 1 : 0;
      else if (s.attacker >= 0) s.winner = 1 - s.attacker; // 守り切れば守備側の勝ち
      else s.winner = a.hp / Math.max(1, a.max) > b.hp / Math.max(1, b.max) ? 0 : 1;
      s.reason = hq && hq.hp <= 0 ? 'hq' : ra || rb ? 'rout' : 'time';
    }
  }

  /* 士気が尽きると逃げ出し、しばらく撃たれなければ立ち直る */
  function morale(s, dt) {
    for (const f of s.f) {
      if (f.hp <= 0 || f.veh || f.structure) continue;
      const calm = s.time - f.hurtAt > 4;
      if (!f.broken) {
        if (f.morale <= 15) { f.broken = true; f.safeAt = 0; }
        else if (calm) f.morale = Math.min(100, f.morale + 1.6 * dt);
      } else {
        f.safeAt = calm ? f.safeAt + dt : 0;
        if (f.safeAt >= 9) { f.broken = false; f.morale = 40; }
      }
    }
  }

  const api = { brace, C, BONUS, VEH, create, resolve, step, phase, wrap, teams, near, index, ground };
  root.Sim = api;
})(globalThis.MSF);
