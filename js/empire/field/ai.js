/* 兵の判断。熟練度は練習した戦数の違い。歩兵の近接は学習した価値表、射撃・騎兵・車両は規則で動く。
   行動の価値表は scripts/train.js で作り、遊ぶ間は固定。 */
(function (root) {
  'use strict';
  const Sim = root.Sim;
  const { C, phase } = Sim;
  const ACTIONS = ['接近', '後退', '左回り', '右回り', '弱攻撃', '強攻撃', '防御', '回避'];
  const INTERVAL = 0.15, GAMMA = 0.95;

  const PLAY = { delay: 0.18, eps: 0.06 }; // 対戦中の反応の遅れと、ゆらぎ
  const GAMES = [100, 500, 1000, 2000, 3000, 5000, 10000];

  const reachOf = (f) => (f.atk ? f.atk.light.reach : 2.3);
  /* 騎乗の相手には、受け止める構えの歩兵はより遠くから突ける */
  const reachVs = (s, f, o) => { const k = o.mount && Sim.brace(s, f); return k ? Math.max(f.atk.light.reach, k.reach - 0.3) : f.atk.light.reach; };
  /* 距離は自分の武器の間合いを基準にそろえるので、どの武器でも同じ表が使える */
  const norm = (s, f, o) => (Math.hypot(o.x - f.x, o.z - f.z) - o.radius + 0.45) * 2.3 / reachOf(f);
  /* 相手の状態は delay 秒前の見え方を使う（反応の遅れ） */
  function observe(s, f, delay) {
    const o = s.f[f.target];
    const d = norm(s, f, o);
    const dist = d < 1.5 ? 0 : d < 2.3 ? 1 : d < 2.8 ? 2 : d < 4 ? 3 : 4;
    const late = o.t < (delay || 0);
    const p = late ? phase(o, o.prev, 0.2) : phase(o);
    const kind = late ? o.prev : o.state;
    const opp = p === 'wind' || p === 'act' ? (kind === 'heavy' ? 2 : 1) : p === 'rec' || p === 'stun' || p === 'hit' ? 3 : p === 'guard' ? 4 : p === 'dodge' ? 5 : 0;
    const st = f.st < (f.atk ? f.atk.light.cost : 14) ? 0 : f.st < 50 ? 1 : 2;
    const wall = Math.abs(f.x) > s.X - 1.5 || Math.abs(f.z) > s.Z - 1.5 ? 1 : 0;
    const a = f.hp / f.hpMax * 100, b = o.hp / o.hpMax * 100;
    const lead = a - b > 15 ? 2 : a - b < -15 ? 0 : 1;
    return (((dist * 6 + opp) * 3 + st) * 2 + wall) * 3 + lead;
  }

  function toControl(a, s, f) {
    const o = s.f[f.target];
    const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
    const c = { mx: 0, mz: 0 };
    if (a === 0) { if (d > (reachOf(f) + o.radius) * 0.6) { c.mx = ux; c.mz = uz; } }
    else if (a === 1) { c.mx = -ux; c.mz = -uz; }
    else if (a === 2) { c.mx = uz; c.mz = -ux; }
    else if (a === 3) { c.mx = -uz; c.mz = ux; }
    else if (a === 4) c.light = true;
    else if (a === 5) c.heavy = true;
    else if (a === 6) c.guard = true;
    else { c.dodge = true; const k = f.i % 2 ? 1 : -1; c.mx = uz * k - ux * 0.5; c.mz = -ux * k - uz * 0.5; }
    // 目の前を味方がふさいでいたら横に回り込む
    if (a === 0 && s.f.length > 2 && d > 2) {
      let done = false;
      Sim.near(s, f.x + ux, f.z + uz, f.radius + 4, (m) => {
        if (done || m === f || m.team !== f.team || m.hp <= 0) return;
        const x = m.x - f.x, z = m.z - f.z, r = f.radius + m.radius + 0.4;
        if (Math.abs(x) < r && Math.abs(z) < r && x * ux + z * uz > 0.3) {
          const side = x * uz - z * ux > 0 ? -1 : 1;
          c.mx = ux * 0.4 + uz * side; c.mz = uz * 0.4 - ux * side; done = true;
        }
      });
    }
    return c;
  }

  /* 価値表に従って動く。table = {状態番号: [8行動の価値]} */
  function agent(table, style, opts) {
    const o = Object.assign({ eps: 0.02, delay: 0, vary: false }, opts);
    const rand = o.rand || Math.random;
    let wait = null, action = 0, fresh = false;
    const best = (r) => { let m = 0; for (let a = 1; a < r.length; a++) if (r[a] > r[m]) m = a; return m; };
    return {
      act(s, f, dt) {
        // 集団で動きがそろいすぎないよう、判断の間合いを1体ずつずらす
        if (wait === null) wait = o.vary ? (f.i % 9) * 0.016 : 0;
        wait -= dt;
        if (f.target < 0 || f.hp <= 0) return {};
        const t = s.f[f.target];
        if ((f.state === 'free' || f.state === 'guard') && wait <= 0) {
          if (norm(s, f, t) > 3.5) action = 0; // 遠いときはまず近づく
          else {
            const row = table[observe(s, f, o.delay + (o.vary ? (f.i % 5) * 0.012 : 0))];
            action = rand() < o.eps || !row ? Math.floor(rand() * ACTIONS.length) : best(row);
          }
          wait = INTERVAL; fresh = true;
        }
        const c = toControl(action, s, f);
        if (!fresh) c.light = c.heavy = c.dodge = false; // 1回の判断で1回だけ振る
        fresh = false;
        return c;
      },
      get action() { return action; },
    };
  }

  /* 訓練中の騎士。style の価値観で報酬を計算して table を更新する */
  function learner(table, style, opts) {
    const o = Object.assign({ eps: 0.1, alpha: 0.1 }, opts);
    const rand = o.rand || Math.random, w = style.w;
    const KEYS = ['dealt', 'taken', 'heavyDealt', 'blocks', 'evades', 'breaks'];
    let wait = 0, action = 0, fresh = false, prev = null, seen = null;
    const row = (k) => table[k] || (table[k] = [0.3, 0, 0.05, 0.05, 0.1, 0.05, 0.05, 0]);
    const best = (r) => { let m = 0; for (let a = 1; a < r.length; a++) if (r[a] > r[m]) m = a; return m; };
    const snap = (f) => KEYS.map((k) => f[k]);
    function update(s, f, terminal) {
      if (!prev) return;
      const d = snap(f).map((v, k) => v - seen[k]);
      for (const k of [0, 1, 2]) d[k] *= 100 / f.hpMax;
      const n = Math.max(1, (s.time - prev.time) / INTERVAL);
      const t = s.f[f.target];
      let r = (w.dealt * d[0] - w.taken * d[1] + w.heavy * d[2]) / 8 + w.block * Math.min(1, d[3]) + w.evade * d[4] + w.brk * d[5] - w.time * n + style.bias[prev.a];
      if (t && norm(s, f, t) > 2.8) r -= w.far * n;
      if (terminal) r += f.hp <= 0 ? -5 : s.winner === f.team ? 5 : -2;
      const next = terminal || f.target < 0 ? 0 : Math.pow(GAMMA, n) * Math.max(...row(observe(s, f)));
      const q = row(prev.key);
      q[prev.a] += o.alpha * (r + next - q[prev.a]);
    }
    let done = false;
    return {
      act(s, f, dt) {
        wait -= dt;
        if (f.hp <= 0) { if (!done) { update(s, f, true); done = true; } return {}; }
        if (f.target < 0) return {};
        if ((f.state === 'free' || f.state === 'guard') && wait <= 0) {
          update(s, f, false);
          const key = observe(s, f);
          action = rand() < o.eps ? Math.floor(rand() * ACTIONS.length) : best(row(key));
          prev = { key, a: action, time: s.time }; seen = snap(f);
          wait = INTERVAL; fresh = true;
        }
        const c = toControl(action, s, f);
        if (!fresh) c.light = c.heavy = c.dodge = false;
        fresh = false;
        return c;
      },
      finish(s, f) { if (!done) update(s, f, true); },
      get action() { return action; },
    };
  }

  /* 訓練相手になる固定ルールの騎士。level 0..1 */
  function scripted(level, rand) {
    const r = rand || Math.random;
    let wait = 0, a = 0, fresh = false;
    return {
      act(s, f, dt) {
        wait -= dt;
        if (f.target < 0 || f.hp <= 0) return {};
        const o = s.f[f.target];
        if (wait <= 0 && (f.state === 'free' || f.state === 'guard')) {
          const d = norm(s, f, o), p = phase(o), x = r();
          if (p === 'wind' && d < 3 && x < level) a = o.state === 'heavy' ? 7 : 6;
          else if (f.st < 25) a = d < 3 ? 1 : 2;
          else if (d > 2.2) a = 0;
          else if (p === 'guard') a = x < 0.6 ? 5 : 2;
          else a = x < 0.35 + level * 0.25 ? 4 : x < 0.7 ? 5 : x < 0.85 ? 3 : 1;
          wait = 0.45 - level * 0.28; fresh = true;
        }
        const c = toControl(a, s, f);
        if (!fresh) c.light = c.heavy = c.dodge = false;
        fresh = false;
        return c;
      },
    };
  }

  const FIRE_AT = { far: 0.95, normal: 0.6, close: 0.35 };
  const fireDistance = (f, q) => Math.max(f.shot.range * FIRE_AT[(q && q.fireAt) || 'normal'], f.shot.min ? f.shot.min * 1.3 : 0);
  /* 散兵は味方と間隔を保つ */
  function apart(s, f, c, d) {
    if (!f.skirmish || d < 10) return c;
    let out = c;
    Sim.near(s, f.x, f.z, 3.5, (m) => {
      if (out !== c || m === f || m.team !== f.team || m.hp <= 0) return;
      const x = f.x - m.x, z = f.z - m.z;
      if (Math.abs(x) > 3.5 || Math.abs(z) > 3.5) return;
      const l = Math.hypot(x, z) || 1;
      out = Object.assign({}, c, { mx: (c.mx || 0) * 0.7 + (x / l) * 0.6, mz: (c.mz || 0) * 0.7 + (z / l) * 0.6 });
    });
    return out;
  }

  /* 戦場の兵。table があれば歩兵の白兵戦で使う */
  function soldier(table) {
    const duel = table ? agent(table, null, Object.assign({ vary: true }, PLAY)) : null;
    return {
      act(s, f, dt) {
        if (f.hp <= 0) return {};
        const q = s.squads[f.squad], o = s.f[f.target];
        const d = o ? Math.hypot(o.x - f.x, o.z - f.z) : Infinity;
        const toward = (x, z) => { const l = Math.hypot(x - f.x, z - f.z); return l > 1.2 ? { mx: (x - f.x) / l, mz: (z - f.z) / l } : {}; };
        if (f.structure) return f.shot && o ? { fire: true } : {};
        if (f.broken) return toward(f.team ? s.X + 15 : -s.X - 15, f.z);
        const charging = q && q.chargeT > s.time;
        // 移動命令: 目的地の持ち場へ向かい、届く敵だけ相手にする
        if (q && q.order === 'move') {
          const gx = q.tx + f.ox, gz = q.tz + f.oz;
          if (Math.hypot(gx - f.x, gz - f.z) > 2) {
            const m = toward(gx, gz);
            if (o && f.atk && !o.mm && d < reachVs(s, f, o) + o.radius - 0.3) return Object.assign(m, { light: f.state === 'free' });
            return m;
          }
        }
        // 隊列: 交戦までは分隊がそろって前進（または待機）する
        if (q && !q.engaged && (q.order === 'advance' || q.order === 'hold') && !charging) {
          const near = f.shot ? fireDistance(f, q) : 14;
          if (d < near) q.engaged = true;
          else {
            if (q.order === 'hold' || f.support) return {};
            const k = Math.min(1, q.speed / f.speed), yaw = q.yaw;
            return { mx: Math.sin(yaw) * k, mz: Math.cos(yaw) * k };
          }
        }
        const hold = q && q.order === 'hold';
        if (f.support && !(o && d < 5)) { // 支援兵は傷ついた味方のそばにつく
          let best = null, score = Infinity;
          const see = (m) => {
            if (m.team !== f.team || m === f || m.hp <= 0 || !m.fights) return;
            const v = Math.hypot(m.x - f.x, m.z - f.z) - (1 - m.hp / m.hpMax) * 25;
            if (v < score) { score = v; best = m; }
          };
          if (s.f.length > 400) Sim.near(s, f.x, f.z, 30, see);
          if (!best) s.f.forEach(see);
          if (!best || hold) return {};
          const x = best.x - f.x, z = best.z - f.z, l = Math.hypot(x, z);
          return l > 4 + f.radius + best.radius ? { mx: x / l, mz: z / l } : {};
        }
        if (!o) return {};
        const ux = (o.x - f.x) / d, uz = (o.z - f.z) / d;
        const inReach = f.atk && !o.mm && d < reachVs(s, f, o) + o.radius - 0.3;
        if (f.shot) {
          if (inReach && !f.veh) return { light: f.state === 'free' };
          // 撃ち始める距離まで近づく。その場で待機する分隊は、撃たれたら射程いっぱいで撃ち返す
          const want = hold && q.hurt ? f.shot.range * 0.98 : charging && f.atk && f.mount ? 0 : fireDistance(f, q);
          if (d > want) return hold || !f.speed ? {} : apart(s, f, { mx: ux, mz: uz }, d);
          if (f.shot.min && d < f.shot.min) return hold || !f.speed ? {} : { mx: -ux, mz: -uz };
          if (!f.veh && f.mount === 'horse' && d < 14) return { mx: -ux, mz: -uz, fire: true };
          if (f.shot.splash > 5 && d < f.shot.splash + 4) return { mx: -ux, mz: -uz };
          return apart(s, f, { fire: true, guard: !!f.shield && f.cd > 1 }, d);
        }
        if (!f.atk || (f.veh && f.veh !== 'ram' && f.veh !== 'chariot')) { // 武器のない車両は味方のそばで待つ
          return !hold && d > 40 && f.veh ? { mx: ux, mz: uz } : {};
        }
        if (f.mount || f.veh) return hold && d > 20 ? {} : inReach ? { light: f.state === 'free', mx: ux * 0.3, mz: uz * 0.3 } : { mx: ux, mz: uz };
        if (duel && !o.veh && !o.mount && norm(s, f, o) <= 3.5) return duel.act(s, f, dt);
        if (inReach) return { light: f.state === 'free' };
        return hold && d > 8 ? {} : apart(s, f, toControl(0, s, f), d);
      },
    };
  }

  /* pilots は s.f と同じ順。null の位置は controls で外から操作する */
  function run(s, pilots, onStep) {
    const c = new Array(s.f.length);
    while (!s.over) {
      for (const f of s.f) c[f.i] = pilots[f.i].act(s, f, C.DT);
      Sim.step(s, c);
      if (onStep) onStep(s);
    }
    for (const f of s.f) if (pilots[f.i].finish) pilots[f.i].finish(s, f);
    return s;
  }

  const api = { ACTIONS, PLAY, GAMES, FIRE_AT, observe, agent, learner, scripted, soldier, run };
  root.AI = api;
})(globalThis.MSF);
