/* 入力・画面表示・進行管理 */
(function (G) {
  const D = G.D, T = D.TILE, $ = s => document.querySelector(s), KEY = 'mini-strategy-save', BEST = 'mini-strategy-best', OPT = 'mini-strategy-opt';
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }, del(k) { try { localStorage.removeItem(k); } catch (e) { /* 保存できない環境 */ } } };
  const resource = r => `<i class="res-${r}" role="img" aria-label="${D.RES_NAME[r] || '人口'}"></i>`;
  const SPEED = [1, 2, 3];
  let sim, view, speed = 1, paused = true, modal = 'title', acc = 0, last = 0, sig = '', hold = false, diff = 'normal', techSel = 'forge', rallyFor = 0, forced = false, boxMode = false, toastT = 0, hudT = 0, waveSig = '', lastTap = { t: 0 };
  const ui = { sel: [], place: null, box: null, _r: {}, lanes: s => { const a = s.s.spawn.length ? [...new Set(s.s.spawn.map(q => q.lane))] : []; return s.finalWave() ? a : [...new Set([...a, ...s.waveDef(s.s.wave + 1).lanes])]; }, route(s, l) { const f = s.foeField(); if (this._f !== f) { this._f = f; this._r = {}; } return this._r[l] || (this._r[l] = s.route(l)); } };
  const cost = c => '<span class="cost">' + D.RES.map((r, i) => c[i] ? `<span>${resource(r)}${c[i]}</span>` : '').join('') + '</span>';
  const icon = (k, n = 96) => `<canvas width="${n}" height="${n}" data-icon="${k}"></canvas>`;
  const icons = root => root.querySelectorAll('[data-icon]').forEach(c => G.art.icon(c, c.dataset.icon));
  const toast = (s, bad) => { const t = $('#toast'); t.textContent = s; t.className = 'show' + (bad ? ' bad' : ''); toastT = 2.4; if (bad) G.sfx.play('bad'); };
  const say = e => e ? (toast(e, true), false) : true;
  const units = () => ui.sel.map(i => sim.byId.get(i)).filter(e => e && D.UNIT[e.k] && e.post);
  const one = () => ui.sel.length === 1 ? sim.byId.get(ui.sel[0]) : null;
  const select = ids => { ui.sel = ids; ui.place = null; rallyFor = 0; };
  const save = () => { if (sim && !sim.s.over && modal !== 'title') return store.set(KEY, sim.save()); };

  // ---- 開始 ----
  function start(opt, preview = false) { sim = new G.Sim(opt); if (!preview) view.drawGround(sim); view.fx = []; select([]); sig = waveSig = ''; ui._f = null; speed = 1; acc = 0; }
  function play(opt) { start(opt); modal = null; paused = false; document.body.classList.remove('title'); drawModal(); panel(true); layout(); view.cam.z = view.w < 600 ? .85 : 1.1; view.look((D.HQ.x + 1) * T + 60, (D.HQ.y + 1) * T); }
  function title() { modal = 'title'; paused = true; start({ seed: 777 }, true); document.body.classList.add('title'); view.cam.z = .8; view.look((D.HQ.x + 4) * T, D.HQ.y * T); drawModal(); }
  function layout() { const t = $('#top').offsetHeight, p = $('#panel').offsetHeight; view.pad.top = t; view.pad.bottom = p; view.resize(); $('#panel .row')?._updateScroll?.(); }

  // ---- パネル ----
  function panelSig() {
    const s = sim.s, e = one(), r = s.res, afford = c => sim.can(c) ? 1 : 0;
    if (ui.place) return ['p', ui.place.k, ui.place.tx, ui.place.ty, afford(sim.buildCost(ui.place.k)), sim.placeError(ui.place.k, ui.place.tx, ui.place.ty)].join();
    if (units().length) return ['u', units().map(u => u.k).join(''), forced, units().every(u => u.hold)].join();
    if (e && e.tx !== undefined) { const c = sim.upCost(e); return ['b', e.id, e.lv, e.priority, sim.active('assault'), e.build > 0, rallyFor, c && afford(c), e.queue && e.queue.join(), e.queue && D.UNIT_ORDER.map(k => afford(D.UNIT[k].cost) + (sim.has(D.UNIT[k].need) ? 'o' : 'x')).join(), e.k === 'hq' && D.RES.map(k => r[k] >= D.TRADE[0]).join()].join(); }
    if (e) return 'e' + e.id;
    return ['c', D.BUILD_ORDER.map(k => sim.buildCost(k).join('/') + afford(sim.buildCost(k)) + sim.has(D.BUILD[k].need)).join()].join();
  }
  const close = '<button data-act="close" aria-label="閉じる">閉じる</button>';
  // Keep the existing touch scroll and expose hidden options to mouse users.
  function scrollControls(row) {
    const buttons = [-1, 1].map(dir => {
      const btn = document.createElement('button');
      btn.textContent = '›';
      btn.className = 'row-scroll' + (dir < 0 ? ' left' : '');
      btn.setAttribute('aria-label', dir < 0 ? '前の建物' : '次の建物');
      btn.onclick = () => row.scrollBy({left: dir * (row.clientWidth - 75)});
      row.after(btn);
      return btn;
    });
    const update = () => {
      buttons[0].hidden = row.scrollLeft <= 1;
      buttons[1].hidden = row.scrollLeft + row.clientWidth >= row.scrollWidth - 1;
    };
    row.addEventListener('scroll', update);
    row._updateScroll = update;
    update();
  }
  function panel(force) {
    const g = panelSig(); if (!force && (g === sig || hold)) return; const same = g[0] === sig[0]; sig = g;
    const el = $('#panel'), old = el.querySelector('.row'), sx = same && old ? old.scrollLeft : 0, e = one(); let h = '';
    if (ui.place) {
      const { k, tx, ty } = ui.place, d = D.BUILD[k], err = sim.placeError(k, tx, ty); let t = err ? `<p class="low">${err}</p>` : `<p>${d.desc}</p>`;
      if (d.prod && !err) { const y = sim.yieldAt(k, tx, ty), q = sim.coverage(k, tx, ty); t = `<p class="${q >= .7 ? 'good' : q < .4 ? 'low' : ''}">毎秒 ${y.toFixed(1)} ${D.RES_NAME[d.prod]}（適性 ${Math.round(q * 100)}%${q < .4 ? '・明るいマスに重ねましょう' : ''}）</p>`; }
      if (d.dmg && !err && sim.towerStat({ k, lv: 1, tx, ty }).hill) t = '<p class="good">丘の上なので射程 +10%</p>';
      h = `<div class="info">${icon('buildings/' + k)}<div><b>${d.name}</b>${t}${cost(sim.buildCost(k))}</div></div><div class="acts"><button data-act="cancel">やめる</button><button class="main" data-act="confirm" ${err || !sim.can(sim.buildCost(k)) ? 'disabled' : ''}>ここに建てる</button></div>`;
    } else if (units().length) {
      const us = units(), n = {}; us.forEach(u => n[u.k] = (n[u.k] || 0) + 1); const hd = us.every(u => u.hold);
      h = `<div class="info">${icon('units/' + us[0].k)}<div><b>${us.length}人を選択中</b><p>${Object.keys(n).map(k => D.UNIT[k].name + n[k]).join('・')}</p><p>${forced ? '地面をタップ：戦わずに移動' : '地面をタップ：戦いながら移動'}</p></div>${close}</div><div class="acts"><button data-act="stop">命令取消</button><button data-act="hold" class="${hd ? 'main' : ''}">持ち場固守</button><button data-act="forced" class="${forced ? 'main' : ''}">急いで移動</button><button data-act="dismiss" class="warn">解雇</button></div>`;
    } else if (e && e.tx !== undefined) {
      const d = D.BUILD[e.k], c = sim.upCost(e); let t = d.desc;
      if (d.prod) t = `毎秒 ${sim.yieldAt(e.k, e.tx, e.ty, e.lv).toFixed(1)} ${D.RES_NAME[d.prod]}`; if (d.dmg) { const st = sim.towerStat(e); t = `攻撃 ${Math.round(st.dmg)}・射程 ${Math.round(st.range)}${st.hill ? '（丘 +10%）' : ''}`; } if (d.pop) t = `人口上限 +${d.pop[e.lv - 1]}`;
      h = `<div class="info">${icon('buildings/' + e.k)}<div><b>${d.name}${d.size > 1 && e.k !== 'hq' ? ' Lv' + e.lv : ''}</b><p>${t}</p><p data-hp></p></div>${close}</div>`;
      if (e.queue) h += `<div class="row" style="margin-bottom:6px">${D.UNIT_ORDER.map(k => { const u = D.UNIT[k], o = sim.has(u.need); return `<button class="card ${o ? sim.can(u.cost) ? '' : 'poor' : 'off'}" data-act="train" data-k="${k}">${icon('units/' + k)}<span>${u.name}</span>${o ? cost(u.cost) : '<span class="cost">要研究</span>'}</button>`; }).join('')}</div>`;
      if (e.k === 'hq') h += `<p style="margin:0 0 6px;font-size:12px;color:var(--dim)">交易所：${D.TRADE[0]}を${D.TRADE[1]}に交換</p><div class="acts">${D.RES.flatMap(a => D.RES.filter(b => b !== a).map(b => `<button data-act="trade" data-a="${a}" data-b="${b}" style="flex:1 1 30%;min-height:40px" ${sim.s.res[a] < D.TRADE[0] ? 'disabled' : ''}>${D.RES_NAME[a]} → ${D.RES_NAME[b]}</button>`)).join('')}</div>`;
      else { h += '<div class="acts">'; if (e.queue) h += `<button data-act="rally" class="${rallyFor ? 'main' : ''}">${rallyFor ? '地図をタップ' : '集合場所'}</button><button data-act="untrain" ${e.queue.length ? '' : 'disabled'}>待ち${e.queue.length}/5 取消</button>`; if (d.dmg) h += `<button data-act="priority">優先：${D.PRIORITY[e.priority || 'front']}</button>`; if (c) h += `<button data-act="up" ${e.build > 0 ? 'disabled' : ''} class="${sim.can(c) && !e.build > 0 ? 'main' : 'off'}">Lv${e.lv + 1}に強化${cost(c).replace('class="cost"', 'class="cost" style="color:inherit"')}</button>`; h += '<button data-act="sell" class="warn">解体</button></div>'; }
    } else if (e) { const d = D.ENEMY[e.k]; h = `<div class="info">${icon('enemies/' + e.k)}<div><b>${d.name}</b><p>攻撃 ${d.dmg}${d.heavy ? '・重装（銃兵が有効）' : ''}${d.siege ? '・兵を無視して建物へ向かう' : ''}</p><p data-hp></p></div>${close}</div>`; }
    else h = `<div class="row">${D.BUILD_ORDER.map((k, i) => { const d = D.BUILD[k], o = sim.has(d.need), c = sim.buildCost(k); return `<button class="card ${o ? sim.can(c) ? '' : 'poor' : 'off'}" data-act="build" data-k="${k}" title="${d.desc}"><kbd>${i+1}</kbd>${icon('buildings/' + k)}<span>${d.name}</span>${o ? cost(c) : '<span class="cost">要研究</span>'}</button>`; }).join('')}</div>`;
    const ph = el.offsetHeight; el.innerHTML = h; icons(el); const n = el.querySelector('.row'); if (n) n.scrollLeft = sx; if (n && n.querySelector('[data-act=build]')) scrollControls(n); if (el.offsetHeight !== ph) { view.pad.bottom = el.offsetHeight; view.clampCam(); }
  }

  // ---- 上部表示 ----
  function hud() {
    const s = sim.s, inc = sim.income(); $('#res').innerHTML = D.RES.map(r => `<div>${resource(r)}<b class="${s.res[r]>=10000?'long':''}">${Math.floor(s.res[r])}</b><small title="毎秒の産出量">+${inc[r].toFixed(0)}</small></div>`).join('') + `<div>${resource('pop')}<b>${sim.popUsed()}</b><small>/${sim.popCap()}人</small></div>`;
    const f = sim.finalWave(); $('#wn').textContent = !s.wave ? '防衛準備' : s.endless ? `第${s.wave}波` : `第${s.wave}波 / ${D.WIN_WAVE}`; $('#wt').textContent = f ? `残り ${s.foes.length + s.spawn.length}体` : `次の襲撃まで ${Math.ceil(s.timer)}秒`;
    $('#clock').style.width = (f ? 0 : 100 * s.timer / (s.wave ? D.WAVE_GAP : D.FIRST_WAVE)) + '%';
    $('#wave').classList.toggle('urgent', !f && s.timer <= 5);
    const ws = s.wave + '|' + f; if (ws !== waveSig) { waveSig = ws; const w = sim.waveDef(s.wave + 1); $('#next').innerHTML = f ? '<span>最後の波を守りきれば勝利</span>' : Object.keys(w.foes).sort((a, b) => (b === 'boss') - (a === 'boss') || D.ENEMY[b].pt - D.ENEMY[a].pt).slice(0, 5).map(k => `<span title="${D.ENEMY[k].name}" aria-label="${D.ENEMY[k].name} ${w.foes[k]}体">${icon('enemies/' + k, 64)}${w.foes[k]}</span>`).join(''); icons($('#next'));
      $('#early').dataset.alert = !f && (w.raid || w.foes.boss) ? '1' : '0';
    }
    const cmd = s.command, active = cmd.until > s.t, wait = Math.ceil(cmd.ready - s.t);
    const label = active ? D.COMMAND[cmd.kind].name + ' ' + Math.ceil(cmd.until - s.t) + '秒'
      : wait > 0 ? '軍議 ' + wait + '秒' : !f && D.RAIDS[s.wave + 1] ? '軍議・急報' : '軍議';
    $('#early').textContent = label;
    $('#early').classList.toggle('on', active);
    const q = s.tech.queue[0]; $('#techbar').style.width = q ? 100 * s.tech.prog / D.TECH[q].time + '%' : 0; $('#btech').classList.toggle('on', !q && Object.keys(D.TECH).some(k => sim.techState(k) === 'open' && sim.can(D.TECH[k].cost)));
    $('#bpause').textContent = paused ? '再開' : '停止'; $('#bpause').classList.toggle('on', paused); $('#bpause').setAttribute('aria-label', paused ? '再開' : '一時停止'); $('#bspeed').textContent = speed + '倍'; $('#bspeed').classList.toggle('on', speed > 1); $('#bbox').classList.toggle('on', boxMode); $('#barmy').textContent = '全軍' + (s.units.length || '');
    const hp = $('[data-hp]'), e = one(); if (hp && e) hp.textContent = `耐久 ${Math.ceil(e.hp)} / ${Math.round(e.tx !== undefined ? sim.maxHp(e) : e.max || sim.unitMaxHp(e))}`;
    view.drawMini(sim);
  }

  // ---- 重ねて出す画面 ----
  function council() {
    const s = sim.s, c = s.command, d = D.COMMAND, wait = Math.ceil(c.ready - s.t);
    const reports = [];
    for (let n = s.wave + 1; n <= s.wave + 2 && (s.endless || n <= D.WIN_WAVE); n++) {
      const w = sim.waveDef(n);
      const lanes = w.lanes.map(i => D.LANES[i].name).join('・');
      const info = w.raid ? `${w.raid.name}　${D.LANES[w.flank].name}に${D.ENEMY[w.raid.unit].name}集中`
        : w.foes.boss ? '将軍出陣' : '';
      reports.push(`<div class="report"><b>第${n}波　${lanes}</b> <strong>${info}</strong>
        <div>${Object.entries(w.foes).map(([k, count]) => D.ENEMY[k].name + count).join('　')}</div></div>`);
    }
    const desc = {
      assault: `${d.assault.duration}秒間、兵と塔の攻撃力が${d.assault.power}倍`,
      snare: `${d.snare.duration}秒間、敵の移動速度が${d.snare.speed * 100}%に低下`,
      repair: `完成した全建物の耐久を最大値の${d.repair.heal * 100}%分回復`,
    };
    return `<div class="warhead"><h2>軍議</h2><button data-act="resume">戦場へ戻る</button></div>
      ${reports.join('') || '<p>最終波　残る敵を全滅させよ</p>'}
      ${sim.finalWave() ? '' : `<button class="summon" data-act="early">次の波を今すぐ呼ぶ　金 +${sim.earlyGold()}</button>`}
      <p>軍令　${wait > 0 ? '再発令まで ' + wait + '秒' : '発令後 ' + D.COMMAND_CD + '秒間は他の軍令も使えない'}</p>
      <div class="stack">${Object.entries(d).map(([k, o]) => {
        const err = sim.commandError(k);
        return `<button class="order" data-act="command" data-k="${k}" ${err ? 'disabled' : ''}>
          <b>${o.name}</b> ${cost(o.cost)}<small>${desc[k]}</small>${err && wait <= 0 ? '<small class="low">' + err + '</small>' : ''}</button>`;
      }).join('')}</div><p class="combo">氷の塔や足止めで減速中の敵には、砲兵と砲の塔のダメージが${D.SHATTER}倍になる。</p>`;
  }
  function drawModal() {
    const m = $('#modal'); m.hidden = !modal; if (!modal) return; const s = sim.s; let h = '';
    m.dataset.screen = modal;
    if (modal === 'title') { const sv = store.get(KEY), b = store.get(BEST) || {}, ok = sv && (sv.v === 1 || sv.v === D.SAVE_VERSION); h = `<div class="herald"><img src="assets/ui/crest.svg" alt=""></div>
      <h1><span>Mini</span> Strategy</h1>
      <p>塔を築き、兵を率いて、全${D.WIN_WAVE}波の襲撃をしのげ。</p>
      <div class="difficulty">難易度</div><div class="seg">${Object.keys(D.DIFF).map(k => `<button data-act="diff" aria-pressed="${k===diff}" data-k="${k}" class="${k === diff ? 'on' : ''}">${D.DIFF[k].name}${b[k] ? `<br><small>最高 ${b[k]}波</small>` : ''}</button>`).join('')}</div><div class="stack">${ok ? `<button class="main" data-act="continue">続きから（第${sv.state.wave}波・${D.DIFF[sv.state.diff].name}）</button>` : ''}<button class="${ok ? '' : 'main'}" data-act="new">防衛を始める</button><button data-act="empire"><span>国家と時代</span><small>入植・外交・戦争</small></button><button data-act="help">遊び方</button></div>`; }
    if (modal === 'menu') h = `<div class="head"><h2>設定</h2><button data-act="resume">戻る</button></div><div class="stack"><button data-act="sound">効果音：${G.sfx.on ? 'オン' : 'オフ'}</button><button data-act="help">遊び方</button><button data-act="quit">保存してタイトルへ</button><button data-act="giveup" class="warn">この戦いを諦める</button></div>`;
    if (modal === 'giveup') h = `<h2>諦めますか？</h2><p>この戦いの保存データは消えます。</p><div class="stack"><button data-act="menu">戻る</button><button class="warn" data-act="giveup2">諦めてタイトルへ</button></div>`;
    if (modal === 'boon') h = `<h2>恩恵を1つ選ぶ</h2><p>第${s.wave}波に到達しました。この戦いの間ずっと続きます。</p><div class="stack">${s.offer.map(k => `<button class="boon" data-act="boon" data-k="${k}"><b>${D.BOON[k].name}</b><span>${D.BOON[k].desc}</span></button>`).join('')}</div>`;
    if (modal === 'over') { const win = s.over === 'win'; h = `<h1>${win ? '防衛成功' : '本拠地陥落'}</h1><p>${win ? `${D.WIN_WAVE}波をすべて退けました。` : `第${s.wave}波で力尽きました。`}</p><dl><dt>難易度</dt><dd>${D.DIFF[s.diff].name}</dd><dt>時間</dt><dd>${s.t / 60 | 0}分${s.t % 60 | 0}秒</dd><dt>倒した敵</dt><dd>${s.stat.kills}</dd><dt>失った建物</dt><dd>${s.stat.lost}</dd></dl><div class="stack">${win ? '<button class="main" data-act="endless">このまま無限に続ける</button>' : '<button class="main" data-act="retry">同じ地図で再挑戦</button>'}<button data-act="new">新しい地図で始める</button><button data-act="title">タイトルへ</button></div>`; }
    if (modal === 'tech') {
      const t = techSel, d = D.TECH[t], st = sim.techState(t), ids = Object.keys(D.TECH);
      h = `<div class="head"><h2>研究</h2><button data-act="resume">戻る</button></div><div class="tree">${D.BRANCH.map(b => `<h3>${b}</h3>`).join('')}${[0, 1, 2, 3].flatMap(c => [0, 1, 2].map(b => { const k = ids.find(i => D.TECH[i].branch === b && D.TECH[i].col === c), x = sim.techState(k), dn = (D.TECH[k].pre || []).every(p => s.tech.done[p]); return `<button class="node ${x} ${c ? 'next' : ''} ${c && dn ? 'linked' : ''} ${k === t ? 'sel' : ''}" data-act="node" data-k="${k}">${D.TECH[k].name}<small>${{ done: '完了', now: '研究中', queued: '予約' + s.tech.queue.indexOf(k), open: D.TECH[k].time + '秒', lock: '未解放' }[x]}</small>${x === 'now' ? `<em style="width:${100 * s.tech.prog / D.TECH[k].time}%"></em>` : ''}</button>`; })).join('')}</div><div style="min-height:58px"><b>${d.name}</b><p style="margin:0 0 4px">${d.desc}（${d.time}秒）</p>${cost(d.cost).replace('center', 'flex-start')}</div><div class="stack" style="margin-top:10px">${st === 'now' || st === 'queued' ? '<button data-act="untech">取り消して全額戻す</button>' : `<button class="main" data-act="dotech" ${st !== 'open' || !sim.can(d.cost) ? 'disabled' : ''}>${{ done: '研究済み', lock: '前の研究が必要です' }[st] || (sim.can(d.cost) ? s.tech.queue.length ? '次に予約する' : '研究する' : '資源が足りません')}</button>`}</div>`;
    }
    if (modal === 'council') h = council();
    if (modal === 'help') h = `<h2>遊び方</h2><div class="help"><h3>目的</h3><p>点線の道を通って敵が来ます。本拠地を守り、20波を耐えましょう。</p><h3>最初の流れ</h3><p>伐採所・鉱山・採石場を、明るく光るマスに重ねて建てます。45秒以内に、点線のそばへ矢の塔を1つ。余裕ができたら兵舎と家を。</p><h3>場所が大事</h3><p>採掘場は資源のマスに重ねるほど多く採れます。同じ種類を増やすと値上がりするので、強化も使い分けましょう。塔は丘に建てると射程が伸びます。</p><h3>軍議と迎撃</h3><p>軍議で次の2波を偵察し、早く呼ぶと金を得られます。敵が迫ったら軍令を使いましょう。塔を選んで「優先」を押すと先頭・重装・走狗の順に狙いを変更できます。重装には将軍と破城槌も含みます。</p><h3>壁</h3><p>道をふさぐと敵は遠回りします。塔の前を長く歩かせるのがコツ。完全にふさぐと壁を壊しに来ます。</p><h3>資源が偏ったら</h3><p>本拠地をタップすると交換できます。</p><h3>スマホ操作</h3><p>1本指で地図を動かし、2本指で拡大。兵をタップして選び、地面をタップで移動、敵をタップで集中攻撃。兵を素早く2回タップすると同じ兵種をまとめて選びます。</p><h3>PC操作</h3><p>左ドラッグで囲んで選択、右クリックで命令、WASDで移動、ホイールで拡大、スペースで停止。</p></div><button style="width:100%" data-act="back">閉じる</button>`;
    const sc = m.scrollTop; m.innerHTML = `<div class="box">${h}</div>`; m.scrollTop = modal === 'council' ? 0 : sc;
  }
  let from = null, wasPaused = false;
  const open = k => { if (!modal) wasPaused = paused; if (k === 'help') from = modal; modal = k; paused = true; ui.place = null; drawModal(); };
  const resume = () => { modal = null; paused = wasPaused; drawModal(); if (sim.s.offer) open('boon'); };

  function finish() { const s = sim.s, b = store.get(BEST) || {}; b[s.diff] = Math.max(b[s.diff] || 0, s.wave); store.set(BEST, b); store.del(KEY); wasPaused = false; G.sfx.play(s.over); open('over'); }
  function tryBuild() { const g = ui.place; if (!g || !say(sim.build(g.k, g.tx, g.ty))) return; if (g.k === 'wall') panel(true); else { ui.place = null; } }

  const ACT = {
    empire() { location.href = 'empire.html'; },
    council() { open('council'); },
    priority() {
      const b = one(), keys = Object.keys(D.PRIORITY);
      if (b && sim.setPriority(b.id, keys[(keys.indexOf(b.priority || 'front') + 1) % keys.length])) {
        toast(D.PRIORITY[b.priority] + 'を優先して攻撃');
      }
    },
    command(d) {
      if (!say(sim.issueCommand(d.k))) return;
      resume(); save(); toast(D.COMMAND[d.k].name + 'を発令');
    },
    early() { const g = sim.callEarly(); resume(); save(); if (g) toast(`第${sim.s.wave}波を呼んだ（金 +${g}）`); },
    pause() { paused = !paused; }, speed() { speed = SPEED[(SPEED.indexOf(speed) + 1) % 3]; }, tech() { open('tech'); }, menu() { open('menu'); if (modal === 'menu') drawModal(); },
    army() { const a = sim.s.units.map(u => u.id); if (!a.length) return toast('まだ兵がいません。兵舎で訓練しましょう', true); select(a); }, box() { boxMode = !boxMode; if (boxMode) toast('指でなぞって兵を囲む'); },
    close() { select([]); }, cancel() { ui.place = null; }, confirm: tryBuild,
    build(d) { const b = D.BUILD[d.k]; if (!sim.has(b.need)) { techSel = b.need; return open('tech'); } select([]); boxMode = false; const c = view.toWorld(view.w / 2, (view.pad.top + view.h - view.pad.bottom) / 2); ui.place = { k: d.k, tx: 0, ty: 0 }; ghost(c.x, c.y); if (b.prod) suggest(); },
    train(d) { const u = D.UNIT[d.k]; if (!sim.has(u.need)) { techSel = u.need; return open('tech'); } say(sim.train(ui.sel[0], d.k)); }, untrain() { sim.untrain(ui.sel[0]); }, rally() { rallyFor = rallyFor ? 0 : ui.sel[0]; },
    up() { say(sim.upgrade(ui.sel[0])); }, sell() { if (say(sim.sell(ui.sel[0]))) select([]); }, trade(d) { say(sim.trade(d.a, d.b)); },
    stop() { sim.stop(ui.sel); toast('命令を取り消した'); }, hold() { sim.hold(ui.sel, !units().every(u => u.hold)); }, forced() { forced = !forced; }, dismiss() { const key = ui.sel.slice().sort((a, b) => a - b).join(','); if (units().length > 1 && ACT._d !== key) { ACT._d = key; clearTimeout(ACT._dt); ACT._dt = setTimeout(() => ACT._d = null, 2500); return toast(`もう一度押すと${units().length}人を解雇（半額返却）`, true); } ACT._d = null; sim.dismiss(ui.sel); select([]); },
    diff(d) { diff = d.k; drawModal(); }, new() { play({ diff }); }, continue() { const s = store.get(KEY); if (s) { diff = s.state.diff; play({ save: s }); wasPaused = false; if (sim.s.offer) open('boon'); } }, retry() { play({ diff: sim.s.diff, seed: sim.s.seed }); }, title() { title(); },
    resume, back() { modal = from; if (!modal) resume(); else drawModal(); }, help() { open('help'); }, sound() { G.sfx.on = !G.sfx.on; store.set(OPT, { sound: G.sfx.on }); drawModal(); }, quit() { const ok = store.set(KEY, sim.save()); title(); if (!ok) toast('この環境では保存できませんでした', true); }, giveup() { modal = 'giveup'; drawModal(); }, giveup2() { store.del(KEY); title(); },
    boon(d) { sim.chooseBoon(d.k); modal = null; paused = wasPaused; drawModal(); toast(D.BOON[d.k].name + 'を得た'); save(); },
    endless() { sim.s.over = null; sim.s.endless = true; sim.s.timer = D.WAVE_GAP; waveSig = ''; modal = null; paused = false; drawModal(); save(); },
    node(d) { techSel = d.k; drawModal(); }, dotech() { if (say(sim.research(techSel))) G.sfx.play('tap'); drawModal(); }, untech() { sim.unresearch(techSel); drawModal(); },
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; hold = false; G.sfx.init(); G.sfx.play('tap'); ACT[b.dataset.act](b.dataset); if (!modal || modal !== 'title') { panel(); hud(); } });
  document.addEventListener('pointerdown', e => { if (e.target.closest('#panel')) hold = true; }, true);
  for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => setTimeout(() => hold = false, 60), true);

  // ---- 地図の操作 ----
  function ghost(x, y) { const g = ui.place, n = D.BUILD[g.k].size, o = (n - 1) / 2; g.tx = Math.max(0, Math.min(D.W - n, Math.round(x / T - .5 - o))); g.ty = Math.max(0, Math.min(D.H - n, Math.round(y / T - .5 - o))); }
  function suggest() { // 最も採れる場所に仮置きする
    const g = ui.place, a = view.toWorld(0, view.pad.top), b = view.toWorld(view.w, view.h - view.pad.bottom); let best = null, bv = -1;
    // 本拠地が近ければ、画面外も含めて周囲13マスから探す
    const nearHq = Math.hypot(view.cam.x / T - D.HQ.x, view.cam.y / T - D.HQ.y) < 16;
    const [X0, X1, Y0, Y1] = nearHq ? [D.HQ.x - 12, D.HQ.x + 13, D.HQ.y - 12, D.HQ.y + 13] : [Math.ceil(a.x / T), b.x / T - 2, Math.ceil(a.y / T), b.y / T - 2];
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { if (sim.placeError(g.k, x, y)) continue; const v = sim.coverage(g.k, x, y) - Math.hypot(x - D.HQ.x, y - D.HQ.y) * .012; if (v > bv) { bv = v; best = [x, y]; } }
    if (best) [g.tx, g.ty] = best;
    // ボタンやミニマップの下に隠れるなら、そこが中央に来るよう地図を動かす
    const sx = (g.tx * T + T - a.x) * view.cam.z, sy = (g.ty * T + T - a.y) * view.cam.z + view.pad.top, m = T * view.cam.z;
    if ([[-m, -m], [m, -m], [-m, m], [m, m], [0, 0]].some(q => document.elementFromPoint(sx + q[0], sy + q[1]) !== view.cv)) view.look((g.tx + 1) * T, (g.ty + 1) * T);
  }
  const pick = (l, p, R) => { let b = null, bd = 1e9; for (const e of l) { const r = R(e), d = Math.hypot(e.x - p.x, e.y - 4 - p.y); if (d < r && d < bd) { bd = d; b = e; } } return b; };
  const at = p => { const m = 18 / view.cam.z; return { u: pick(sim.s.units, p, e => Math.max(D.UNIT[e.k].r + 6, m)), e: pick(sim.s.foes, p, e => Math.max(D.ENEMY[e.k].r + 6, m)), b: sim.byId.get(sim.grid[(p.y / T | 0) * D.W + (p.x / T | 0)]) }; };
  function order(p, h) { const us = units().map(u => u.id); if (h.e) { sim.focus(us, h.e.id); view.fx.push({ ring: 26, t: 0, l: .35, x: h.e.x, y: h.e.y, c: '#ff8a66' }); } else { sim.command(us, p.x, p.y, !forced); view.fx.push({ ring: 20, t: 0, l: .35, x: p.x, y: p.y, c: forced ? '#9fe0ff' : '#f3d06a' }); } }
  function tap(p, mouse) {
    if (ui.place) { const o = { ...ui.place }; ghost(p.x, p.y); if (mouse || ui.place.k === 'wall' || (o.tx === ui.place.tx && o.ty === ui.place.ty)) tryBuild(); return; }
    if (rallyFor) { const b = sim.byId.get(rallyFor); if (b) b.rally = sim.freeSpot(p.x, p.y); rallyFor = 0; return toast('集合場所を決めた'); }
    const h = at(p), n = performance.now();
    if (h.u) { if (n - lastTap.t < 380 && lastTap.k === h.u.k) { const a = view.toWorld(0, 0), b = view.toWorld(view.w, view.h); select(sim.s.units.filter(u => u.k === h.u.k && u.x > a.x && u.x < b.x && u.y > a.y && u.y < b.y).map(u => u.id)); } else select([h.u.id]); lastTap = { t: n, k: h.u.k }; return; }
    if (units().length && !mouse && !h.b) return order(p, h); if (units().length && !mouse && h.e) return order(p, h);
    if (h.e) return select([h.e.id]); if (h.b) return select([h.b.id]); select([]);
  }
  const ptr = new Map(); let g0 = null;
  function bind(cv) {
    const pos = e => ({ x: e.clientX, y: e.clientY });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => {
      if (modal) return; G.sfx.init(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 合成イベント */ } ptr.set(e.pointerId, pos(e)); const p = view.toWorld(e.clientX, e.clientY), mouse = e.pointerType === 'mouse';
      if (mouse && e.button === 2) { ptr.delete(e.pointerId); if (ui.place) { ui.place = null; return; } const o = one(); if (units().length) order(p, at(p)); else if (o && o.queue) o.rally = sim.freeSpot(p.x, p.y); return; }
      if (ptr.size === 2) { const [a, b] = [...ptr.values()]; g0 = { pinch: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; ui.box = null; return; }
      g0 = { x: e.clientX, y: e.clientY, p, mouse, moved: false, box: !ui.place && (boxMode || (mouse && e.button === 0)) };
    });
    cv.addEventListener('pointermove', e => {
      if (modal) return; if (e.pointerType === 'mouse' && ui.place && !e.buttons) { const p = view.toWorld(e.clientX, e.clientY); return ghost(p.x, p.y); }
      if (!ptr.has(e.pointerId) || !g0) return; const o = ptr.get(e.pointerId); ptr.set(e.pointerId, pos(e));
      if (g0.pinch) { if (ptr.size < 2) return; const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; view.zoomAt(mx, my, d / g0.pinch); view.cam.x -= (mx - g0.mx) / view.cam.z; view.cam.y -= (my - g0.my) / view.cam.z; view.clampCam(); g0 = { pinch: d, mx, my }; return; }
      if (!g0.moved && Math.hypot(e.clientX - g0.x, e.clientY - g0.y) < 9) return; g0.moved = true;
      if (g0.box) { const q = view.toWorld(e.clientX, e.clientY); ui.box = { x0: Math.min(g0.p.x, q.x), y0: Math.min(g0.p.y, q.y), x1: Math.max(g0.p.x, q.x), y1: Math.max(g0.p.y, q.y) }; }
      else { view.cam.x -= (e.clientX - o.x) / view.cam.z; view.cam.y -= (e.clientY - o.y) / view.cam.z; view.clampCam(); }
    });
    const up = e => {
      const had = ptr.delete(e.pointerId); if (!had || !g0) return; if (g0.pinch) { if (!ptr.size) g0 = null; return; }
      if (e.type === 'pointerup' && !modal) { if (ui.box) { const b = ui.box, a = sim.s.units.filter(u => u.x > b.x0 && u.x < b.x1 && u.y > b.y0 && u.y < b.y1).map(u => u.id); select(a); boxMode = false; } else if (!g0.moved) tap(view.toWorld(e.clientX, e.clientY), g0.mouse); panel(); } ui.box = null; g0 = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); if (!modal) view.zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * .0012)); }, { passive: false });
    const mi = $('#mini'), jump = e => { const r = mi.getBoundingClientRect(); view.look((e.clientX - r.left) / r.width * D.W * T, (e.clientY - r.top) / r.height * D.H * T); };
    mi.addEventListener('pointerdown', e => { try { mi.setPointerCapture(e.pointerId); } catch (x) { /* 合成イベント */ } jump(e); }); mi.addEventListener('pointermove', e => { if (e.buttons) jump(e); });
  }
  const keys = new Set();
  addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase(); if (modal) { if (k === 'escape' && ['menu', 'tech'].includes(modal)) resume(); return; } keys.add(k); if (k === ' ') { e.preventDefault(); paused = !paused; } else if (k === 'escape') { ui.place ? ui.place = null : ui.sel.length ? select([]) : open('menu'); } else if (k === 'r') open('tech'); else if (k === 'f') ACT.army(); else if (k === 'x') ACT.stop(); else if (k >= '1' && k <= '9' && D.BUILD_ORDER[k - 1]) ACT.build({ k: D.BUILD_ORDER[k - 1] }); panel(); hud(); });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
  addEventListener('resize', layout); addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); last = 0; } });

  // ---- 毎フレーム ----
  function events() {
    for (const e of sim.events) { view.event(e); G.sfx.play({ shot: 'shot', boom: 'boom', melee: 'melee', die: 'die', build: 'build', done: 'done', up: 'up', tech: 'tech', wave: 'wave', sell: 'build', boon: 'tech' }[e.type]); if (e.type === 'wave') { toast(`第${e.n}波　${D.RAIDS[e.n]?.name || '敵襲'}`); save(); } if (e.type === 'tech') toast(`研究完了：${D.TECH[e.id].name}`); if (e.type === 'die' && e.foe) view.text(e.x, e.y - 14, '+' + Math.round(D.ENEMY[e.k].gold * sim.mod('kill', 'gold')), '#f3d06a'); if (e.type === 'die' && e.b) toast(`${D.BUILD[e.k].name}を失った`, true); }
    sim.events.length = 0; if (sim.s.t - sim.hq.hit < .1 && sim.s.t > 1) G.sfx.play('alarm');
  }
  function frame(t) {
    requestAnimationFrame(frame); const dt = last ? Math.min(.1, (t - last) / 1000) : 0; last = t;
    const v = 700 * dt / view.cam.z; if (keys.size && !modal) { if (keys.has('a') || keys.has('arrowleft')) view.cam.x -= v; if (keys.has('d') || keys.has('arrowright')) view.cam.x += v; if (keys.has('w') || keys.has('arrowup')) view.cam.y -= v; if (keys.has('s') || keys.has('arrowdown')) view.cam.y += v; view.clampCam(); }
    if (!paused) { acc += dt * speed; let n = 0; while (acc >= D.DT && n++ < 10 && !sim.s.over && !sim.s.offer) { sim.tick(); acc -= D.DT; } if (acc > D.DT) acc = D.DT; events(); if (sim.s.over) finish(); else if (sim.s.offer) open('boon'); } else if (!modal && sim.events.length) events();
    if (ui.sel.length) ui.sel = ui.sel.filter(i => sim.byId.has(i));
    if (!document.body.classList.contains('title')) view.draw(sim, ui, paused ? 1 : Math.min(1, acc / D.DT), dt);
    if ((hudT -= dt) <= 0 && !document.body.classList.contains('title')) { hudT = .15; hud(); panel(); } if (toastT > 0 && (toastT -= dt) <= 0) $('#toast').className = '';
  }
  view = new G.View($('#cv'), $('#mini')); const o = store.get(OPT); if (o) G.sfx.on = o.sound !== false; view.resize(); bind($('#cv')); let redraw = 0; G.art.onload = k => { if (/^(tiles|detail)\//.test(k)) { clearTimeout(redraw); redraw = setTimeout(() => { if (!document.body.classList.contains('title')) view.drawGround(sim); }, 60); } sig = waveSig = ''; }; title(); G.art.load(); requestAnimationFrame(frame);
  G.debug = { get sim() { return sim; }, view, ui };
})(globalThis.MS);
