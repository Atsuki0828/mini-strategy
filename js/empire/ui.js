/* 国家モードの操作と画面 */
(function (G) {
  const E = G.E, D = G.D, T = D.TILE, $ = s => document.querySelector(s), KEY = 'mini-strategy-empire', SLOT = n => KEY + '-s' + n, OPT = 'mini-strategy-opt', sum = G.World.sum;
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }, del(k) { try { localStorage.removeItem(k); } catch (e) { /* 保存できない環境 */ } } };
  let slot = 1, mapk = 'earth', size = 'm', wrapOn = false, civ = 0, regSel = null, w, view, bv, bt = null, speed = 1, paused = true, modal = null, arg = null, acc = 0, last = 0, hudT = 0, toastT = 0, sig = '', hold = false, tab = 'b', diff = 'normal', news = [], prompted = new Set(), terms = { regs: [], gold: 0 }, goal = 'land', lot = 20;
  const ui = { sel: -1, arm: 0 }, bu = { sel: new Set(), speed: 1, pause: false, prep: false, multi: false, sig: '' };
  /* 兵の数は名数で見せる（戦略の兵1 = E.MEN 名） */
  const men = v => Math.round(v * E.MEN);
  const me = () => w.s.nat[w.s.me], ico = (a, n = 64, c = '') => `<canvas width="${n}" height="${n}" class="${c}" data-art="${a}"></canvas>`, fmt = v => Math.abs(v) >= 10000 ? (v / 1000).toFixed(0) + 'k' : Math.floor(v), net = v => { const y = v / (w ? w.perStep() : 1), a = Math.abs(y); return (y >= 0 ? '+' : '−') + (a >= 1000 ? (a / 1000).toFixed(1) + 'k' : a >= 10 ? a.toFixed(0) : a.toFixed(1)); }, dur = n => w.yrs(n), durT = n => w.yrs(n, true);
  const cost = c => `<span class="gc">${Object.keys(c).filter(k => c[k]).map(k => `<span class="${(k === 'know' ? me().know : me().stock[k]) < c[k] ? 'no' : ''}" title="${k === 'know' ? '知識' : E.GOOD[k].name}">${ico('good|' + k, 32)}${c[k]}</span>`).join('')}</span>`;
  const toast = (s, bad) => { const t = $('#toast'); t.textContent = s; t.className = 'show' + (bad ? ' bad' : ''); toastT = 2.8; if (bad) G.sfx.play('bad'); };
  const say = (e, ok) => { if (e) toast(e, true); else if (ok) toast(ok); return !e; }, esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const meta = () => { const n = me(), y = w.year(); return { name: n.name, era: n.era, regs: w.regsOf[w.s.me].length, map: w.s.mapk === 'earth' ? '地球' : E.SIZE[w.s.size].name + 'の世界' + (w.s.wrap ? '（東西つながり）' : ''), year: y < 0 ? '前' + -y : '' + y, color: n.color }; };
  const save = () => { if (w && !w.s.over && !document.body.classList.contains('start')) return store.set(SLOT(slot), { ...w.save(), meta: meta() }); };
  /* 選んでいる部隊。師団なら先頭の分隊を指す */
  const arm = () => { const a = ui.arm ? w.arm(ui.arm) : null; if (a?.div) { const l = w.lead(a); ui.arm = l.id; return l; } return a; };
  /* 取り返しのつかない操作は2回押しで確かめる。対象（key）が変われば確認はやり直し */
  let sureKey = null, sureT = 0; const sure = (key, msg) => { if (sureKey !== key) { sureKey = key; clearTimeout(sureT); sureT = setTimeout(() => sureKey = null, 2600); toast(msg, true); return false; } sureKey = null; clearTimeout(sureT); return true; };

  // ---- 開始 ----
  function begin(o) { resetDesk(); X.reset(); Y.reset(); Z.reset(); reports = []; report = null; prompts.era=0; document.body.classList.add('loading'); modal = 'wait'; draw(); setTimeout(() => { w = new G.World(o); view.mode = 'pol'; view.build(w); news = []; prompted = new Set(); ui.sel = me().cap; regSel = null; const mc = $('#emini'), mh = Math.round(192 * w.map.H / w.map.W); mc.height = mh; ui.arm = 0; speed = 1; acc = 0; sig = ''; tab = 'b'; document.body.classList.remove('start', 'loading'); modal = null; draw(); hud(); panel(true); layout(); view.cam.z = view.w < 700 ? .85 : 1.15; const c = w.map.regs[me().cap]; view.look(c.x, c.y); paused = !!o.save; if (!o.save) { open('intro'); } prompts(); }, 40); }
  function pads() {
    const f = $('#foot'), side = f.offsetWidth < innerWidth * .7;
    // 大画面では地域と地図のパネルが両隅に分かれ、中央まで地図を使える。
    view.pad.bottom = side ? 0 : f.offsetHeight;
    view.pad.right = side ? f.offsetWidth : 0;
  }
  function layout() { view.pad.top = $('#etop').offsetHeight; pads(); view.resize(); if (bt) blayout(); }

  // ---- 常時表示 ----
  // 五つの時代を順に並べ、現在の時代を示す。
  function ages(current, color) {
    return '<ol class="ages">' + E.ERA.map((era, i) =>
      `<li ${current===i?'aria-current="step"':''}>${ico('city|'+i+'|'+color,128)}<span>${era.name}</span></li>`
    ).join('') + '</ol>';
  }
  function atlasKey() {
    const el = $('#legend');
    if (el.dataset.mode === view.mode) return;
    el.dataset.mode = view.mode;
    const rows = {
      pol: [], good: [['#777e82','未解禁']],
      calm: [['#4fa565','不満 18以下'],['#d8bb45','18超'],['#d9772e','40超'],['#c5301f','70超・反乱']],
      dip: [['#eac37d','自国'],['#3d82d0','友好国'],['#8c7aa8','休戦'],['#c5301f','交戦中'],
            ['#4fa565','好感'],['#9aa19a','中立'],['#cf7a35','反感']],
      trade: [['#ffd36e','交易路'],['#8fd0ff','通行料あり'],['#ff6a4a','断たれた道 ×'],['#3f9c94','通商相手'],['#a24b8c','禁輸中']]
    }[view.mode];
    el.hidden = !rows.length;
    el.innerHTML = rows.map(([c,t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('');
  }
  /* 上部には扱える物資をすべて出す。PCは2段（品数が増えると3段）、スマホは横に送る */
  const hudKeys = () => ['gold', 'know', ...E.GOODS.filter(k => k !== 'gold' && w.unlocked(w.s.me, k))];
  const offices = [['nation','国政'],['era','研究'],['dip','外交'],['market','市場'],['army','軍事']];
  const officeKeys = offices.map(([k]) => k);
  function banner(land, title, note='') {
    return `<div class="vista" data-land="${land}"><div><b>${title}</b>${note ? `<small>${note}</small>` : ''}</div></div>`;
  }
  function hud() {
    const n = me(), o = w.flow(w.s.me), y = w.year(), slow = w.slow(); const c = $('#crest'); if (c._k !== n.color) { c._k = n.color; c.dataset.art = 'crest|' + n.color; G.eart.paint(c); } $('#nn').textContent = w.nname(w.s.me); const yf = w.yearF(), mo = Math.floor(((yf % 1) + 1) % 1 * 12) + 1; $('#yr').textContent = `${y < 0 ? '紀元前' + -y : '西暦' + y}年${slow ? mo + '月・戦時' : ''}`; $('#age').textContent = E.ERA[n.era].name; $('#yr').classList.toggle('war', slow); $('#yr').dataset.tip = 'date';
    const admin = $('#admin');
    const load = w.admLoad(w.s.me), cap = w.admCap(w.s.me);
    admin.textContent = '統治力 ' + load.toFixed(1) + ' / ' + cap.toFixed(1);
    admin.classList.toggle('over',load>cap);
    atlasKey();
    const L = hudKeys();
    if ($('#eres').dataset.k !== L.join()) {
      $('#eres').dataset.k = L.join(); $('#eres').classList.toggle('many', L.length > 12);
      $('#eres').innerHTML = L.map((k, j) => `<button data-act="${k === 'know' ? 'sheet' : 'good'}" data-k="${k === 'know' ? 'era' : k}" data-tip="res:${k}" class="${j > 1 && (E.GOOD[k].group !== E.GOOD[L[j - 1]]?.group) ? 'first' : ''}" aria-label="${k === 'know' ? '知識' : E.GOOD[k].name}">${ico('good|' + k)}<b></b><small></small></button>`).join(''); G.eart.all($('#eres'));
    }
    L.forEach((k, i) => { const b = $('#eres').children[i], on = k === 'know' || w.unlocked(w.s.me, k), v = n.stock[k], q = o[k] || 0; b.children[1].textContent = k === 'know' ? Math.round((n.era < 4 ? w.eraState(w.s.me).p : w.eraShare(w.s.me, 4)) * 100) + '%' : on ? fmt(v) + (n.keep?.[k] ? '◆' : '') : '—'; b.children[2].textContent = on ? net(q) : ''; b.children[2].className = q < 0 || n.kf?.[k] ? 'neg' : ''; });
    $('#bp').textContent = paused ? '再開' : '一時停止'; $('#bp').classList.toggle('on', paused); $('#bp').setAttribute('aria-pressed',paused); $('#bs').textContent = speed + '倍'; $('#bs').title = '進行速度を切り替え'; $('#bs').classList.toggle('on', speed > 1);
    const tabs = offices, dot = { era: Object.keys(E.TECH).some(k => !n.tech[k] && !n.tech[w.rival(k)] && !w.policyLeft(w.s.me, k)), dip: w.s.offer.length, army: w.s.bat.some(b => mine(b)) };
    const ts = tabs.map(t => t[0] + (dot[t[0]] ? 1 : 0)).join();
    if ($('#tabs')._s !== ts) {
      $('#tabs')._s = ts;
      $('#tabs').innerHTML = tabs.map(([k,label],i) =>
        `<button data-act="sheet" data-k="${k}" class="${dot[k] ? 'dot' : ''}" aria-keyshortcuts="${i+1}">
          ${ico('insignia|' + k,96)}<span>${label}</span><kbd>${i+1}</kbd>
        </button>`).join('');
      G.eart.all($('#tabs'));
      updateOffices();
    }
    const wn = w.s.war.filter(x => x.a.includes(w.s.me) || x.d.includes(w.s.me)).length, ms = view.mode + w.s.offer.length + '|' + wn; if ($('#modes')._s !== ms) { $('#modes')._s = ms; $('#modes').innerHTML = [['pol', '領土'], ['dip', '関係'], ['good', '資源'], ['trade', '交易'], ['calm', '治安']].map(m => `<button data-act="mode" data-k="${m[0]}" aria-pressed="${view.mode===m[0]}" class="${view.mode === m[0] ? 'on' : ''}" >${m[1]}</button>`).join('') + (w.s.offer.length ? `<button class="call" data-act="sheet" data-k="offer">使者${w.s.offer.length}</button>` : '') + (wn ? `<button class="call" data-act="sheet" data-k="wars">戦争${wn}</button>` : ''); }
    const t = performance.now(); news = news.filter(x => t - x.at < 14000); const lim = view.w < 820 ? 2 : 4, l = news.slice(-lim), k = l.map(x => x.id).join(); if ($('#news')._s !== k) { $('#news')._s = k; $('#news').innerHTML = l.map(x => `<button data-act="jump" data-r="${x.r ?? -1}" class="${x.good ? 'good' : x.bad ? 'bad' : ''}">${esc(x.text)}</button>`).join(''); }
    view.drawMini(w, $('#emini'));
  }
  const mine = b => w.sides(b).flat().some(a => a.own === w.s.me);

  /* いま何をすればよいかを1つだけ示す */
  function advice() {
    const s = w.s, i = s.me, n = me(), R = w.regsOf[i]; const b = s.bat.find(mine); if (b) return ['戦闘', `${w.rname(b.r)}で交戦中です`, 'battle', b.id, '見る']; const rb = w.rebels(i)[0]; if (rb !== undefined) return ['反乱', `${w.rname(rb)}で反乱。部隊を送らないと${dur(s.reg[rb].reb)}で独立します`, 'jump', rb, '行く']; const tm = s.nat.findIndex((x, j) => j !== i && !x.dead && !w.friendly(i, j) && (x.hege || x.vote > 200 || x.expo.stage >= 2)); if (tm >= 0) return ['警戒', `${s.nat[tm].name}が勝利に近づいています`, 'nation', tm, '対策']; if (w.pending(i) >= 0) return ['文化', '国の進む道を選べます', 'sheet', 'culture', '選ぶ']; if (n.net.food < 0 && n.stock.food < 60) return ['食料', 'もうすぐ尽きます。畑に働き手を回すか、市場で買いましょう', 'regopen', n.cap, '区画へ']; if ((n.lux ?? 1) < .9 && s.t > 30) return ['娯楽品', '酒などが足りず、不満が増えて人口が伸びません。醸造所を建てるか市場で買いましょう', 'regopen', n.cap, '区画へ'];
    const open = r => s.reg[r].f.some(f => !f.b && E.FAC[f.k].out && f.w < E.FAC[f.k].slots), idle = R.find(r => !s.reg[r].gov && s.reg[r].occ < 0 && w.jobs(r) > w.busy(r) && (s.reg[r].fill === false || !open(r))); if (idle !== undefined) return ['働き手', `${w.rname(idle)}に手の空いた住民が${w.jobs(idle) - w.busy(idle)}人います${open(idle) ? '' : '。施設を建てると働けます'}`, 'regopen', idle, '区画へ'];
    const t = Object.keys(E.TECH).find(k => !n.tech[k] && !n.tech[w.rival(k)] && !w.policyLeft(i, k)); if (t) return ['国の方針', `「${E.TECH[t].name}」か「${E.TECH[w.rival(t)].name}」を選べます`, 'sheet', 'era', '見る'];
    if (w.over(i) > 2) return ['統治力', `領土に対して${w.over(i).toFixed(1)}不足。広げすぎると不満が高まります`, 'sheet', 'nation', '国'];
    if (w.over(i) < .5) for (const r of R) for (const a of w.map.regs[r].adj) if (s.reg[a.id].own < 0 && !s.reg[a.id].set && w.cross(i, a) && w.has(i, w.settleCost(i, a.id))) return ['入植', `隣の${w.rname(a.id)}に入植できます`, 'jump', a.id, '行く'];
    if (w.inWar(i)) return ['戦争', '部隊を選び、敵の地域をタップして進軍します', 'sheet', 'wars', '戦況']; if (R.length < 3) return ['拡張', '食料と木をためて、隣の未開地に入植しましょう', null]; const nx = E.ERA[n.era + 1]; return nx ? ['目標', (st => `${nx.name}まで研究 ${st.all}/${st.need}${(f => f ? `。${E.STUDY.FIELD[f].name}が遅れています` : '')(Object.keys(st.f).filter(f => st.f[f][0] < st.f[f][1]).sort((a, b) => st.f[a][0] / st.f[a][1] - st.f[b][0] / st.f[b][1])[0])}`)(w.eraState(i)), 'sheet', 'era', '見る'] : ['目標', `覇権・${E.PROJECT.name}・${E.COUNCIL.name}のどれかで勝利`, 'sheet', 'nation', '国'];
  }
  function psig() { const a = arm(), g = ui.sel >= 0 ? w.s.reg[ui.sel] : null, n = me(), st = E.GOODS.map(k => n.stock[k] / 6 | 0).join(); if (a) return 'a' + [a.id, a.norein ? 1 : 0, w.gar(a.r) | 0, w.depth(a), a.div, w.division(a.div)?.name, w.loose(i0(), a.r).length, w.mates(a).map(x => E.ROLES.map(k => men(x.u[k]))), a.bat, a.path.length, a.path[0], a.r, a.mor * 10 | 0, w.at(a.r).length, w.s.reg[a.r].siege?.p * 20 | 0]; if (g) return 'r' + [ui.sel, g.own, g.occ, g.pop | 0, g.ctl * 20 | 0, g.f.map(f => f.k + f.w + (f.b > 0 ? 'b' : '')).join(''), g.gov, w.jobs(ui.sel), g.rq.length, g.set?.left | 0, Math.round(g.un), g.reb, tab, st, w.at(ui.sel).length, g.siege?.p * 20 | 0]; return 'n' + advice().join(); }
  function panel(force) {
    if (!w || bt) return; const k = psig(); if (!force && (k === sig || hold)) return; const old = $('#epanel .row'), sx = old && k.split(',')[0] === sig.split(',')[0] ? old.scrollLeft : 0; sig = k; const i = w.s.me, n = me(), a = arm(); let h = '';
    const x = '<button data-act="close" aria-label="閉じる">閉じる</button>';
    if (a && a.own === i && a.div) h = DV.panel(a, x);
    else if (a && a.own === i) {
      const role = E.ROLES.reduce((b, r) => a.u[r] > a.u[b] ? r : b, 'inf'), g = w.s.reg[a.r], foe = w.ctrl(a.r) >= 0 && w.hos[i][w.ctrl(a.r)], more = w.at(a.r).filter(o => o.own === i && !o.bat && o.corps===a.corps && !o.div).length > 1, party = w.loose(i, a.r).length;
      h = `<div class="ph">${ico(`unit|${role}|${w.unitEra(a, role)}|${n.color}`, 96)}<div><b>${squadLabel(a)}　${men(sum(a.u))}名</b><p>${E.ROLES.filter(r => men(a.u[r])).map(r => `${w.unitName(a, r)}<strong>${men(a.u[r])}</strong>`).join('・')}</p><p><span data-tip="mor">士気 ${Math.round(a.mor * 100)}%</span>・<span data-tip="sup:${a.id}" class="${w.depth(a)>1?'ng':'ok'}">補給距離 ${w.depth(a)}地域${w.lost(a) ? `・補充待ち${men(w.lost(a))}名` : ''}</span>${w.digLevel(i) && !a.bat && !a.path.length && a.dig ? `・<span data-tip="dig">${['', '塹壕', '塹壕と鉄条網', '塹壕・鉄条網・対戦車壕'][w.digLevel(i)]} ${Math.round(a.dig * 100)}%</span>` : ''}・${a.bat ? '交戦中' : a.path.length ? `${w.rname(a.path.at(-1))}へ行軍中` : foe ? (si => `<span data-tip="gar:${a.r}" class="${si.ok ? '' : 'ng'}">${si.ok ? `包囲${Math.round(si.p * 100)}%・守備隊${men(si.gar)}名・約${durT(si.eta)}で落ちる` : `守備隊${men(si.gar)}名に対して兵が足りず包囲が進みません`}</span>`)(w.siegeInfo(a.r)) : '<strong>行き先の地域をタップ</strong>'}</p></div>${x}</div><div class="acts">${a.bat ? `<button class="main" data-act="battle" data-k="${a.bat}">戦況を見る</button><button class="warn" data-act="flee">退却</button>` : `${foe && !a.path.length ? `<button class="main" data-act="assault" data-tip="txt:守備隊と正面から戦います。勝てばすぐ占領でき、負けても守備隊は減ります">強襲する<small>勝率約${Math.round(w.assaultOdds(i, a.r) * 100)}%</small></button>` : ''}${a.path.length ? '<button data-act="halt">止まる</button>' : ''}<button data-act="mdept" data-id="${a.id}" data-k="gear">装備</button>${party > 1 && !a.path.length ? `<button data-act="divopen" data-k="r${a.r}" data-tip="txt:兵科の違う分隊を束ねて、1つの部隊として動かします">師団を編成</button>` : ''}<button data-act="merge" ${more ? '' : 'disabled'}>まとめる</button><button data-act="split" ${sum(a.u) >= .2 - 1e-9 ? '' : 'disabled'}>分ける</button><button data-act="rein" aria-pressed="${!a.norein}" data-tip="txt:オンの間、兵営を持つ国の部隊は自国の領土で止まると、資源を払って減った兵を補充します">補充${a.norein ? 'オフ' : 'オン'}</button><button class="warn" data-act="disband">解散</button>`}</div>`;
    } else if (a) { const o = a.own < 0 ? null : w.s.nat[a.own]; h = `<div class="ph">${ico(`unit|inf|${w.unitEra(a, 'inf')}|${o ? o.color : '#8a7a5c'}`, 96)}<div><b>${o ? w.nname(a.own) : '土着の民'}の部隊 約${men(sum(a.u))}名</b><p>${E.ROLES.filter(r => men(a.u[r])).map(r => `${w.unitName(a, r)}${men(a.u[r])}`).join('・')}</p></div>${x}</div>`; }
    else if (ui.sel >= 0) {
      const r = ui.sel, g = w.s.reg[r], m = w.map.regs[r], L = E.LAND[m.land], kn = w.unlocked(i, m.good), head = (ic, extra = '') => `<div class="ph">${ic}<div><b>${m.name}</b><p>${L.name}・特産 <strong>${kn ? E.GOOD[m.good].name : '未知の資源'}</strong>${g.own >= 0 ? `・人口${g.pop.toFixed(1)}/${w.popCap(r).toFixed(0)}` : ''}</p>${extra}</div>${x}</div>`;
      if (g.own < 0) { const c = w.settleCost(i, r); h = head(ico('good|' + (kn ? m.good : 'know'), 96), `<p>${g.set ? `${w.s.nat[g.set.by].name}が入植中（残り${dur(g.set.left)}）` : g.wild ? `土着の民がいます（約${men(g.wild + Math.floor(g.wild / 2))}名）。入植は穏やか、征服は速いが不満が残ります` : '空いた土地です。兵だけでは領土になりません'}</p>`) + `<div class="acts"><button class="main" data-act="settle" ${g.set ? 'disabled' : ''}>入植する ${cost(c)}</button>${g.wild ? '<button data-act="sheet" data-k="army">兵を送る</button>' : ''}</div>${w.over(i) + 1 > .01 && w.admLoad(i) + 1 > w.admCap(i) ? '<p class="tip ng" style="min-height:0;margin-top:6px">統治力が足りなくなり、全土の不満が高まります</p>' : ''}`; }
      else if (g.own !== i) { const o = w.s.nat[g.own], foe = w.hos[i][w.ctrl(r)]; h = head(ico('city|' + o.era + '|' + o.color, 96), `<p>${w.nname(g.own)}領${g.occ >= 0 ? `（${w.s.nat[g.occ].name}が占領中）` : ''}${w.count(r, 'fort') ? '・砦' + w.count(r, 'fort') : ''}・${foe ? `<strong>敵国</strong>・<span data-tip="gar:${r}">守備隊 ${men(w.gar(r))}名${g.siege ? `（包囲${Math.round(w.siegeInfo(r).p * 100)}%）` : ''}</span>` : w.relWord(n.rel[g.own])}</p>`) + `<div class="acts"><button class="main" data-act="nation" data-k="${g.own}">${o.name}と外交する</button></div>`; }
      else {
        const p = w.output(r), al = w.at(r).filter(a => a.own === i);
        const cap = n.cap === r, gv = cap ? '首都' : g.gov ? '代官・' + E.GOV[g.gov] : '直轄地';
        const idle = w.jobs(r) - w.busy(r), bl = g.f.filter(f => f.b).length;
        const yields = Object.keys(p).sort((a,b) => p[b]-p[a]).filter(k => k !== 'know' && p[k] > .08).slice(0,4);
        const status = g.occ >= 0 ? w.s.nat[g.occ].name + 'が占領中' :
          g.siege ? `包囲 ${Math.round(w.siegeInfo(r).p * 100)}%・守備隊 ${men(w.gar(r))}名` :
          g.reb ? `反乱中（残り${dur(g.reb)}）` : '';
        h = `<div class="province">
          <div class="ph">${ico('crest|' + n.color, 128)}
            <div><b>${m.name}</b> <small>${gv}</small>
              <p>${L.name}　特産　<strong>${kn ? E.GOOD[m.good].name : '未知の資源'}</strong>${m.well && w.unlocked(i, m.well) ? `・<strong>${E.GOOD[m.well].name}</strong>` : ''}</p>
              <div class="yield">年産 ${yields.map(k => `<span title="${E.GOOD[k].name}">${ico('good|'+k,40)}${net(p[k])}</span>`).join('') || '—'}</div>
            </div>
          </div>
          <div class="ledger">
            <span>人口<b>${g.pop.toFixed(1)}/${w.popCap(r).toFixed(0)}</b></span>
            <span>働き手<b class="${idle > 0 && !g.gov ? 'ng' : ''}">${w.busy(r)}/${w.jobs(r)}</b></span>
            <span>施設<b>${g.f.length-bl}${bl ? '（建設中'+bl+'）' : ''}</b></span>
            <span data-tip="gar:${r}">守備隊<b>${men(w.gar(r))}名</b></span>
            <span data-tip="ctl:${r}">統治<b>${Math.round(g.ctl*100)}%</b></span>
            <span data-tip="eff:${r}">効率<b>${Math.round(w.eff(r)*100)}%</b></span>
            <span data-tip="un:${r}">不満<b class="${g.un > E.REBEL.at ? 'ng' : ''}">${Math.round(g.un)}</b><span class="mood"><i style="width:${Math.min(100,g.un)}%"></i></span></span>
          </div>
          ${g.occ < 0 ? `<div class="mini2">
            <button class="main" data-act="regopen" data-k="${r}">区画を開く</button>
            <button data-act="ptab" data-k="${tab === 'u' ? 'b' : 'u'}" aria-pressed="${tab==='u'}" class="${tab === 'u' ? 'on' : ''}">徴兵${g.rq.length ? '（待ち'+g.rq.length+'）' : ''}</button>
            ${al.slice(0,1).map(a => `<button data-act="pickarm" data-k="${a.id}">部隊　${men(w.mates(a).reduce((v, x) => v + sum(x.u), 0))}名</button>`).join('')}
          </div>` : ''}
          ${x}
        </div>`;
        if (status || (n.lux ?? 1) < .9) h += `<div class="ng" data-tip="gar:${r}">${status}　${(n.lux ?? 1) < .9 ? '娯楽品不足' : ''}</div>`;
        if (g.occ < 0) {

          if (tab === 'u') h += w.count(r, 'camp') ? `<div class="row">${E.ROLES.map(k => { const u = E.ROLE[k], ok = w.gen(i, k) >= 0, ge = Math.max(u.era || 0, w.gen(i, k)); return `<button class="card ${ok ? '' : 'off'}" data-act="recruit" data-k="${k}" data-tip="unit:${k}">${ico(`unit|${k}|${ge}|${n.color}`, 96, 'p')}<span>${u.names[ge]}</span>${ok ? cost(w.unitCost(i, k)) : '<span class="gc">研究が必要</span>'}</button>`; }).join('')}</div>${g.rq.length ? `<div class="rqline"><span>訓練待ち（押すと取り消し）</span>${g.rq.map((k, j) => `<button data-act="untrain" data-r="${r}" data-k="${j}" aria-label="${E.CORPS[k]?.name || w.baseName(i, k)}の訓練を取り消す">${E.CORPS[k]?.name || w.baseName(i, k)} ×</button>`).join('')}</div>` : ''}${DV.dest(r)}` : '<p class="tip">徴兵するには、区画に兵営を建てます。</p>';
        }
      }
    } else { const v = advice(); h = `<div class="tip"><b>${v[0]}</b><span>${v[1]}</span>${v[2] ? `<button class="main" data-act="${v[2]}" data-k="${v[3]}" data-r="${v[3]}">${v[4]}</button>` : ''}</div>`; }
    const el = $('#epanel'), ph = el.offsetHeight;
    const region = ui.sel >= 0 && !a ? w.map.regs[ui.sel] : null;
    el.dataset.land = region?.land || '';
    el.innerHTML = h; G.eart.all(el); el.querySelectorAll('[data-fac]').forEach(c => { const q = G.eart.fac(c.dataset.fac); if (q) c.getContext('2d').drawImage(q, 0, 0, c.width, c.height); }); const q = el.querySelector('.row'); if (q) q.scrollLeft = sx; if (el.offsetHeight !== ph) { pads(); view.clamp(); }
  }

  // ---- 画面を重ねて出す ----
  const back = (t, b = '戻る') => {
    const icon = {wars:'army',div:'army',overwrite:'dip',setup:'compass',resume:'era',help:'know',menu:'menu',reg:'compass',nat1:'dip',offer:'dip',hudpick:'market',good:'market',warend:'army',chron:'era',event:'era'}[modal] || modal;
    return `<div class="head">${ico('insignia|'+icon,96)}<h2>${t}</h2><button data-act="shut" aria-label="${b}" title="${b}">${b}</button></div>`;
  };
  const saves = () => Array.from({ length:E.SAVE_SLOTS }, (_, k) => store.get(SLOT(k+1)));
  const playable = v => v?.v >= E.OLDEST && v.v <= E.VERSION && !!v.meta && !!v.state;
  function saveLabel(v) {
    if (!playable(v)) return v ? '旧版の記録（読み込み不可）' : '空き';
    const m = v.meta;
    return `<b>${m.name}</b> <small>${m.map}・${E.ERA[m.era].name}・${m.regs}地域・${m.year}年</small>`;
  }

  // 地球マップと同じ陸地マスク、緯度・経度から首都の位置を示す。
  let baseChart;
  function drawOrigin(canvas) {
    const M = G.EARTH_MASK, ctx = canvas.getContext('2d');
    if (!baseChart) {
      baseChart = document.createElement('canvas');
      baseChart.width = M.w;
      baseChart.height = M.h;
      const b = baseChart.getContext('2d'), bits = atob(M.data);
      const land = i => (bits.charCodeAt(i >> 3) >> (i & 7)) & 1;
      const img = b.createImageData(M.w, M.h);
      for (let i = 0; i < M.w * M.h; i++) {
        const coast = land(i-1) + land(i+1) + land(i-M.w) + land(i+M.w);
        const rgb = land(i) ? (coast < 4 ? [247,221,159] : [198,167,112])
                            : (coast ? [13,33,36] : [35,70,74]);
        const shade = Math.sin(i * i * .113) * 10;
        for (let j=0; j<3; j++) img.data[i*4+j] = rgb[j]+shade;
        img.data[i*4+3] = 255;
      }
      b.putImageData(img,0,0);
      b.strokeStyle = '#f7de9c45';
      b.beginPath();
      for (let x=0; x<M.w; x+=M.w/12) { b.moveTo(x,0); b.lineTo(x,M.h); }
      for (let y=0; y<M.h; y+=M.h/6) { b.moveTo(0,y); b.lineTo(M.w,y); }
      b.stroke();
    }
    ctx.drawImage(baseChart,0,0);
    const c = G.EARTH.civs[civ], [,lon,lat] = G.EARTH.regions.find(r => r[0] === c.cap);
    const pos = (v, range) => (v-range[0])/(range[1]-range[0]);
    ctx.translate(pos(lon,M.lon)*M.w, pos(lat,M.lat)*M.h);
    ctx.strokeStyle = '#4d1a14';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0,0,21,0,2*Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0,0,12,0,2*Math.PI);
    ctx.fillStyle = '#b9311b';
    ctx.fill();
    ctx.strokeStyle = '#fff3c8';
    ctx.stroke();
  }

  // 兵営と分隊。選択中の編成案は確定するまでセーブに書き込まない。
  let desk;
  const resetDesk = (id=0, page='roster') => { desk = {id,page,pick:{},batch:1,draft:''}; };
  resetDesk();
  const gearArt = k => {
    // 1つずつの絵（assets/empire/gear/）があればそれを使う。開いた画面の分だけ読み込まれる
    const own='gear/g'+String(Object.keys(E.GEAR).indexOf(k)+1).padStart(3,'0');
    if ((G.EMPIRE_ART||[]).includes(own)) return `<i class="weapon own" aria-hidden="true" style="background-image:url(assets/empire/${own}.png)"></i>`;
    const g=E.GEAR[k], matched=E.GEAR_ART.indexOf(k);
    const i=matched>=0?matched:g.slot===2?(g.ammo?10:2):g.slot===1?(g.role==='cav'?8:g.era>=2?7:3):
      g.firearm?9:({inf:0,rng:4,cav:5,sie:6})[g.role];
    return `<i class="weapon" aria-hidden="true" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*50}%"></i>`;
  };
  const gearText = g => [['atk','攻撃'],['hp','耐久'],['guard','正面防御'],['speed','速度'],['range','射程'],['ammo','弾数'],['shock','突撃'],['siege','対砦']]
    .filter(([k])=>g[k]).map(([k,v]) => v + (g[k]>0?'+':'') + (['range','ammo'].includes(k) ? g[k] : Math.round(100*g[k])+'%')).join('　');
  const squadLabel = a => esc(w.squadName(a));
  const gearLabel = a => Object.entries(a.kit||{}).map(([k,v])=>E.GEAR[k].name+' ×'+v).join('・') || '標準装備';
  const gearState = a => a.bat?'交戦中':a.path.length?'行軍中':a.flee>0?'退却中':w.besieged(a.r)?'包囲下':'待機中';
  const squadRole = a => E.ROLES.reduce((p,k)=>a.u[p]>=a.u[k]?p:k);
  const annual = v => (v/w.perStep()).toFixed(2);
  const squadIcon = a => ico(`unit|${squadRole(a)}|${w.unitEra(a,squadRole(a))}|${me().color}`,96);
  const tally = obj => Object.values(obj || {}).reduce((a,b) => a+b,0);
  const splitSize = () => tally(desk.pick);
  function drillButtons() {
    return `<div class="manoeuvre">
      <div>${ico('insignia|army',96)}<div><b>野戦演習</b><small>損耗・費用なし。陣形と兵種の相性を試せます。</small></div></div>
      <button data-act="drill" data-k="own">自軍で演習</button><button class="main" data-act="drill" data-k="sample">中世の模擬戦</button>
    </div>`;
  }
  const skillHints={
    medic:'戦場で近くの味方を支える',supply:'戦場で近くの味方を支える',
    engineer:'包囲で砦を効率よく削る',morale:'戦場で近くの味方を支える',
    spear:'長柄の武器で戦う',shield:'盾で正面の攻撃を受ける',
    forest:'軽装の兵。森では撃たれにくい',hill:'軽装の兵。丘の上は射撃に有利',
    recon:'身軽で足が速い',scout:'身軽で足が速い',ram:'砦や本拠地を攻める兵器',
    shock:'白兵で押し込む兵',beast:'大きく打たれ強い',
    lancer:'助走をつけた突撃で威力上昇',anti:'騎兵や装甲に強い武器を持つ',
    rapid:'短い射撃間隔',sniper:'射程は長いが再装填に時間が必要',
    recruit:'訓練が速く低コスト。長期の白兵戦は苦手'
  };
  const filters=(kit=false)=>`<div class="filters">
    <input type="search" id="seek" placeholder="${kit?'装備名・効果':'兵名・文明・特性'}で検索" aria-label="検索" value="${esc(desk.seek||'')}">
    <select id="roleFilter" aria-label="兵種"><option value="">全兵種</option>${E.ROLES.map(k=>`<option value="${k}" ${desk.role===k?'selected':''}>${E.ROLE[k].name}</option>`).join('')}</select>
    <select id="typeFilter" aria-label="表示条件">${(kit?['すべて','武器','防具','携行品','在庫あり']:['今の主力','研究ずみ','自国固有','兵科図鑑（すべて）','いま訓練できる']).map((v,j)=>`<option value="${j}" ${desk.cat===j?'selected':''}>${v}</option>`).join('')}</select>
    <small id="matches" aria-live="polite"></small></div>`;
  function filterRows(reset=false) {
    if (!$('#seek')) return;
    desk.seek=$('#seek').value; desk.role=$('#roleFilter').value; desk.cat=+$('#typeFilter').value;
    const term=desk.seek.trim().toLowerCase(), n=me(), cat=desk.cat, main=new Set(w.mainCorps(w.s.me));
    let count=0;
    for(const el of document.querySelectorAll('.arsenal [data-entry]')) {
      const key=el.dataset.entry, kit=desk.page!=='troops', g=kit?E.GEAR[key]:E.CORPS[key];
      const mine=g.civ===n.name && w.s.mapk==='earth';
      const valid=kit?(!cat || (cat===4?n.depot[key]>0:g.slot===cat-1)):
        [main.has(key),w.corpsOpen(w.s.me,key)&&(!g.civ||mine),mine,true,!el.querySelector('button').disabled][cat];
      const show=valid&&(!desk.role||desk.role===g.role)&&(!term||el.textContent.toLowerCase().includes(term));
      el.hidden=!show;
      if(show) count++;
    }
    $('#matches').textContent=count?count+'件':'該当なし';
    if(reset) $('#modal .equipment-list').scrollTop=0;
  }
  for(const event of ['input','change']) document.addEventListener(event,e=>{
    if (e.target.closest('.filters')) filterRows(true);
  });
  function troops(i,n) {
    const bases=w.regsOf[i].filter(r=>w.count(r,'camp') && w.ctrl(r)===i && !w.besieged(r));
    if(!bases.includes(desk.base)) desk.base=bases.includes(ui.sel)?ui.sel:bases[0];
    const r=desk.base, g=w.s.reg[r], local=w.s.mapk==='earth';
    const units=Object.values(E.CORPS).sort((a,b)=>E.STUDY.NODE[b.node].year-E.STUDY.NODE[a.node].year || Number(b.civ===n.name)-Number(a.civ===n.name));
    return `<div class="mcolumns smith">
    <section>${filters()}<div class="equipment-list troops">
    ${units.map(u=>{
      const reason=w.specialistError(i,r,u.key), locked=!w.corpsOpen(i,u.key) || u.civ && (!local||u.civ!==n.name);
      const art=ico(`unit|${u.role}|${u.era}|${n.color}`);
      return `<article data-entry="${u.key}" class="corps ${locked?'future-unit':''}">
        <div>${art}<small>${E.ROLE[u.role].name}</small></div>
        <div><b>${u.name}</b> ${u.civ?`<strong>${u.civ}固有・${u.doctrine.name}</strong>`:''} <small>${E.ERA[u.era].name}・${E.STUDY.NODE[u.node].name}</small>
        <div class="counter">${u.trait}　有利　${E.ROLE[u.beats].name}　<span>${u.range>=55?'射程':'間合い'} ${u.range}</span></div>
        <small>攻撃 ${Math.round(u.atk*100)}%　耐久 ${Math.round(u.hp*100)}%　移動 ${Math.round(u.speed*100)}%${u.reload!==1?'　攻撃間隔 '+Math.round(100*u.reload)+'%':''}</small>
        ${u.doctrine.terrain?`<small class="trait">${u.doctrine.terrain==='hill'?'丘':'森'}から攻撃すると威力が35%上昇</small>`:u.doctrine.siege?'<small class="trait">建物と包囲への威力が35%上昇</small>':''}
        ${skillHints[u.type]?`<small class="trait">${skillHints[u.type]}</small>`:''}
        <div>${cost(w.specialistCost(i,u.key))}　<small>俸給 金${annual(u.fee*w.m(i,'upkeep'))}/年</small></div></div>
        <div><button class="main" data-act="enlist" data-k="${u.key}" ${reason?'disabled':''}>訓練</button>
        <small>${reason || '標準 '+dur(w.trainTime(i,u.key))}</small></div>
      </article>`;
    }).join('')}</div></section>
    <aside><h3>訓練する兵営</h3>
    ${g?`${DV.dest(r)}<select id="base" aria-label="兵営を選択">${bases.map(v=>`<option value="${v}" ${r===v?'selected':''}>${w.rname(v)}　人口 ${w.s.reg[v].pop.toFixed(1)}</option>`).join('')}</select>
    <h3>訓練待ち　${g.rq.length} / 6</h3>
    ${g.rq.map((k,j)=>`<div class="equipment-row">${E.CORPS[k]?.name||w.baseName(i,k)} <small>${j?'待機中':'訓練中'}</small><button data-act="untrain" data-r="${r}" data-k="${j}" aria-label="${E.CORPS[k]?.name||w.baseName(i,k)}の訓練を取り消す">取消</button></div>`).join('')||'<small>待ちなし</small>'}
    ${g.rq.length?'<button class="main" data-act="mresume">地図で訓練を進める</button>':''}`:'<p>自領の区画に兵営を建てましょう。</p>'}
    <p>1回につき兵10名、人口を0.25消費。弓・長弓・投石は習得に時間がかかり、熟練度で命中が大きく変わります。弩と銃は短い訓練で扱えます。完成後は同じ兵科の待機分隊に合流します。専門兵は時代が進んでも兵科を保ちます。</p>
    <p>能力は同時代の基本兵種を100%とした補正です。有利な相手への1.5倍は自動戦闘の計算で、指揮する戦いでは実際の武器と防具で決まります。</p>
    <button data-act="toCamp">通常兵の徴兵へ</button>
    </aside></div>`;
  }
  document.addEventListener('change',e=>{
    if(e.target.id==='base'){desk.base=+e.target.value;draw();}
  });


  function armyOffice() {
    const i=w.s.me, n=me(), bill=w.armyBill(i);
    const l=w.s.arm.filter(a=>a.own===i && !a.gar);
    let a=l.find(x=>x.id===desk.id) || l.find(x=>x.id===ui.arm) || l[0];
    if (a && (a.id!==desk.id || E.ROLES.some(k=>desk.pick[k]>a.u[k]) || splitSize()>=sum(a.u))) resetDesk(a.id,desk.page);
    const menu=[['roster','部隊'],['troops','徴兵'],['gear','装備']];
    const active=desk.page;
    return `${back('軍事','閉じる')}<section class="arsenal">
      <div class="strength-line"><strong>${ico('crest|'+n.color)} ${w.nname(i)}</strong><span>兵力 <b>${men(w.army(i))} / ${men(w.cap(i))}名</b></span>
      <span>${ico('good|gold')} ${fmt(n.stock.gold)} <small>軍費 −${annual(bill.gold)}/年</small></span>
      <span>${ico('good|food')} ${fmt(n.stock.food)} <small>兵糧 −${annual(bill.food)}/年</small></span></div>
      <nav class="folio">${menu.map(([k,name])=>`<button data-act="mdept" data-k="${k}" aria-pressed="${active===k||k==='gear'&&active==='forge'||k==='roster'&&active==='cost'}">${name}${k==='forge' && n.forge.length?' · '+n.forge.length:''}</button>`).join('')}</nav>
      ${n.unpaid>.1?`<div class="ng">給料の${Math.round(n.unpaid*100)}%が未払いです。士気と装備の効果が下がっています。</div>`:''}
      ${active==='troops'?troops(i,n):active==='forge'?foundry(i,n):active==='cost'?expenses(i,l,bill):a?roster(i,n,l,a):
      '<p>首都などの兵営で徴兵すると分隊を編成できます。</p><button data-act="toCamp">兵営のある地域へ</button>'}
      ${active==='roster'?drillButtons():''}</section>`;
  }
  function roster(i,n,l,a) {
    const bill=w.armyBill(i,a);
    const rows=DV.rows(l,o=>`<button class="roll" data-act="mselect" data-k="${o.id}" aria-pressed="${o===a}">
      ${squadIcon(o)}<span><b>${squadLabel(o)}</b><small>${w.rname(o.r)}　${gearState(o)}</small></span><strong>${men(sum(o.u))}名</strong>
    </button>`);
    return `<div class="mcolumns">
      <aside><h3>分隊一覧　${l.length}</h3><div class="muster">${rows}</div>
        <button data-act="toCamp">徴兵する</button></aside>
      <section>${banner(w.map.regs[a.r].land,squadLabel(a),
        `${w.rname(a.r)}　士気 ${Math.round(100*a.mor)}%　熟練度 ${(1+(a.xp||0)).toFixed(1)} / ${1+E.SUPPLY.maxXP}　年間軍費 ${annual(bill.gold)}`)}
        ${desk.page==='gear'?equipList(i,a):formationPane(i,n,a)}
      </section></div>`;
  }
  function formationPane(i,n,a) {
    const size=Math.round(sum(a.u)*10)/10, active=!a.bat&&!a.path.length&&!(a.flee>0), amount=splitSize();
    const name=`<input id="armyName" value="${esc(desk.draft)}" aria-label="分隊名" maxlength="12" placeholder="分隊名（12文字まで）">`;
    return `<div class="equipment-row"><span>${gearLabel(a)}</span><button data-act="mdept" data-k="gear">装備を変更</button><button data-act="mdept" data-k="cost">軍費</button><button data-act="goarm" data-k="${a.id}">地図へ</button></div>${DV.belong(a)}
      <h3>新しい分隊を作る</h3>
      <div class="roster-line subtitles"><span>兵種</span><span>元の分隊に残す</span><span>新しい分隊へ</span></div>
      ${E.ROLES.filter(k=>a.u[k]>0).map(k=>`<div class="roster-line"><span>${ico(`unit|${k}|${w.unitEra(a,k)}|${n.color}`)}${w.unitName(a,k)}</span>
        <b>${men(a.u[k]-(desk.pick[k]||0))}</b>
        <span>${[-1,1].map(v=>`<button data-act="mcount" data-k="${k}" data-q="${v}" aria-label="${E.ROLE[k].name}を${v>0?'増やす':'減らす'}" ${!active || (v<0?!(desk.pick[k]>0):amount+1>=size-1e-6 || (desk.pick[k]||0)+1>a.u[k]+1e-6)?'disabled':''}>${v>0?'＋':'−'}</button>`).join(`<b>${men(desk.pick[k]||0)}</b>`)}</span></div>`).join('')}
      <div class="naming">${name}<button data-act="mrename">現在の隊を改名</button>
        <button class="main" data-act="mdetach" ${active && amount>0 && amount<size?'':'disabled'}>${amount?men(amount)+'名で編成':'兵数を選択'}</button></div>
      <small>${!active?'行軍・退却・戦闘が終わると編成できます。':size<2?'兵が20名以上の分隊で編成できます。':
        '10名ずつ兵数を選び、任意で隊名を入力します。装備は元の隊を優先し、余りは新しい隊へ移ります。'}</small><small class="insight">勝利で熟練度が上がります（1〜7）。7は1の約1.5倍の兵に相当します。補充兵が入ると平均は下がります。</small>`;
  }
  function equipList(i,a) {
    const n=me(), err=w.readyError(i,a);
    const keys=Object.keys(E.GEAR).filter(k=>a.u[E.GEAR[k].role] && (w.gearOpen(i,k) && E.GEAR[k].era>=n.era-1 || n.depot[k]>0 || a.kit?.[k]))
      .sort((x,y)=>Number(!!(a.kit?.[y]||n.depot[y]))-Number(!!(a.kit?.[x]||n.depot[x])));
    return `<div class="equipment-row"><span>自動支給は${n.autoKit===false?'オフ':'オン'}${n.kitHold&&n.autoKit!==false?'（金に余裕がないため生産を休止中）':''}</span><button data-act="autokit" aria-pressed="${n.autoKit!==false}">自動支給を${n.autoKit===false?'オン':'オフ'}に</button><button data-act="mdept" data-k="forge">兵器工房へ</button></div>
      <div class="stds">${E.ROLES.filter(k=>a.u[k]>0).map(k=>`<div><b>${E.ROLE[k].name}</b>${[0,1,2].map(s=>{const g=w.wants(i,a,k,s),man=a.std?.[k+s],have=g?Math.floor(a.kit?.[g]||0):0,all=Math.floor(a.u[k]);return `<span>${E.SLOTS[s]}　<strong>${g?E.GEAR[g].name:'—'}</strong>${g?` ${men(Math.min(have,all))}/${men(all)}`:''}${man?'<em>手動</em>':''}</span>`;}).join('')}</div>`).join('')}${a.std?'<button data-act="stdreset">標準装備に戻す</button>':''}</div>
      <div class="loadout">${E.ROLES.filter(k=>a.u[k]>0).map(k=>{
        const x=w.gearStats(a,k);
        return `<span><b>${E.ROLE[k].name} ${men(a.u[k])}名</b>　攻撃 +${Math.round(x.atk*100)}%　耐久 +${Math.round(x.hp*100)}%${x.ammo?'　弾薬 +'+Math.round(x.ammo):''}${x.range?'　射程 +'+Math.round(x.range):''}</span>`;
      }).join('')}</div>
      ${err?`<p class="ng">${err}</p>`:''}${filters(true)}<div class="equipment-list">
      ${keys.map(k=>{
        const g=E.GEAR[k], issued=a.kit?.[k]||0, free=w.vacant(a,k), stored=n.depot[k]||0, qty=Math.min(stored,free);
        return `<div data-entry="${k}" class="equipment-item">${gearArt(k)}<div><b>${g.name}</b>　<small>${E.ROLE[g.role].name}　${E.SLOTS[g.slot]}</small>
          <small>${gearText(g)}　金 ${annual(g.fee)}/年${(t=>t?`　<b class="${/だけ/.test(t)?"ng":"ok"}">${t}</b>`:"")(G.Battle.useOf(a.corps,g.role,w.unitEra(a,g.role),k))}</small>
          <small>在庫 ${men(stored)}人分　支給 ${men(issued)}人分　空き ${men(free)}人分</small></div>
          <button data-act="missue" data-k="${k}" data-q="-1" ${err||!issued?'disabled':''}>返却</button>
          <button data-act="missue" class="main" data-k="${k}" data-q="1" ${err||!free&&a.std?.[g.role+g.slot]===k||!stored&&!w.gearOpen(i,k)?'disabled':''}>${a.std?.[g.role+g.slot]===k?'支給中':'この装備にする'}</button></div>`;
      }).join('')}</div><small>「この装備にする」を選ぶと、この分隊は以後その装備を自動で補充します。在庫がなければ工房に発注します。鹵獲した装備は時代が新しくても使えます。効果は配備率に応じて兵種ごとに計算します。戦死した兵の装備は失われます。</small>`;
  }
  function foundry(i,n) {
    const speed=w.forgeRate(i), first=n.forge[0], count=desk.batch;
    const keys=Object.keys(E.GEAR).sort((a,b)=>E.GEAR[b].era-E.GEAR[a].era);
    return `<div class="mcolumns smith">
      <section><div class="equipment-row"><b>生産できる装備</b><span>発注数（1点＝10人分）</span>
        ${[1,3,5].map(q=>`<button data-act="mbatch" data-k="${q}" aria-pressed="${count===q}">${q}点</button>`).join('')}</div>
        ${filters(true)}<div class="equipment-list">${keys.filter(k=>w.gearOpen(i,k)&&E.GEAR[k].era>=n.era-1).map(k=>{
          const g=E.GEAR[k], err=w.forgeError(i,k,count);
          return `<div data-entry="${k}" class="equipment-item recipe">${gearArt(k)}
            <div><b>${g.name}</b>　<small>${E.ROLE[g.role].name}　${E.SLOTS[g.slot]}　在庫 ${n.depot[k]||0}点</small>
            <small>${gearText(g)}　維持 ${annual(g.fee)}/年</small>
            ${cost(Object.fromEntries(Object.entries(w.gearCost(i,k)).map(([k,v])=>[k,v*count])))} <small>${err?`<em>${err}</em>`:dur(g.time*count/speed)}</small></div>
            <button data-act="mproduce" aria-label="${g.name}を${count}点生産" class="main" data-k="${k}" ${err?'disabled':''}>生産</button></div>`;
        }).join('')}</div>
        ${true?`<details data-d="unlock"><summary>この時代にまだ研究していない装備</summary>${keys.filter(k=>!w.gearOpen(i,k)&&E.GEAR[k].era===n.era).map(k=>`<div class="equipment-row">${gearArt(k)}<span>${E.GEAR[k].name}</span>「${E.STUDY.NODE[E.GEAR[k].node].name}」</div>`).join('')}</details>`:''}
      </section><aside><h3>生産予定　${n.forge.length} / ${E.SUPPLY.queue}</h3>
        ${speed?`<small>兵営の生産速度　${speed}倍</small>`:'<p class="ng">稼働中の兵営がありません</p>'}
        ${first ? `<div class="mqueue">${n.forge.map((q,j)=>`<div>${gearArt(q.k)}<span>${E.GEAR[q.k].name}<small>${j?'待機':speed?'残り '+dur(q.left/speed):'停止中'}</small>
          ${j?'':`<div class="bar"><i style="width:${100*(1-q.left/E.GEAR[q.k].time)}%"></i></div>`}</span>
          <button data-act="mcancel" data-k="${j}" aria-label="${E.GEAR[q.k].name}の生産を取り消す">取消</button></div>`).join('')}</div>` :
          '<p>発注すると資源を消費します。生産を取り消すと資源が戻ります。</p>'}
        <p>ここでは時間が止まります。地図に戻り、完成すると待機中の分隊へ自動で届きます。</p>
        ${first?'<button class="main" data-act="mresume">地図で生産を進める</button>':''}
        <button data-act="mdept" data-k="gear">装備を支給する</button>
      </aside></div>`;
  }
  function expenses(i,l,b) {
    const income=w.income(i), cash=me().stock.gold;
    return `<div class="mcolumns"><aside><h3>軍費の内訳　年額</h3>
      ${[['俸給',b.wage],['遠征',b.far],['上限超過',b.extra],['装備の整備',b.kit],['合計',b.gold]].map(([k,v])=>`<div class="equipment-row">${k}<b>金 ${annual(v)}</b></div>`).join('')}
      <p>兵糧は年間 ${annual(b.food)}。訓練中の兵も俸給と兵糧を消費します。</p>
      <b class="${income.gold<0?'ng':'ok'}">国全体の金収支 ${net(income.gold)}/年</b>
      <small>${income.gold<0 && cash>0?'このままで約'+dur(-cash/income.gold)+'で資金が尽きます。':''}売買・臨時支出を除く試算。払えなくなると借金や改鋳で埋め、それでも足りないと未払いになります。</small></aside>
      <section><h3>分隊ごとの負担</h3>
      ${l.map(a=>{ const x=w.armyBill(i,a);return `<button class="roll" data-act="mselect" data-k="${a.id}">${squadIcon(a)}<span>${squadLabel(a)}　${w.rname(a.r)}<small>${gearLabel(a)}</small></span>
        <span>金 ${annual(x.gold)}<small>うち装備 ${annual(x.kit)}</small></span></button>`;}).join('')}
      <p>補給距離が2地域以上になると遠征費がかかります。兵力上限を超えると追加の負担が発生します。</p></section>
    </div>`;
  }


  const facName = (r, k) => k === 'spec' && w.specOut(r) ? E.SPEC_NAME[w.map.regs[r].good] : k === 'well' ? E.SPEC_NAME[w.map.regs[r].well] : E.FAC[k].name;
  const SHEET = {
    wait: () => '<h2>世界を作っています…</h2>',
    start() {
      const hasSave = saves().some(playable);
      return `<div class="frame" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <img class="insignia" src="assets/empire/astrolabe.svg" alt="">
        <h1>国家<span>と</span>時代</h1>
        <div class="series" lang="en">MINI STRATEGY</div>
        <nav class="title-menu" aria-label="メインメニュー">
          ${hasSave ? `<button class="banner" data-act="sheet" data-k="resume">${ico('insignia|era',96)}続きから</button>` : ''}
          <button class="${hasSave ? '' : 'banner'}" data-act="setup">${ico('insignia|compass',96)}新しく始める</button>
          <button data-act="sheet" data-k="help">${ico('insignia|know',96)}遊び方</button>
          <button data-act="leave">${ico('insignia|army',96)}防衛モードへ</button>
        </nav>`;
    },
    resume() {
      return `${back('続きから')}<div class="list saves">${saves().map((v,k) =>
        `<button class="li" data-act="cont" data-k="${k+1}" ${playable(v) ? '' : 'disabled'}>
          <span class="folio">0${k+1}</span><span>${saveLabel(v)}</span>${playable(v) ? ico('crest|' + v.meta.color) : ''}
        </button>`).join('')}</div>`;
    },
    setup() {
      const slots = saves(), current = slots[slot-1], earth = mapk === 'earth';
      const world = E.SIZE[earth ? 'l' : size], c = G.EARTH.civs[civ];
      const choice = (action, k, selected, label) =>
        `<button data-act="${action}" data-k="${k}" aria-pressed="${k === selected}">${label}</button>`;
      return `${back('新しく始める')}
        <div class="setup-body">
          <div class="atlas">
            <div class="options maps">${choice('mapk','earth',mapk,'地球')}${choice('mapk','rand',mapk,'ランダム')}</div>
            ${earth ? `<div class="chart"><canvas id="origin" width="${G.EARTH_MASK.w}" height="${G.EARTH_MASK.h}" role="img" aria-label="${c.name}の首都、${c.cap}の位置"></canvas>${ico('insignia|compass',96,'north')}</div>
              <div class="profile">${ico('crest|' + c.color,96)}<div><strong>${c.name}</strong>　首都　${c.cap}
                <div>${E.TYPE[c.type].name}　${E.TYPE[c.type].trait}</div></div></div>
              <p>${c.note}。</p>` :
              `<div class="random-world">${ages(-1, '#428781')}<p>海岸線も、隣り合う国も、遊ぶたびに変わります。</p></div>`}
          </div>
          <div class="choices">
            ${earth ? `<h3>文明を選ぶ<small>星が多いほど立地が難しくなります</small></h3>
              <div class="options civs">${G.EARTH.civs.map((v,k) => choice('civ', k, civ,
                `${ico('crest|' + v.color)}<span>${v.name}<small aria-label="立地難度${v.stars}">${'★'.repeat(v.stars)}${'☆'.repeat(3-v.stars)}</small></span>`)).join('')}</div>` :
              `<h3>世界の広さ</h3><div class="options sizes">${Object.entries(E.SIZE).map(([k,v]) =>
                choice('size', k, size, `${v.name}<small>${v.regions}地域・${v.nations}国</small>`)).join('')}</div>
              <button class="wrap-opt" data-act="wrapopt" aria-pressed="${wrapOn}">東西をつなげる <b>${wrapOn ? 'オン' : 'オフ'}</b></button>
              <p>オンにすると、地図の右端から左端に渡れます。</p>`}
            <h3>難易度</h3><div class="options levels">${Object.entries(E.DIFF).map(([k,v]) => choice('diff', k, diff, v.name)).join('')}</div>
          </div>
        </div>
        <div class="setup-foot">
          <div><h3>自動保存先</h3><div class="options slots">${slots.map((v,k) =>
            choice('slot', k+1, slot, `${k+1}　${playable(v) ? v.meta.name : v ? '旧データ' : '空き'}`)).join('')}</div>
            ${current ? `<div class="slot-note">${saveLabel(current)}</div>` : ''}
            ${store.get(KEY) ? '<div class="slot-note">旧版のデータは引き継げません。</div>' : ''}
          </div>
          <div class="start-action"><small>プレイ時間の目安　約${world.hours}時間</small>
            <button class="${current ? 'warn' : 'main'}" data-act="new">${current ? '上書きの確認へ' : 'ゲーム開始'}</button>
          </div>
        </div>`;
    },
    overwrite() {
      return `${back('保存枠 ' + slot + ' を上書き')}
        <div class="slot-note">${saveLabel(store.get(SLOT(slot)))}</div>
        <p>この記録を上書きすると、元の続きは遊べなくなります。</p>
        <div class="acts"><button data-act="shut">キャンセル</button>
        <button class="warn" data-act="new">上書きして始める</button></div>`;
    },
    intro() {
      return `${banner(w.map.regs[me().cap].land,w.nname(w.s.me)+'の始まり','首都　'+w.rname(me().cap))}
        <p>隣の土地を選び、<b>入植</b>で領土を広げましょう。兵で征服すると、住民に不満が残ります。</p>
        <p>首都の<b>区画</b>では、施設を建てて働き手を割り振れます。町や倉庫の近くほど、効率よく生産できます。</p>
        <p><b>軍事</b>では分隊編成と装備の生産ができます。野戦演習で、兵を失わず指揮を試しましょう。</p>
        <div class="stack"><button class="main" data-act="shut">地図を開く</button></div>`;
    },
    menu: () => `${back('設定')}<div class="stack"><button data-act="sound">効果音：${G.sfx.on ? 'オン' : 'オフ'}</button><button data-act="auto">自国の戦闘：${w.s.autoBattle ? '自動で任せる' : '毎回たずねる'}</button><button data-act="savenow">いま保存する（枠${slot}）</button><button data-act="sheet" data-k="help">遊び方</button><button data-act="quit">保存してタイトルへ</button></div>`,
    help: () => `${back('遊び方')}<div class="help"><h3>勝ち方</h3><p>①覇権：産業時代に入ったあと、属国を含めて世界の${Math.round(E.WIN_SHARE * 100)}%を一定期間治める ②${E.PROJECT.name}：産業時代に4段階を成功させる ③${E.COUNCIL.name}：産業時代に支持${Math.round(E.COUNCIL.need * 100)}%を一定期間保つ ④西暦1950年に国力が1位。</p><h3>区画と施設</h3><p>地域ごとにマス目の区画があり、畑・伐採所・採石場・採掘場・醸造所・市場・学舎などを建てて住民を割り振ります。平地は畑、森は伐採所、丘は採石場、光るマスは特産品の採掘場に向きます。町から${E.REACH}マス以内は効率100%、離れると1マスごとに${E.FALL * 100}%下がります（最低${E.FLOOR * 100}%）。倉庫（人口を1使う）のまわりも100%になります。</p><h3>代官と地域の効率</h3><p>首都は自分で治めます。ほかの地域は代官に任せると、重点（食料・物資・金・知識）に沿って施設を建て、働き手を割り振ります（産出 ${Math.round((1 - E.GOV_EFF) * 100)}%減）。地域の効率は「統治」と「首都からの隔たり」で決まります。</p><h3>市場と財政</h3><p>国内の値段は、在庫が必要な量より少ないほど上がります。商人は、世界との値段の差が手数料と関税を上回る品を自動で運びます。品目を押すと「輸出しない」などの方針と、保つ量を決められます。国庫が空になると、時代に応じて改鋳・借金・紙幣で埋めます。それでも足りないと給料が払えず、兵が去り、最後は国家破産になります。</p><h3>産業品</h3><p>研究を進めると、工場で布・火薬・機械・鋼・肥料を作れます。布は暮らし、火薬は銃と大砲、機械と肥料は産出、鋼は産業時代の兵に使います。石油とゴムは採れる地域が限られます。まだ作れない品は、もとの材料で代わりに払えます。</p><h3>出来事と年表</h3><p>出来事の選択肢には、実際に増減する数字が出ます。「◯%で」とあるものは賭けです。国政の画面から年表を開くと、領土の変化の再生、諸国の統計、これまでの出来事が見られます。</p><h3>塹壕と地形</h3><p>火薬時代の「塹壕と弾薬輸送」を研究すると、止まっている部隊が塹壕を掘ります。森・山・湿地では騎兵や戦車、大砲の力が落ちます。進んだ兵に攻められたら、陣地と地形で補いましょう。</p><h3>食料と娯楽品</h3><p>住民は食料と娯楽品（酒・香辛料・砂糖・茶）を使います。娯楽品が足りないと不満が増え、人口が伸びません。種類が多いほど不満が下がります。次の時代に要る分は使わずに残します。</p><h3>地図</h3><p>「資源」表示で各地域の特産品が見られます。海を渡るのは古代から、大洋を渡るのは火薬時代からです。</p><h3>領土の広げ方</h3><p>入植は資源と人口を使いますが、穏やかに治まります。民のいる土地は兵で征服でき、速い代わりに不満が残ります。兵がただ通っただけの土地は領土になりません。</p><h3>統治力と不満</h3><p>地域の数が統治力を超えると、全土の統治が下がり不満が増えます。不満が40を超えると反乱が起き、放っておくと独立します。部隊の駐屯や砦で抑えられます。</p><h3>研究と時代</h3><p>知識は、軍事・生産・商業と財政・社会と学問の4分野の研究に流れます。配分はおまかせでも、自分で決めても進みます。各分野が目盛りに届き、合計も足りると、自動で次の時代へ移ります。史実より早い研究は割高で、交流のある国が先に終えた研究は安くなります。研究を進めると、二択の「国の方針」も選べます。</p><h3>兵と装備</h3><p>時代が変わっても兵はすぐには強くなりません。軍事の研究を終えるたびに、基本兵・専門兵・装備が加わります。装備は兵科ごとの標準品が自動で作られ、待機中の分隊に届きます。分隊ごとに決めた装備は、以後その装備を自動で補充します。</p><h3>軍</h3><p>兵営のある地域で徴兵します（兵営に働き手を置くと訓練が速くなります）。歩兵は騎兵に、騎兵は射手に、射手は歩兵に強く、攻城兵は砦を速く落とします。部隊を選んで行き先をタップします。自国から離れるほど維持費と消耗が増えます。</p><h3>時間</h3><p>時間は年で進み、時代が進むほど1年ずつが細かくなります。自国が戦争中は進みが1/4になり、月も表示されます。10倍速は平時だけ使え、宣戦や包囲を受けると1倍に戻ります。</p><h3>包囲と占領</h3><p>地域には守備隊がいます。人口・砦・時代で増え、首都は厚くなります。包囲する兵が多いほど速く落ち、攻城兵が特に効きます。守備隊の${Math.round(E.WAR.MIN * 100)}%に満たない兵力では進みません。包囲された地域は徴兵できず、産出が半分になります。占領すると産出の${Math.round(E.WAR.OCC_OUT * 100)}%が入り（知識を除く）、略奪は金${E.WAR.LOOT.gold}・食料${E.WAR.LOOT.food}までです。</p><h3>補充と消耗</h3><p>敵地の部隊は少しずつ兵が減ります。兵営があれば、自国の領土で止まっている部隊は資源を払って兵を補充します。部隊ごとに止められます。</p><h3>戦争と講和</h3><p>占領しただけでは自国領にならず、講和で割譲させるか属国にして、初めて成果になります。強襲は速いものの、守備隊との激しい戦いになります。負けても守備隊は減ります。戦況は「戦争」の一覧で見られます。</p><h3>外交</h3><p>通商相手1国ごとに知識が7%伸びます。申し出の前に、受け入れられる見込みと理由が見られます。条約を破ると信用が下がり、ほかの国も離れていきます。</p><h3>画面の見方</h3><p>上部の物資を押すと、推移のグラフが見られます。戦争が終わると、その戦争の統計が出ます。数字や項目にマウスを乗せる（スマホは長押し）と、意味と内訳が出ます。上部の「＋」で、いつも出しておく物資を選べます。</p><h3>戦闘の指揮</h3><p>自分で指揮するか、自動で任せるか選べます。兵種ボタンで選び、地面をタップして動かします。</p></div>`,
    nation() {
      const i = w.s.me, n = me(), rank = w.s.nat.map((x, j) => [w.score(j), j]).filter(x => !w.s.nat[x[1]].dead).sort((a, b) => b[0] - a[0]), sh = w.share(i);
      return `${back(w.nname(i), '閉じる')}<dl><dt>国の型</dt><dd>${w.type(i).name}（${w.type(i).trait}）</dd>${(c => c?.perk ? `<dt>文明の特性</dt><dd>${c.perk}</dd>` : '')(w.s.mapk === 'earth' && G.EARTH.civs.find(c => c.name === n.name))}<dt>領土</dt><dd>${w.regsOf[i].length}地域（世界の${Math.round(sh * 100)}%）</dd><dt>人口</dt><dd>${w.popOf(i).toFixed(0)}万</dd><dt>兵力</dt><dd>${w.army(i)} / ${w.cap(i)}</dd><dt data-tip="admin">統治力</dt><dd data-tip="admin" class="${w.over(i) > 0 ? 'ng' : ''}">${w.admLoad(i).toFixed(1)} / ${w.admCap(i).toFixed(1)}</dd><dt>安定度</dt><dd>${w.calm(i)}</dd><dt>娯楽品</dt><dd class="${(n.lux ?? 1) < .9 ? 'ng' : ''}">${Math.round((n.lux ?? 1) * 100)}%・${n.luxKinds || 0}種類（1年に${((n.luxNeed || 0) / w.perStep()).toFixed(1)}を消費）</dd><dt data-tip="ww:${i}">戦争疲れ</dt><dd data-tip="ww:${i}" class="${n.ww > 10 ? 'ng' : ''}">${Math.round(n.ww)}${n.ww > 2 ? `（全土の不満 +${Math.round(n.ww * .5)}）` : ''}<span class="mood"><i style="width:${Math.min(100, n.ww / .6)}%"></i></span></dd>${w.s.war.filter(x => x.a.includes(i) || x.d.includes(i)).map(x => { const o = x.a.includes(i) ? x.d[0] : x.a[0], sc = w.warScore(x, i); return `<dt data-tip="wscore:${x.id}">${w.s.nat[o].name}との戦争</dt><dd data-tip="wscore:${x.id}">戦勝点 <b class="${sc >= 0 ? 'ok' : 'ng'}">${sc}</b>・${durT(w.s.t - x.t)}経過</dd>`; }).join('')}<dt>信用</dt><dd>${Math.round(n.trust)}</dd>${n.cult.length ? `<dt>文化</dt><dd>${n.cult.map((c, k) => E.CULTURE[k].find(x => x.k === c).name).join('・')}</dd>` : ''}${n.lord >= 0 ? `<dt>宗主国</dt><dd>${w.s.nat[n.lord].name}</dd>` : ''}</dl><div class="stack two"><button data-act="chron">年表と領土の変化</button><button data-act="cstat">諸国の統計</button></div>${Z.lasting()}<h3>勝利への道</h3><div class="li"><span></span><div><b>覇権</b><small>${n.hege ? `確定まで${dur(w.hold() - n.hege)}` : `${n.era < E.WIN_ERA ? '産業時代から。' : ''}属国を含め${Math.round(E.WIN_SHARE * 100)}%を${dur(w.hold())}`}</small><div class="bar"><i style="width:${Math.min(100, 100 * sh / E.WIN_SHARE)}%"></i></div></div><span class="r">${Math.round(sh * 100)}%</span></div><div class="li" style="margin-top:6px"><span></span><div><b>${E.PROJECT.name}</b><small>${n.expo.left > 0 ? `「${E.PROJECT.names[n.expo.stage]}」を準備中。残り${dur(n.expo.left)}${w.expoStop(i) ? `<br><span class="ng">停止中：${w.expoStop(i)}</span>` : ''}` : n.era < 4 ? '産業時代から。4段階で準備します' : `次は「${E.PROJECT.names[n.expo.stage]}」`}</small><div class="bar"><i style="width:${25 * (n.expo.stage + (n.expo.left > 0 ? Math.max(0, 1 - n.expo.left / w.expoTime()) : 0))}%"></i></div>${n.era === 4 && !(n.expo.left > 0) ? cost(w.expoCost()) : ''}</div>${n.era === 4 && !(n.expo.left > 0) ? '<button class="main" data-act="project">始める</button>' : `<span class="r">${n.expo.stage}/4</span>`}</div>${(v => `<div class="li" style="margin-top:6px"><span></span><div><b>${E.COUNCIL.name}</b><small>${w.voteStop(i, v) || `主導中。確定まで${dur(w.voteTime() - n.vote)}`}</small><small>支持：${v.l.map(j => w.s.nat[j].name).join('・') || 'なし'}（同盟・属国・友好${E.COUNCIL.rel}以上の通商国）</small><div class="bar"><i style="width:${Math.min(100, 100 * v.f / E.COUNCIL.need)}%"></i></div></div><span class="r">${Math.round(v.f * 100)}%</span></div>`)(w.votes(i))}<h3>国力</h3><div class="list">${rank.map(([v, j], k) => { const x = w.s.nat[j]; return `<button class="li ${j === i ? 'cur' : ''}" ${j === i ? 'disabled style="opacity:1"' : `data-act="nation" data-k="${j}"`}>${ico('crest|' + x.color)}<span><b>${k + 1}. ${x.name}</b><small>${E.ERA[x.era].name}・${w.regsOf[j].length}地域${x.lord >= 0 ? `・${w.s.nat[x.lord].name}の属国` : ''}${x.expo.on ? `・<span class="ng">博覧会${x.expo.stage}/4</span>` : ''}${x.vote ? '・<span class="ng">会議を主導中</span>' : ''}${x.hege ? '・<span class="ng">覇権目前</span>' : ''}</small></span><span class="r">${v}</span></button>`; }).join('')}</div><h3>最近の出来事</h3><p style="font-size:13px;line-height:1.8">${w.s.log.slice(-10).reverse().map(l => { const y = w.year(l.t); return `${y < 0 ? '前' + -y : y}年　${l.text}`; }).join('<br>') || 'まだ何も起きていません'}</p>`;
    },
    era() {
      const i = w.s.me, n = me(), nx = E.ERA[n.era + 1], d = w.techDone(i, n.era), err = w.advError(i), L = Object.keys(E.TECH).filter(k => E.TECH[k].era <= n.era), todo = L.filter(k => !n.tech[k] && !n.tech[w.rival(k)]).sort((a, b) => E.TECH[b].era - E.TECH[a].era), done = L.filter(k => n.tech[k]);
      return `${back(E.ERA[n.era].name, '閉じる')}${ages(n.era,n.color)}<p>知識 ${fmt(n.know)}（1年${net(n.net.know || 0)}）${(() => { const c = E.ERA[n.era + 1] ? w.eraCost(n.era + 1).know : 0, r = n.net.know || 0; return c > n.know && r > 0 ? `・${E.ERA[n.era + 1].name}${w.s.e + (c - n.know) / r > w.END ? 'の知識は、今の伸びのままだと期限に間に合いません' : `の知識まで約${dur((c - n.know) / r)}`}` : ''; })()}${n.lag ? '　進んだ隣国から知識が伝わっています' : ''}</p>${nx ? `<h3>${nx.name}へ進む</h3><div class="need"><span class="${d >= 2 ? 'ok' : 'ng'}">この時代の技術 ${d}/${E.TECH_NEED}</span>${Object.entries(w.eraCost(n.era + 1)).map(([k, v]) => { const q = k === 'know' ? n.know : n.stock[k]; return `<span class="${q >= v ? 'ok' : 'ng'}">${ico('good|' + k, 40)}${fmt(q)}/${v}</span>`; }).join('')}</div>${n.adv ? `<div class="bar" style="margin-bottom:10px"><i style="width:${100 * (1 - n.adv / E.ERA_TIME)}%"></i></div><p>移行中（残り${dur(n.adv)}）</p>` : `<div class="stack"><button class="main" data-act="advance" ${err ? 'disabled' : ''}>${err || nx.name + 'へ進む'}</button></div>`}` : '<p>最後の時代に到達しています。</p>'}<h3>技術を選ぶ</h3><p style="margin-bottom:8px">左右どちらか一方だけ学べます。</p><div class="list">${todo.filter(k => k < w.rival(k)).map(k => `<div class="duo">${[k, w.rival(k)].sort((a, b) => Object.keys(E.TECH).indexOf(a) - Object.keys(E.TECH).indexOf(b)).map(q => { const t = E.TECH[q], tk = w.techKnow(q), ok = n.know >= tk; return `<button data-act="learn" data-k="${q}" ${ok ? '' : 'disabled'}><b>${t.name}</b><small>${t.desc}</small><span class="${ok ? 'ok' : 'ng'}">知識 ${tk}</span></button>`; }).join('')}</div>`).join('') || '<p>この時代の技術は選び終えました。</p>'}</div>${done.length ? `<h3>習得済み</h3><p>${done.map(k => E.TECH[k].name).join('・')}</p>` : ''}`;
    },
    reg() {
      const r = arg, g = w.s.reg[r], m = w.map.regs[r], i = w.s.me, n = me(); if (g.own !== i || g.occ >= 0) return `${back(m.name, '閉じる')}<p>この地域は今は治めていません。</p>`;
      const q = w.grid(r), cap = n.cap === r, out = w.output(r), idle = w.jobs(r) - w.busy(r), pct = v => Math.round(v * 100) + '%';
      const ledger = `<dl class="rstat"><dt>人口</dt><dd>${g.pop.toFixed(1)} / ${w.popCap(r).toFixed(0)}</dd><dt>働き手</dt><dd class="${idle > 0 ? 'ng' : ''}">${w.busy(r)} / ${w.jobs(r)}${w.staff(r) ? `（倉庫番${w.staff(r)}）` : ''}</dd><dt>地域の効率</dt><dd data-tip="eff:${r}">${pct(w.eff(r))}<small>　統治${pct(g.ctl)}・首都から${w.hop(r)}地域${cap ? '' : ` ${pct(w.decay(r))}`}${w.governed(r) ? `・代官${pct(E.GOV_EFF)}` : ''}</small></dd><dt>1年の産出</dt><dd class="outs">${Object.keys(out).filter(k => Math.abs(out[k]) >= .01).sort((a, b) => out[b] - out[a]).map(k => `<span class="${out[k] < 0 ? 'ng' : ''}">${ico('good|' + k, 32)}${net(out[k])}</span>`).join('')}</dd></dl>`;
      const government = cap ? '' : `<div class="seg gov">${[['me', '自分で'], ...Object.entries(E.GOV)].map(([k, t]) => `<button data-act="gov" data-k="${k}" class="${(g.gov || 'me') === k ? 'on' : ''}" aria-pressed="${(g.gov || 'me') === k}">${k === 'me' ? t : '代官・' + t}</button>`).join('')}</div>`;
      let h = `${back(m.name + 'の区画', '閉じる')}
        <div class="district"><div class="plots">
        <div class="rgzoom" role="group" aria-label="区画の表示倍率">区画の倍率
        ${[1,1.5,2,3].map(z => `<button data-act="gridZoom" data-k="${z}" aria-pressed="${gridZoom === z}">${z}倍</button>`).join('')}
      </div><div class="rgwrap"><canvas id="rgrid" width="${q.W * 80}" height="${q.H * 80}" style="width:${gridZoom*100}%;aspect-ratio:${q.W}/${q.H}" aria-label="区画のマス目"></canvas></div><p class="rkey">${['plain', 'forest', 'hill', 'mud', 'sand', 'dep', 'water', 'rock'].map(k => `<span><i class="t-${k}"></i>${k === 'dep' ? (E.SPEC_NAME[m.good] && w.specOut(r) ? E.SPEC_NAME[m.good] : '特産') : k === 'rock' ? '岩山' : E.TILE[k]}</span>`).join('')}<span><i class="t-far"></i>町・倉庫から遠い</span></p>`;
      h += `</div><div class="management">
        ${banner(m.land,cap ? '首都の状況' : '地域の状況',E.LAND[m.land].name)}${ledger}${government}`;
      const sel = regSel, hand = !w.governed(r);
      /* 働き手の増減ボタン */
      const wk = j => { const f = g.f[j], S = E.FAC[f.k].slots; return hand ? `<div class="wk"><button data-act="fwork" data-j="${j}" data-k="-1" ${f.w ? '' : 'disabled'} aria-label="${facName(r, f.k)}の働き手を減らす">−</button><b>${f.w}/${S}</b><button data-act="fwork" data-j="${j}" data-k="1" ${f.w < S && idle > 0 ? '' : 'disabled'} aria-label="${facName(r, f.k)}の働き手を増やす">＋</button></div>` : `<div class="wk"><b>${f.w}/${S}</b></div>`; };
      if (sel && sel.f !== undefined && g.f[sel.f]) {
        const f = g.f[sel.f], D = E.FAC[f.k], o = w.facOut(r, sel.f), a = w.aff(r, f.k, f.x, f.y), nr = w.near(r, f.x, f.y);
        h += `<div class="fsel">${`<canvas width="96" height="96" class="p" data-fac="${f.k}"></canvas>`}<div><b>${facName(r, f.k)}</b><small>${D.desc}</small>${f.b ? `<small>建設中　残り${dur(f.b)}</small><div class="bar"><i style="width:${100 * (1 - f.b / D.time)}%"></i></div>` : D.slots ? `<small>効率 ${pct(a * nr)}（マス${pct(a)} × 町からの近さ${pct(nr)}）</small><small>${Object.keys(o).map(k => `${k === 'know' ? '知識' : E.GOOD[k].name}${net(o[k])}`).join('・') || '働き手がいません'}</small>` : ''}</div>
          ${D.slots && !f.b ? wk(sel.f) : ''}</div><div class="stack"><button class="warn" data-act="fdemo">${f.b ? '建設をやめる<small>払った資源が戻ります</small>' : '取り壊す'}</button><button data-act="regsel">選択をやめる</button></div>`;
      } else if (sel) {
        const e0 = w.spotError(r, sel.x, sel.y);
        h += e0 ? `<p class="tip ng">${e0}</p>` : `<p class="hint">ここに建てる施設を選びます（効率はマスの向き × 町からの近さ）</p><div class="row facs">${E.FAC_ORDER.filter(k => k === 'well' ? m.well && w.unlocked(i, m.well) : !E.FAC[k].mill || w.unlocked(i, E.FAC[k].out)).map(k => { const D = E.FAC[k], e = w.facError(i, r, k) || (D.aff && w.aff(r, k, sel.x, sel.y) <= 0 ? (k === 'spec' ? '光るマスに建てる' : 'このマスでは働けない') : null), v = (D.aff ? w.aff(r, k, sel.x, sel.y) : 1) * w.near(r, sel.x, sel.y), c = w.facCost(i, r, k); return `<button class="card ${e ? 'off' : ''}" data-act="fbuild" data-k="${k}" data-tip="fac:${k}" ${e ? 'disabled' : ''}><canvas width="96" height="96" class="p" data-fac="${k}"></canvas><span>${facName(r, k)}</span>${e ? `<span class="gc">${e}</span>` : `${D.slots && D.out ? `<small class="${v >= .8 ? 'ok' : v >= .5 ? '' : 'ng'}">効率${pct(v)}</small>` : ''}${cost(c)}`}</button>`; }).join('')}</div>`;
      } else h += `<p class="hint">空き地を選ぶと施設を建てられます。町や倉庫から${E.REACH}マス以内なら効率は100%です。</p>`;
      { const l = g.f.map((f, j) => j).filter(j => E.FAC[g.f[j].k].slots && !g.f[j].b); if (l.length && !(sel && sel.f === undefined)) h += `<h3>働き手の割り振り${hand ? `　<small>手の空いた住民 ${Math.max(0, idle)}人</small>` : ''}</h3>${hand ? '' : '<p class="hint">代官が割り振っています。上で「自分で」を選ぶと、手で変えられます。</p>'}<div class="crew">${l.map(j => { const f = g.f[j], o = w.facOut(r, j); return `<div class="${sel && sel.f === j ? 'on' : ''}"><button class="name" data-act="fpick" data-j="${j}"><canvas width="64" height="64" data-fac="${f.k}"></canvas><span>${facName(r, f.k)}<small>${Object.keys(o).filter(k => o[k] > 0).map(k => `${k === 'know' ? '知識' : E.GOOD[k].name}${net(o[k])}`).join('・') || (f.k === 'camp' ? '働き手がいると訓練が速い' : '産出なし')}${hand && f.m ? '・手動' : ''}</small></span></button>${wk(j)}</div>`; }).join('')}</div>`; }
      if (!g.gov || cap) h += `${idle > 0 && !g.f.some(f => !f.b && E.FAC[f.k].out && f.w < E.FAC[f.k].slots) ? '<p class="tip ng">空いた枠がありません。施設を建てると住民が働けます。</p>' : ''}<div class="stack"><button data-act="fauto">すべておまかせで割り振り直す</button><button data-act="ffill" class="${g.fill !== false ? 'on' : ''}" aria-pressed="${g.fill !== false}">新しい住民の自動配置　${g.fill !== false ? 'オン' : 'オフ'}</button></div>`;
      return h + '</div></div>';
    },
    culture() { const c = w.pending(w.s.me); if (c < 0) return SHEET.era(); return `<h2>${c ? '国のかたちを選ぶ' : '文化を選ぶ'}</h2><p>${c ? '火薬の時代、国の仕組みが問われています。' : '部族は都市となり、独自の文化を持ち始めました。'}選び直しはできません。</p><div class="stack">${E.CULTURE[c].map(x => `<button class="boon" data-act="culture" data-k="${x.k}"><b>${x.name}</b><span>${x.desc}</span></button>`).join('')}</div>`; },
    dip() {
      const i = w.s.me, n = me(), L = w.s.nat.map((x, j) => j).filter(j => j !== i && !w.s.nat[j].dead), kn = L.filter(j => w.known(i, j)).sort((a, b) => w.hos[i][b] - w.hos[i][a] || n.rel[b] - n.rel[a]);
      return `${back('外交', '閉じる')}${w.s.offer.length ? `<button class="li war" data-act="sheet" data-k="offer"><span></span><span><b>使者が${w.s.offer.length}件待っています</b><small>返事をする</small></span><span>›</span></button><div style="height:8px"></div>` : ''}<div class="list">${kn.map(j => { const x = w.s.nat[j], tr = []; if (w.hos[i][j]) tr.push('交戦中'); if (x.lord === i) tr.push('自国の属国'); if (n.lord === j) tr.push('宗主国'); if (n.ally[j]) tr.push('同盟'); if (n.nap[j] > w.s.t) tr.push('不可侵'); if (n.trade[j]) tr.push('通商'); if (n.truce[j] > w.s.t) tr.push('停戦'); return `<button class="li ${w.hos[i][j] ? 'war' : ''}" data-act="nation" data-k="${j}">${ico('crest|' + x.color)}<span><b>${w.nname(j)}</b><small>${E.ERA[x.era].name}・${w.regsOf[j].length}地域・${w.type(j).name}</small><small>${tr.join('・') || '条約なし'}</small></span><span class="r">${w.relWord(n.rel[j])}<br>${Math.round(n.rel[j])}</span></button>`; }).join('') || '<p>まだどの国とも出会っていません。領土を広げると、近くの国と外交できます。</p>'}</div>${L.length > kn.length ? `<p style="margin-top:10px">未接触の国が${L.length - kn.length}か国あります。</p>` : ''}`;
    },
    nat1() {
      const i = w.s.me, j = arg, n = me(), x = w.s.nat[j], war = w.hos[i][j], ratio = w.pow(i) / (w.pow(j) + .01);
      const est = (t, o) => { const e = w.dipError(i, j, t), q = w.judge(i, j, t, o); return { e, q }; }, why = q => `<div class="why">${q.why.map(([a, b]) => `<span>${a}</span><span class="${b >= 0 ? 'ok' : 'ng'}">${b > 0 ? '+' : ''}${b}</span>`).join('')}<b>合計（0以上で受諾）</b><b class="${q.v >= 0 ? 'ok' : 'ng'}">${q.v}</b></div>`;
      const item = (t, name, desc) => { const { e, q } = est(t); return `<details data-d="${t}"><summary><span>${name}</span><span class="${e ? '' : q.v >= 0 ? 'ok' : 'ng'}" style="font-size:13px;margin-left:auto">${e || (q.v >= 0 ? '受けそう' : '断られそう')}</span></summary><div><p>${desc}</p>${e ? '' : why(q) + `<button class="main" style="width:100%" data-act="propose" data-k="${t}">申し出る</button>`}</div></details>`; };
      let h = `${back(w.nname(j))}<dl><dt>友好度</dt><dd>${w.relWord(n.rel[j])}（${Math.round(n.rel[j])}）</dd><dt>気質</dt><dd>${w.type(j).name}</dd>${x.expo.on || x.vote || x.hege ? `<dt>勝利への動き</dt><dd class="ng">${[x.expo.on ? `博覧会${x.expo.stage}/4` : '', x.vote ? `会議 残り${dur(w.voteTime() - x.vote)}` : '', x.hege ? `覇権 残り${dur(w.hold() - x.hege)}` : ''].filter(Boolean).join('・')}</dd>` : ''}<dt>時代</dt><dd>${E.ERA[x.era].name}</dd><dt>領土</dt><dd>${w.regsOf[j].length}地域</dd><dt>軍の強さ</dt><dd>${ratio > 1.8 ? '自国が圧倒' : ratio > 1.15 ? '自国が優勢' : ratio > .87 ? '互角' : ratio > .55 ? '相手が優勢' : '相手が圧倒'}</dd><dt>同盟国</dt><dd>${Object.keys(x.ally).map(k => w.s.nat[k].name).join('・') || 'なし'}</dd><dt>交戦国</dt><dd>${w.hos[j].map((v, k) => v ? w.s.nat[k].name : 0).filter(Boolean).join('・') || 'なし'}</dd></dl>`;
      if (war) {
        const wr = w.warOf(i, j), lead = w.leads(i, j), side = wr.a.includes(i) ? wr.a : wr.d, occ = w.regsOf[j].filter(r => side.includes(w.s.reg[r].occ)), lost = w.regsOf[i].filter(r => w.s.reg[r].occ >= 0 && !side.includes(w.s.reg[r].occ)); terms.regs = terms.regs.filter(r => occ.includes(r)); terms.give = (terms.give || []).filter(r => lost.includes(r)); const q = w.judge(i, j, 'peace', terms);
        h += `<h3>講和</h3>${lead ? `<p data-tip="wscore:${wr.id}">戦勝点 <b class="${w.warScore(wr, i) >= 0 ? 'ok' : 'ng'}">${w.warScore(wr, i)}</b>。条件を選ぶと、受け入れられる見込みが変わります。</p>${occ.length ? `<p style="margin-bottom:4px">割譲させる占領地</p><div class="pick">${occ.map(r => `<button data-act="term" data-k="${r}" class="${terms.regs.includes(r) ? 'on' : ''}">${w.rname(r)}</button>`).join('')}</div>` : '<p>敵の地域を占領すると、割譲を求められます。</p>'}<div class="pick"><button data-act="tvassal" class="${terms.vassal ? 'on' : ''}">属国になることを求める</button><button data-act="topen" class="${terms.open ? 'on' : ''}">通商条約を結ばせる</button></div>${wr.goal && wr.a[0] === i ? `<p class="${w.goalOver(wr.goal, terms) ? 'ng' : ''}">宣戦の目的は「${E.GOAL.K[wr.goal].name}」です。${w.goalOver(wr.goal, terms) ? '目的を超える要求があるので、周りの国に強く警戒されます。' : '目的どおりの要求は通りやすく、それだけなら早く講和できます。'}</p>` : ''}<p style="margin-bottom:4px">賠償金</p><div class="pick">${[0, 100, 300, 800].map(v => `<button data-act="tgold" data-k="${v}" class="${terms.gold === v ? 'on' : ''}">${v || 'なし'}</button>`).join('')}</div>${lost.length ? `<p style="margin-bottom:4px">譲り渡す土地</p><div class="pick">${lost.map(r => `<button data-act="tgive" data-k="${r}" class="${terms.give.includes(r) ? 'on' : ''}">${w.rname(r)}</button>`).join('')}</div>` : ''}${why(q)}<div class="stack"><button class="main" data-act="propose" data-k="peace">${q.v >= 0 ? 'この条件で講和する' : '講和を申し出る（断られそう）'}</button></div>` : '<p>この戦争の講和は、盟主どうしが決めます。</p>'}`;
      } else {
        h += `<div class="list"><button class="li" data-act="gift">${ico('good|gold')}<span><b>贈り物をする</b><small>${w.giftGain(i, j) < 1.5 ? '贈りすぎです。しばらく間を空けましょう' : `金${w.giftCost(i)}で友好度 +${w.giftGain(i, j)}（続けるほど効果が下がる）`}</small></span><span>›</span></button>${item('trade', '通商条約', '毎年の金が増え、市場の手数料も下がります。')}${item('nap', '不可侵条約', `${durT(500)}のあいだ互いに攻めません。破ると信用を大きく失います。`)}${item('ally', '同盟', '攻められたら助け合います。呼びかけを断ると同盟は破れます。')}${item('vassal', '属国になるよう求める', '毎年の金の2割を納めさせ、戦争では味方になります。')}</div>`;
        h += V2.nation(j); const c = []; if (n.trade[j]) c.push(['trade', '通商をやめる']); if (n.nap[j] > w.s.t) c.push(['nap', '不可侵を破棄']); if (n.ally[j]) c.push(['ally', '同盟を解消']); if (x.lord === i) c.push(['lord', '属国を解放']); if (n.lord === j) c.push(['lord', '独立を宣言']); if (c.length) h += `<h3>条約の解消</h3><div class="pick">${c.map(q => `<button data-act="cancelT" data-k="${q[0]}">${q[1]}</button>`).join('')}</div>`;
        if (x.expo.left > 0 && !w.friendly(i, j)) h += `<h3>妨害</h3><div class="stack"><button class="warn" data-act="sabotage">博覧会の準備を${dur(w.sabDelay())}遅らせる（金${w.sabotageCost(i).gold}・友好 -18・信用 -6）</button></div>`;
        const e = w.dipError(i, j, 'war'), help = [...Object.keys(x.ally).map(Number), ...w.vassals(j), ...(x.lord >= 0 ? [x.lord] : [])].filter(k => k !== i); h += `<h3>宣戦</h3><p>${e || `${help.length ? `${help.map(k => w.s.nat[k].name).join('・')}も敵になります。` : '相手に味方する国はありません。'}${n.nap[j] > w.s.t ? '不可侵条約を破ることになり、信用が30下がります。' : ''}`}</p>${e ? '' : `<p style="margin-bottom:4px">戦争の目的</p><div class="pick">${Object.entries(E.GOAL.K).map(([k, g]) => `<button data-act="wgoal" data-k="${k}" class="${goal === k ? 'on' : ''}" aria-pressed="${goal === k}">${g.name}</button>`).join('')}</div><p>${E.GOAL.K[goal].desc}目的を超える要求もできますが、周りの国に強く警戒されます。</p>`}<div class="stack"><button class="warn" data-act="war" ${e ? 'disabled' : ''}>宣戦布告する</button></div>`;
      }
      return h;
    },
    offer() {
      const o = w.s.offer[0]; if (!o) return SHEET.dip(); const x = w.s.nat[o.from], i = w.s.me; let t = '', d = '', call = o.type === 'call'; if (o.type === 'trade') { t = '通商条約の申し出'; const rt = w.route(i, o.from), l = w.match(i, o.from); d = `毎年の金が増え、市場の手数料も下がります。${rt.ok ? `利益は金${net(w.treatyGold(i, o.from))}/年の見込みです。` : `ただし、いまは交易路が断たれています（${w.cutWhy(rt)}）。`}${l.length ? `足りない品のうち、${l.slice(0, 4).map(g => E.GOOD[g].name).join('・')}を買えそうです。` : ''}`; } if (o.type === 'con') { t = '契約の申し出'; d = V2.conText(o.o, o.from); } if (o.type === 'nap') { t = '不可侵条約の申し出'; d = `${durT(500)}のあいだ互いに攻めません。`; } if (o.type === 'ally') { t = '同盟の申し出'; d = '攻められたら助け合います。'; } if (o.type === 'peace') { const r = o.o?.regs || [], g = o.o?.give || []; t = '講和の申し出'; d = o.o?.vassal ? '代わりに、あなたの国が属国になることを求めています。金の2割を納め、戦争では味方になります。' : o.o?.open ? `代わりに通商条約を結ぶことを求めています。${durT(E.GOAL.OPEN)}は破棄できず、その間の利益は3割減ります。` : o.o?.gold ? `代わりに賠償金 ${o.o.gold}を求めています。` : r.length ? `代わりに${r.map(k => w.rname(k)).join('・')}の割譲を求めています。` : g.length ? `${g.map(k => w.rname(k)).join('・')}を譲ると言っています。` : '互いに何も求めず、戦いを終えます。'; } if (call) { const wr = w.s.war.find(q => q.id === o.o.war); t = '参戦の要請'; d = wr ? `${w.s.nat[(o.o.side === 'a' ? wr.d : wr.a)[0]].name}との戦争への参加を求めています。断ると同盟は破れ、信用が15下がります。` : '戦争はもう終わりました。'; }
      return `<div class="versus" style="grid-template-columns:auto 1fr;text-align:left">${ico('crest|' + x.color, 96)}<div><b>${w.nname(o.from)}</b><small>友好度 ${w.relWord(me().rel[o.from])}（${Math.round(me().rel[o.from])}）・返答期限 ${durT(o.until - w.s.t)}</small></div></div><h2>${t}</h2><p>${d}</p><div class="stack"><button class="main" data-act="answer" data-k="1">受け入れる</button><button data-act="answer" data-k="0">断る</button><button data-act="shut">あとで決める</button></div>`;
    },
    wars() {
      const i = w.s.me, L = w.s.war.filter(x => x.a.includes(i) || x.d.includes(i)); if (!L.length) return `${back('戦争', '閉じる')}<p>いまは平和です。</p>`;
      const tag = (r, t, c = '') => `<button data-act="jump" data-r="${r}" class="${c}">${w.rname(r)}<small>${t}</small></button>`;
      return `${back('戦争', '閉じる')}<p>戦争中は時間の進みが1/4になります。戦争疲れ ${Math.round(me().ww)}（全土の不満 +${Math.round(me().ww * .5 * w.m(i, 'calm'))}）</p>${L.map(x => {
        const A = x.a.includes(i), my = A ? x.a : x.d, en = A ? x.d : x.a, foe = en[0], lead = my[0] === i, sc = w.warScore(x, i), pw = l => l.reduce((s, j) => s + w.pow(j), 0), a = pw(my), b = pw(en);
        const won = [], lost = [], mine = [], theirs = []; w.s.reg.forEach((g, r) => { if (g.own < 0) return; if (en.includes(g.own) && my.includes(g.occ)) won.push(r); if (my.includes(g.own) && en.includes(g.occ)) lost.push(r); if (g.siege) { const c = w.ctrl(r); if (my.includes(g.siege.by) && en.includes(c)) mine.push(r); if (en.includes(g.siege.by) && my.includes(c)) theirs.push(r); } });
        const sg = r => { const q = w.siegeInfo(r); return `${Math.round(q.p * 100)}%・${q.ok ? 'あと' + durT(q.eta) : '進まず'}`; }, q = lead ? w.judge(i, foe, 'peace', {}) : null, row = (t, l) => l.length ? `<p class="wl">${t}</p><div class="pick">${l.join('')}</div>` : '';
        return `<section class="wcard"><h3>${w.nname(foe)}${en.length > 1 ? `ほか${en.length - 1}国` : ''}</h3><dl><dt data-tip="wscore:${x.id}">戦勝点</dt><dd data-tip="wscore:${x.id}"><b class="${sc >= 0 ? 'ok' : 'ng'}">${sc > 0 ? '+' : ''}${sc}</b></dd><dt>期間</dt><dd>${durT(w.s.t - x.t)}</dd>${x.goal ? `<dt>${x.a[0] === i ? '自国' : w.s.nat[x.a[0]].name}の目的</dt><dd>${E.GOAL.K[x.goal].name}</dd>` : ''}${my.length > 1 ? `<dt>味方</dt><dd>${my.filter(j => j !== i).map(j => w.s.nat[j].name).join('・')}</dd>` : ''}${en.length > 1 ? `<dt>敵</dt><dd>${en.map(j => w.s.nat[j].name).join('・')}</dd>` : ''}</dl><p class="wl">軍の強さ　味方 ${Math.round(100 * a / (a + b || 1))}% ・ 敵 ${Math.round(100 * b / (a + b || 1))}%</p><div class="odds"><i style="width:${100 * a / (a + b || 1)}%;background:#58b9b4"></i><i style="flex:1;background:#b8452f"></i></div>${row('占領した地域', won.map(r => tag(r, w.s.nat[w.s.reg[r].occ].name)))}${row('奪われた地域', lost.map(r => tag(r, w.s.nat[w.s.reg[r].occ].name, 'warn')))}${row('包囲している', mine.map(r => tag(r, sg(r))))}${row('包囲されている', theirs.map(r => tag(r, sg(r), 'warn')))}<div class="stack"><button class="main" data-act="nation" data-k="${foe}">${lead ? `講和の条件を決める<small>${q.v >= 0 ? '条件なしなら受けそう' : '条件なしでも断られそう'}</small>` : '相手国を見る（講和は盟主が決めます）'}</button></div></section>`; }).join('')}`;
    },
    army: armyOffice, div: () => DV.sheet(),
    battle() {
      const b = w.s.bat.find(x => x.id === arg); if (!b) return `<h2>戦いは終わりました</h2><div class="stack"><button data-act="shut">閉じる</button></div>`; const S = w.sides(b), m = S[0].some(a => a.own === w.s.me) ? 0 : 1, od = m ? 1 - w.odds(b) : w.odds(b); const card = l => { const o = l[0].own, x = o < 0 ? { name: '土着の民', color: '#8a7a5c', era: 0 } : w.s.nat[o], u = { inf: 0, rng: 0, cav: 0, sie: 0 }; l.forEach(a => E.ROLES.forEach(k => u[k] += a.u[k])); const r = E.ROLES.reduce((p, q) => u[q] > u[p] ? q : p, 'inf'); return `<div>${ico(`unit|${r}|${o < 0 ? 0 : Math.max(E.ROLE[r].era || 0, w.gen(o, r))}|${x.color}`, 96)}<b>${l[0].gar ? x.name + '守備隊' : x.name} ${men(sum(u))}名</b><small>${E.ROLES.filter(k => men(u[k])).map(k => (o < 0 ? E.ROLE[k].names[0] : w.baseName(o, k)) + men(u[k])).join('・')}</small></div>`; }, f = w.count(b.r, 'fort');
      return `<h2>${w.rname(b.r)}の戦い</h2>${b.fort ? "<p>指揮する戦いでは本拠地が陥落すると攻撃側の勝利。本拠地や塔を押すと、そこへ兵を進めます。</p>" : ""}<div class="versus">${card(S[m])}<i>対</i>${card(S[1 - m])}</div><p style="margin-bottom:4px">自動で任せた場合の勝率 約${Math.round(od * 100)}%${b.fort && f ? `・${m ? '味方' : '敵'}に砦${f}` : ''}・${E.LAND[w.map.regs[b.r].land].name}</p><div class="odds"><i style="width:${od * 100}%;background:#58b9b4"></i><i style="flex:1;background:#b8452f"></i></div><div class="stack">${b.t < 3 ? '<button class="main" data-act="lead">自分で指揮する</button>' : ''}<button data-act="autob">${b.t < 3 ? '自動で任せる' : '続ける'}</button>${b.t < 3 ? '<button data-act="alwaysauto">今後はいつも自動にする</button>' : b.t<5?'<button disabled>交戦直後は退却不可</button>':'<button class="warn" data-act="fleeb">退却する</button>'}</div>`;
    },
    bres: fieldReport,
    newera() { const n = me(), e = E.ERA[n.era], g = E.GOODS.filter(k => E.GOOD[k].era === n.era && !E.GOOD[k].node); return `<h1>${e.name}</h1><p>${w.nname(w.s.me)}は新しい時代に入りました。基本兵が更新され、軍事の「兵科」と「兵器工房」に新しい選択肢が増えます。</p>${g.length && n.era ? `<h3>新しく採れる資源</h3><div class="need">${g.map(k => `<span>${ico('good|' + k, 40)}${E.GOOD[k].name}</span>`).join('')}</div>` : ''}<div class="versus" style="grid-template-columns:repeat(4,1fr)">${E.ROLES.filter(r => (E.ROLE[r].era || 0) <= n.era).map(r => `<div>${ico(`unit|${r}|${n.era}|${n.color}`, 96)}<small>${E.ROLE[r].names[n.era]}</small></div>`).join('')}</div><div class="stack"><button class="main" data-act="${w.pending(w.s.me) >= 0 ? 'sheet' : 'shut'}" data-k="culture">${w.pending(w.s.me) >= 0 ? '進む道を選ぶ' : '続ける'}</button></div>`; },
    over() { const o = w.s.over, i = w.s.me, win = o.win === i, how = { vote: `${E.COUNCIL.name}で諸国をまとめました`, land: '世界の半分を治めました', expo: `${E.PROJECT.name}を成功させました`, time: '最も栄えた国として歴史に名を残しました', dead: 'あなたの国は滅びました' }[o.how]; return `<h1>${win ? '勝利' : '終幕'}</h1><p>${o.how === 'dead' ? how : `${w.nname(o.win)}が${how}。`}</p><dl><dt>到達した時代</dt><dd>${E.ERA[me().era].name}</dd><dt>領土</dt><dd>${w.regsOf[i].length}地域</dd><dt>国力の順位</dt><dd>${w.s.nat.map((n, j) => w.score(j)).filter(v => v > w.score(i)).length + 1}位</dd></dl><div class="stack"><button class="main" data-act="chron">領土の移り変わりを見る</button><button data-act="cstat">諸国の統計を見る</button><button data-act="title">タイトルへ</button></div>`; },
  };
  let was = false, eraPlace = 1, report = null, reports = [];
  const part = { w: () => w, back, ico, fmt, net, dur, durT, men, esc, ages, say, draw: () => draw(), open: (k, a) => open(k, a), arg: () => arg, clearArg: () => { arg = null; } };
  let fromChron = false; const Z = G.chronSheets({ ...part, toast, raster: () => view && view.id ? { id: view.id, w: view.pol.width, h: view.pol.height } : null, setReport: r => { report = r; fromChron = true; }, next: () => { modal = null; paused = was; draw(); prompts(); } });
  const DV = G.divisionParts({ ...part, sure: (k, m) => sure(k, m), panel: () => panel(true), select: id => { ui.arm = id; ui.sel = -1; }, edit: id => ACT.mdept({ id, k: 'gear' }) });
  const V2 = G.tradeParts({ ...part, durT, sure: (k, m) => sure(k, m), toMap: k => { view.mode = k; modal = null; paused = was; view.paint(w); draw(); view.look(w.map.regs[me().cap].x, w.map.regs[me().cap].y); } }), Y = G.marketSheets({ ...part, trade: V2 });
  const X = G.studySheets({ w: () => w, back, ico, fmt, net, dur, durT, men, esc, ages, say, draw: () => draw(), arg: () => arg, clearArg: () => { arg = null; }, place: () => eraPlace, report: () => report });
  for (const q of [X, Y, Z]) for (const k in q.SHEET) SHEET[k] = q.SHEET[k];
  function open(k, a) { if (!modal) was = paused; modal = k; if (a !== undefined) arg = a; paused = true; draw(); }
  function shut() { if (document.body.classList.contains('start')) { modal = modal === 'overwrite' ? 'setup' : 'start'; return draw(); } if (modal === 'help' || (modal === 'nat1')) { modal = modal === 'help' ? 'menu' : 'dip'; return draw(); } modal = null; paused = was; draw(); prompts(); }
  let gridZoom = 1, lastM = null;
  // 国政画面の間だけ五つのタブで直接切り替えられる。
  function updateOffices() {
    const section = modal === 'nat1' ? 'dip' : modal;
    const browsing = officeKeys.includes(section) && !bt;
    document.body.classList.toggle('browsing', browsing);
    $('#foot').inert = !!modal && !browsing;
    $('#epanel').inert = !!modal;
    for (const button of document.querySelectorAll('#tabs button')) {
      button.setAttribute('aria-pressed', button.dataset.k === section);
    }
  }
  document.addEventListener('input',e=>{ if(e.target.id==='armyName') desk.draft=e.target.value; });
  function draw() {
    const prev = document.querySelector('.rgwrap');
    const anchor = prev && modal === 'reg' && gridZoom > 1 ?
      [prev.scrollLeft, prev.scrollTop] : null;
    if (modal !== 'reg') gridZoom = 1;
    const m = $('#modal');
    tipHide();
    updateOffices();
    m.dataset.sheet = modal || '';
    m.hidden = !modal;
    for (const el of document.querySelectorAll('body > header,#bfoot,#left,#mapTools,#news')) {
      el.inert = !!modal;
    }
    if (!modal) return;
    const keep = lastM === modal ? m.querySelector('.box')?.scrollTop || 0 : 0;
    const savedScroll = [...m.querySelectorAll('.muster,.mqueue,.equipment-list')].map(x=>[x.className,x.scrollTop]);
    const od = [...m.querySelectorAll('details[open]')].map(d => d.dataset.d);
    const focus = m.contains(document.activeElement) ? document.activeElement.dataset : null;
    m.innerHTML = `<div class="box">${SHEET[modal]()}</div>`;
    if (lastM === modal) od.forEach(d => {
      const q = m.querySelector(`details[data-d="${d}"]`);
      if (q) q.open = true;
    });
    lastM = modal;
    G.eart.all(m);
    m.querySelector('.box').scrollTop = keep;
    m.querySelectorAll('[data-fac]').forEach(c => {
      const q = G.eart.fac(c.dataset.fac);
      if (q) c.getContext('2d').drawImage(q, 0, 0, c.width, c.height);
    });
    for (const [cls,scroll] of savedScroll) {
      const el=m.getElementsByClassName(cls)[0]; if(el) el.scrollTop=scroll;
    }
    if (modal==='army') filterRows();
    regDraw();
    if (modal === 'setup' && focus?.act) {
      const same = [...m.querySelectorAll('button')].find(el => el.dataset.act === focus.act && el.dataset.k === focus.k);
      same?.focus({preventScroll:true});
    }
    if (modal === 'setup' && mapk === 'earth') drawOrigin($('#origin'));
    if (anchor) m.querySelector('.rgwrap')?.scrollTo(...anchor);
  }
  /* 区画のマス目を描く */
  const TCOL = { plain: '#a8b36a', forest: '#5b8646', hill: '#b39868', mud: '#6c8c71', water: '#4b86a1', sand: '#dbc48d', dep: '#d6a440', rock: '#7a7269', town: '#c8b388' };
  function regDraw() {
    const cv = $('#rgrid'); if (!cv || modal !== 'reg') return; const r = arg, q = w.grid(r), g = w.s.reg[r], n = me(), C = 40, x = cv.getContext('2d'), m = w.map.regs[r], spec = w.specOut(r), rnd = G.rng(r * 31 + 7);
    x.setTransform(2,0,0,2,0,0);
    x.imageSmoothingQuality = 'high';
    for (let ty = 0; ty < q.H; ty++) for (let tx = 0; tx < q.W; tx++) { const k = G.TILES[q.t[ty * q.W + tx]], X = tx * C, Y = ty * C, im = G.eart.tile(k); if (im) x.drawImage(im, X, Y, C, C); else { x.fillStyle = TCOL[k]; x.fillRect(X, Y, C, C); x.fillStyle = 'rgba(0,0,0,.18)'; x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2;
        if (k === 'forest') for (let j = 0; j < 3; j++) { x.beginPath(); x.arc(X + 8 + rnd() * 24, Y + 10 + rnd() * 22, 6 + rnd() * 3, 0, 7); x.fillStyle = j % 2 ? '#3f6c34' : '#4a7a3c'; x.fill(); }
        else if (k === 'hill') { x.beginPath(); x.arc(X + C / 2, Y + C * .8, C * .35, Math.PI, 0); x.stroke(); }
        else if (k === 'mud') { for (const a of [12, 24]) { x.beginPath(); x.moveTo(X + 6, Y + a); x.lineTo(X + 34, Y + a); x.stroke(); } }
        else if (k === 'water') { x.strokeStyle = 'rgba(220,240,255,.35)'; x.beginPath(); x.moveTo(X + 6, Y + 20); x.quadraticCurveTo(X + 13, Y + 14, X + 20, Y + 20); x.quadraticCurveTo(X + 27, Y + 26, X + 34, Y + 20); x.stroke(); }
        else if (k === 'rock') { x.beginPath(); x.moveTo(X + 6, Y + 34); x.lineTo(X + 20, Y + 8); x.lineTo(X + 34, Y + 34); x.closePath(); x.fillStyle = '#5c554e'; x.fill(); }
        else if (k === 'sand') { x.fillStyle = 'rgba(150,120,60,.25)'; for (let j = 0; j < 4; j++) x.fillRect(X + rnd() * 34, Y + rnd() * 34, 3, 2); }
      }
      if (k === 'dep') { const gi = spec && G.eart.good(m.good); if (gi) { x.globalAlpha = .85; x.drawImage(gi, X + 6, Y + 6, 28, 28); x.globalAlpha = 1; } }
      if (k !== 'town' && k !== 'water') { const v = w.near(r, Math.min(tx, q.W - 2), Math.min(ty, q.H - 2)); if (v < 1) { x.fillStyle = `rgba(10,14,20,${(1 - v) * .55})`; x.fillRect(X, Y, C, C); } } }
    x.strokeStyle = 'rgba(20,20,10,.14)'; x.lineWidth = 1; x.beginPath(); for (let tx = 1; tx < q.W; tx++) { x.moveTo(tx * C, 0); x.lineTo(tx * C, q.H * C); } for (let ty = 1; ty < q.H; ty++) { x.moveTo(0, ty * C); x.lineTo(q.W * C, ty * C); } x.stroke();
    const city = G.eart.city(n.era, n.color); if (city) x.drawImage(city, q.cx * C - 8, q.cy * C - 14, 2 * C + 16, 2 * C + 16);
    x.strokeStyle = 'rgba(255,240,200,.5)'; x.setLineDash([6, 6]); x.lineWidth = 2; const R = E.REACH; x.strokeRect((q.cx - R) * C, (q.cy - R) * C, (2 + 2 * R) * C, (2 + 2 * R) * C); for (const f of g.f) if (f.k === 'store' && !f.b) x.strokeRect((f.x - R) * C, (f.y - R) * C, (2 + 2 * R) * C, (2 + 2 * R) * C); x.setLineDash([]);
    g.f.forEach((f, j) => { const X = f.x * C, Y = f.y * C, D = E.FAC[f.k], on = regSel && regSel.f === j; x.fillStyle = f.b ? 'rgba(30,40,55,.55)' : 'rgba(26,20,12,.5)'; x.beginPath(); x.roundRect(X + 3, Y + 3, 2 * C - 6, 2 * C - 6, 8); x.fill(); x.lineWidth = on ? 5 : 2.5; x.strokeStyle = on ? '#ffe08c' : f.b ? '#9fd0ff' : '#f0d28a'; if (f.b) x.setLineDash([7, 5]); x.stroke(); x.setLineDash([]);
      const im = G.eart.fac(f.k); if (im) { x.globalAlpha = f.b ? .55 : 1; x.drawImage(im, X + 8, Y + 4, 2 * C - 16, 2 * C - 16); x.globalAlpha = 1; }
      if (f.b) { x.fillStyle = '#10181d'; x.fillRect(X + 8, Y + 2 * C - 14, 2 * C - 16, 7); x.fillStyle = '#9fd0ff'; x.fillRect(X + 9, Y + 2 * C - 13, (2 * C - 18) * (1 - f.b / D.time), 5); }
      else if (D.slots) { const t = `${f.w}/${D.slots}`; x.font = '700 17px Georgia,serif'; x.textAlign = 'center'; x.fillStyle = '#10181d'; x.beginPath(); x.roundRect(X + C - 22, Y + 2 * C - 24, 44, 21, 6); x.fill(); x.fillStyle = f.w ? '#fff3d9' : '#ee804f'; x.fillText(t, X + C, Y + 2 * C - 8); } });
    if (regSel && regSel.f === undefined) { x.lineWidth = 4; x.strokeStyle = w.spotError(r, regSel.x, regSel.y) ? '#ee804f' : '#ffffff'; x.setLineDash([8, 6]); x.strokeRect(regSel.x * C + 2, regSel.y * C + 2, 2 * C - 4, 2 * C - 4); x.setLineDash([]); }
    cv.onclick = e => { const b = cv.getBoundingClientRect(), tx = Math.floor((e.clientX - b.left) / b.width * q.W), ty = Math.floor((e.clientY - b.top) / b.height * q.H), j = g.f.findIndex(f => tx >= f.x && tx <= f.x + 1 && ty >= f.y && ty <= f.y + 1); G.sfx.play('tap'); regSel = j >= 0 ? { f: j } : { x: Math.max(0, Math.min(q.W - 2, tx)), y: Math.max(0, Math.min(q.H - 2, ty)) }; draw(); };
  }
  /* 判断が要る出来事を、重要な順に1つずつ出す */
  function prompts() {
    if (modal || bt || !w) return; if (w.s.over) { G.sfx.play(w.s.over.win === w.s.me ? 'win' : 'lose'); store.del(SLOT(slot)); return open('over'); } if (prompts.era) { prompts.era = 0; G.sfx.play('win'); return open('newera'); } if (reports.length) { report = reports.shift(); return open('warend'); }
    { const b = w.s.bat.find(b => mine(b) && !prompted.has(b.id) && b.t < 3 && w.askBattle(b)); if (b) { prompted.add(b.id); return open('battle', b.id); } } const o = w.s.offer.find(o => !prompted.has('o' + o.id)); if (o) { prompted.add('o' + o.id); w.s.offer = [o, ...w.s.offer.filter(x => x !== o)]; return open('offer'); } if (w.s.event) return open('event');
  }

  // ---- 戦場（3D）と分隊ごとの戦果 ----
  let fieldReady = null;
  /* 3Dの部品は大きいので、初めて戦うときに読み込む */
  function loadField() {
    return fieldReady ||= ['vendor/three.bundle.js', 'js/empire/field/models.js', 'js/empire/field/view.js'].reduce((p, src) => p.then(() => new Promise((ok, ng) => {
      const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = () => { el.remove(); fieldReady = null; ng(new Error(src)); }; document.body.appendChild(el);
    })), Promise.resolve());
  }
  const fieldCap = () => E.FIELD_CAP[matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 560 ? 'small' : 'auto'];
  let leading = false;
  function lead(id, drill) {
    const b = drill?.b || w.s.bat.find(x => x.id === id);
    if (leading || !b || (!drill && !mine(b))) return;
    if (!drill) save();
    leading = true;
    const world = w;
    modal = null; paused = true; draw(); toast('戦場を準備しています');
    loadField().then(() => {
      leading = false;
      if (w !== world) return;
      if (!bv) bv = new G.FieldView($('#bv'), { tap: tapBattle, enabled: () => bt && !modal });
      bt = drill || new G.Battle(w, b, w.s.me, { cap: fieldCap() });
      b.hold = true;
      document.body.classList.add('inbattle');
      $('#bv').hidden = $('#btop').hidden = $('#bfoot').hidden = false;
      $('#wv').hidden = true;
      Object.assign(bu, { sel: new Set(mySquads().map(q => q.id)), pause: true, prep: true, speed: 1, multi: false, sig: '' });
      acc = 0; keys.clear();
      const names = bt.world.s.nat, color = i => i >= 0 ? names[i].color : '#8a7a5c';
      bhud(); bv.load(bt, [color(bt.own[0]), color(bt.own[1])]); blayout(); bhud(); toastT = 0; $('#toast').className = '';
    }).catch(e => { leading = false; console.error(e); toast('3D戦場を読み込めませんでした。通信を確認してください', true); if (!drill) open('battle', id); });
  }
  const mySquads = () => bt.squads.filter(q => q.team === 0);
  const picked = () => [...bu.sel].filter(id => bt.alive(id).length);
  function blayout() { bv.pad.top = $('#btop').offsetHeight; bv.pad.bottom = $('#bfoot').offsetHeight; }
  function bpick(id, add) {
    if (add || bu.multi) bu.sel.has(id) ? bu.sel.delete(id) : bu.sel.add(id);
    else bu.sel = new Set([id]);
    bu.sig = '';
  }
  function order(kind, x, z) {
    const err = bt.command(kind, picked(), x, z);
    if (err) toast(err, true);
    return !err;
  }
  /* 布陣: 選んだ分隊を、並びを保ったまま指した場所へ */
  function place(x, z) {
    const ids = picked();
    if (!ids.length) return;
    const cx = ids.reduce((v, i) => v + bt.squads[i].x, 0) / ids.length, cz = ids.reduce((v, i) => v + bt.squads[i].z, 0) / ids.length;
    const at = ids.map(i => ({ i, x: x + bt.squads[i].x - cx, z: z + bt.squads[i].z - cz }));
    for (const p of at) bt.deploy(p.i, { x: p.x, z: p.z });
  }
  function tapBattle(p) {
    if (!bt) return;
    const own = p.squad >= 0 && bt.squads[p.squad].team === 0;
    if (own) return bpick(p.squad, p.shift), bhud();
    if (p.x === null || bt.hero) return;
    if (bu.prep) { place(p.x, p.z); return bhud(); }
    if (p.squad >= 0) { if (order('attack', p.squad)) bv.ping(p.x, p.z, 0xff8a66); }
    else if (order('move', p.structure ? p.structure.x : p.x, p.structure ? p.structure.z : p.z)) bv.ping(p.x, p.z, 0xf3d06a);
    bhud();
  }
  const cycle = (obj, v) => { const k = Object.keys(obj); return k[(k.indexOf(v) + 1) % k.length]; };
  function fieldReport() {
    const r = arg, drill = bt.b.drill;
    return `<h2>${drill ? '演習　' : w.rname(bt.b.r) + 'の戦い　'}${r.win ? '勝利' : '敗北'}</h2>
      <p>${r.reason}${drill ? '　演習のため自国の兵・装備は減りません。' : ''}</p>
      <h3>分隊別の戦果</h3>
      <div class="casualties"><span>分隊</span><span>開戦時</span><span>残存</span><span>撃破</span><span>装備喪失</span></div>
      ${r.lines.map(x => `<div class="casualties"><span>${x.name}</span><b>${x.total}名</b><b class="${x.left ? 'ok' : 'ng'}">${x.left}名</b><b>${x.kills}</b><b>${x.gear}</b></div>`).join('')}
      ${r.loot ? `<p class="ok">鹵獲　${r.loot}</p>` : ''}
      <div class="stack"><button class="main" data-act="bdone">${drill ? '軍事へ戻る' : '世界地図へ戻る'}</button></div>`;
  }
  function bend() {
    bt.possess(null);
    const drill = bt.b.drill, win = bt.win, r = bt.result(), id = bt.b.id, E10 = E.MEN;
    const lines = bt.world.sides(bt.b)[bt.mySide].map(a => {
      const qs = mySquads().filter(q => q.army === a.id);
      return { id: a.id, name: esc(bt.world.squadName(a)), total: qs.reduce((v, q) => v + q.men, 0), left: Math.round(qs.reduce((v, q) => v + q.men * bt.alive(q.id).length / q.n, 0)), kills: qs.reduce((v, q) => v + bt.info(q.id).kills, 0), gear: tally(a.kit) };
    });
    const reason = bt.reason();
    G.sfx.play(win ? 'win' : 'lose');
    w.lastSalvage = null;
    if (!drill) { w.settleBattle(id, r.win, r.keep); if (!w.arm(ui.arm)) ui.arm = 0; save(); }
    for (const row of lines) {
      const a = bt.world.arm(row.id);
      if (!drill) row.left = a ? Math.round(sum(a.u) * E10) : 0;
      row.gear = drill ? '—' : Math.round((row.gear - tally(a?.kit)) * E10) + '人分';
    }
    const s = w.lastSalvage;
    open('bres', { win, reason, lines, loot: !drill && s && s.i === w.s.me ? s.list.join('、') : '' });
  }
  function bexit() {
    const drill = bt.b.drill;
    bt = null; bu.sel = new Set();
    bstick.hidden = true;
    document.body.classList.remove('inbattle');
    $('#bv').hidden = $('#btop').hidden = $('#bfoot').hidden = true;
    $('#wv').hidden = false; modal = null; paused = was; acc = 0;
    draw(); view.paint(w); layout(); sig = ''; drain();
    if (drill) open('army'); else prompts();
  }

  /* 1兵を操作するときの画面ボタン。左の丸で移動 */
  const bstick = document.createElement('div');
  bstick.id = 'bstick'; bstick.hidden = true;
  bstick.innerHTML = '<div class="pad"><i></i></div><div class="keys"><button data-k="attack">攻撃</button><button data-k="heavy">強撃</button><button data-k="guard">防御</button><button data-k="dodge">回避</button></div>';
  document.body.appendChild(bstick);
  const stick = { x: 0, y: 0, id: null }, held = new Set();
  {
    const pad = bstick.querySelector('.pad'), knob = pad.querySelector('i');
    const move = e => { const r = pad.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (r.top + r.height / 2 - e.clientY) / (r.height / 2), l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l; knob.style.transform = `translate(${stick.x * 34}px,${-stick.y * 34}px)`; };
    const stop = () => { stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); stick.id = e.pointerId; pad.setPointerCapture(e.pointerId); move(e); });
    pad.addEventListener('pointermove', e => { if (e.pointerId === stick.id) move(e); });
    pad.addEventListener('pointerup', stop); pad.addEventListener('pointercancel', stop);
    for (const b of bstick.querySelectorAll('button')) {
      const k = b.dataset.k;
      b.addEventListener('pointerdown', e => { e.preventDefault(); if (!bt?.hero) return; if (k === 'heavy' || k === 'dodge') bt.input[k] = true; else held.add(k); });
      for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => held.delete(k));
    }
  }
  function steer() {
    const f = bt.hero;
    bstick.hidden = !f;
    if (!f) return;
    bstick.style.bottom = bv.pad.bottom + 10 + 'px';
    const down = (...k) => k.some(v => keys.has(v));
    const x = stick.x + (down('d', 'arrowright') ? 1 : 0) - (down('a', 'arrowleft') ? 1 : 0), y = stick.y + (down('w', 'arrowup') ? 1 : 0) - (down('s', 'arrowdown') ? 1 : 0);
    const fx = Math.sin(bv.cam.yaw), fz = Math.cos(bv.cam.yaw);
    Object.assign(bt.input, { mx: fx * y - fz * x, mz: fz * y + fx * x, attack: held.has('attack') || keys.has('j'), guard: held.has('guard') || keys.has('l') });
    bv.look(f.x, f.z);
  }

  function bhud() {
    if (!bt || modal) return;
    const t = Math.ceil(bt.left()), groups = mySquads(), names = bt.world.s.nat, ids = picked();
    const side = team => {
      const n = names[bt.own[team]], alive = Math.round(bt.strength(team));
      return `<div class="s"><b>${n?.name || '土着の民'}　${alive}名</b><div class="bar"><i style="width:${bt.ratio(team) * 100}%;background:${team ? '#e57753' : '#5dc3b6'}"></i></div></div>`;
    };
    $('#btop').innerHTML = `${side(0)}<div class="t"><small>${bt.b.drill ? '演習' : bt.attacker ? '攻撃側' : '防衛側'}　${bu.prep ? '布陣' : bu.pause ? '停止中' : E.LAND[bt.land].name}</small>${t / 60 | 0}:${String(t % 60).padStart(2, '0')}</div>${side(1)}`;
    if (hold) return;
    const first = ids.length ? bt.squads[ids[0]] : null, men = ids.reduce((v, i) => v + bt.info(i).men, 0);
    const hint = bt.hero ? (matchMedia('(pointer: coarse)').matches ? '左の丸で移動、右のボタンで戦います。「任せる」で指揮に戻ります。' : 'WASDで移動、Jで攻撃、Kで強撃、Lで防御、Spaceで回避。「任せる」で指揮に戻ります。')
      : bu.prep ? '分隊を選び、地面を押すと配置します。「開戦」で戦いが始まります。'
      : '地面で移動、敵の分隊を押すと集中攻撃。画面はドラッグで移動、2本指や右ドラッグで回転。';
    const status = first ? `${men}名を指揮　熟練度${first.rank + 1}${ids.length > 1 ? 'ほか' : ''}` : '分隊を選んでください';
    const signal = [...ids, bu.prep, bu.pause, bu.speed, bu.multi, !!bt.hero, first && [first.form, first.fireAt, first.order].join(), ids.length === groups.length].join('/');
    const foot = $('#bfoot');
    if (bu.sig !== signal) {
      const scroll = foot.querySelector('.formations')?.scrollLeft || 0;
      bu.sig = signal;
      const btn = (act, text, title, on = false, attrs = '') => `<button data-act="${act}" ${attrs} class="${on ? 'on' : ''}" title="${title}" data-tip="txt:${title}">${text}</button>`;
      const F = G.Battle;
      const tools = bu.prep
        ? btn('bform', first ? F.FORMS[first.form] : '陣形', '陣形を切り替える（横陣・縦陣・方陣・散兵）') +
          btn('bfire', first ? F.FIRE[first.fireAt] : '射撃距離', '撃ち始める距離を切り替える') +
          btn('bplan', first ? F.ORDERS[first.order] : '方針', '開戦直後の動きを切り替える')
        : [['hold', '待機', 'その場で迎え撃つ'], ['free', '自由攻撃', '近い敵へ向かう'], ['charge', '突撃', '6秒間、速く進み強く打ち込む。泥地では不可'], ['volley', '一斉射', '3秒間、射撃の威力を上げてすぐ撃つ'], ['rally', '再集結', '逃げた兵を戻し士気を32回復（36秒ごと）']].map(([k, name, desc]) => btn('bcmd', name, desc, false, `data-k="${k}"`)).join('') +
          btn('bhero', bt.hero ? '任せる' : '1兵を操作', '選んだ分隊の1人を自分で動かす', !!bt.hero);
      foot.innerHTML = `<div class="briefing"><b>${status}</b><span>${hint}</span></div>
        <div class="formations"><button data-act="bsel" aria-pressed="${ids.length === groups.length}">${ico('insignia|army')}<b>全軍</b></button>
        ${groups.map(q => `<button class="unit-card" data-act="bgroup" data-k="${q.id}" title="${esc(q.name)}　${q.unit}">
          <div>${ico(`unit|${q.role}|${Math.max(E.ROLE[q.role].era || 0, bt.world.arm(q.army) ? bt.world.unitEra(bt.world.arm(q.army), q.role) : 0)}|${names[q.own]?.color || '#997756'}`, 96)}<kbd>${q.number}</kbd></div>
          <div><b>${esc(q.name)} · ${q.unit}</b><span></span><i><em></em></i><small></small></div></button>`).join('')}</div>
        <div class="orders">${tools}
        ${btn('bmulti', '複数選択', '分隊カードや旗を押して足したり外したりする', bu.multi)}
        <button data-act="bcenter" title="戦場全体が見える位置へ">全景</button>
        <button class="main" data-act="bpause">${bu.prep ? '開戦' : bu.pause ? '再開' : '停止'}</button>
        <button data-act="bspeed">${bu.speed}倍</button>
        <button data-act="bquit" class="warn">${bt.b.drill ? '終了' : '撤退'}</button></div>`;
      G.eart.all(foot);
      foot.querySelector('.formations').scrollLeft = scroll;
      blayout();
    }
    foot.querySelectorAll('.unit-card').forEach(card => {
      const q = bt.squads[+card.dataset.k], a = bt.info(q.id);
      card.disabled = !a.men;
      card.setAttribute('aria-pressed', !card.disabled && bu.sel.has(q.id));
      card.querySelector('span').textContent = card.disabled ? '壊滅' : `${a.men}/${q.men}名　士気${Math.round(a.morale)}${a.broken > .5 ? ' 潰走' : ''}`;
      card.querySelector('em').style.cssText = `width:${100 * a.men / q.men}%;background:${a.broken > .5 ? '#f08152' : '#84c4a5'}`;
      card.querySelector('small').textContent = card.disabled ? '' : `${G.Battle.FORMS[q.form]}　撃破${a.kills}`;
    });
    for (const button of foot.querySelectorAll('[data-act=bcmd]')) {
      if (button.dataset.k !== 'rally') continue;
      const wait = Math.ceil(bt.rallyReady - bt.sim.time);
      button.textContent = wait > 0 ? `再集結 ${wait}` : '再集結';
      button.disabled = wait > 0;
    }
  }


  // ---- 操作 ----
  const i0 = () => w.s.me, ACT = {
    setup() {
      const free = saves().findIndex(v => !v);
      if (free >= 0) slot = free + 1;
      open('setup');
    },
    zoom(d) {
      const pad = view.pad;
      view.zoomAt((view.w - pad.right) / 2, (view.h + pad.top - pad.bottom) / 2, d.k === 'in' ? 1.3 : 1/1.3);
    },
    capital() {
      ui.arm = 0;
      ui.sel = me().cap;
      panel(true);
      const c = w.map.regs[ui.sel];
      view.look(c.x, c.y);
    },
    diff(d) { diff = d.k; draw(); }, slot(d) { slot = +d.k; sureKey = null; draw(); }, mapk(d) { mapk = d.k; draw(); }, size(d) { size = d.k; draw(); }, civ(d) { civ = +d.k; draw(); }, wrapopt() { wrapOn = !wrapOn; draw(); },
    new() {
      if (store.get(SLOT(slot)) && modal !== 'overwrite') return open('overwrite');
      store.del(KEY);
      begin(mapk === 'earth' ? { diff, map: 'earth', civ } : { diff, map: 'rand', size, wrap: wrapOn });
    },
    cont(d) {
      slot = +d.k;
      const s = store.get(SLOT(slot));
      if (playable(s)) begin({ save: s });
      else draw();
    },
    savenow() { say(save() ? null : 'この環境では保存できませんでした', `枠${slot}に保存しました`); }, leave() { location.href = 'index.html'; }, title() { w = null; document.body.classList.add('start'); modal = 'start'; draw(); }, quit() { const ok = save(); document.body.classList.add('start'); modal = 'start'; draw(); if (!ok) toast('この環境では保存できませんでした', true); },
    sheet(d) { if (modal === d.k && officeKeys.includes(d.k)) shut(); else open(d.k); }, shut, nation(d) { terms = { regs: [], gold: 0, give: [] }; open('nat1', +d.k); }, pause() { paused = !paused; }, speed() { speed = { 1: 2, 2: 5, 5: w.slow()?1:10, 10:1 }[speed]; }, mode(d) { view.mode = d.k; view.paint(w); }, close() { ui.sel = -1; ui.arm = 0; },
    jump(d) { const r = +(d.r ?? d.k); if (r < 0) return; ui.sel = r; ui.arm = 0; view.look(w.map.regs[r].x, w.map.regs[r].y); }, ptab(d) { tab = d.k; }, regopen(d) { const r = +(d.r ?? d.k); ui.sel = r; regSel = null; open('reg', r); }, sabotage() { say(w.sabotage(i0(), arg), '妨害工作を行いました'); draw(); }, tvassal() { terms.vassal = !terms.vassal; draw(); }, topen() { terms.open = !terms.open; draw(); }, wgoal(d) { goal = d.k; draw(); }, pickarm(d) { ui.arm = +d.k; }, goarm(d) { const a = w.arm(+d.k); if (!a) return; ui.arm = a.id; modal = null; paused = was; draw(); view.look(w.map.regs[a.r].x, w.map.regs[a.r].y); },
    settle() { say(w.settle(i0(), ui.sel), '入植団が出発しました'); }, fbuild(d) { if (!regSel || regSel.f !== undefined) return; if (say(w.build(i0(), arg, d.k, regSel.x, regSel.y), `${E.FAC[d.k].name}を建て始めました`)) { G.sfx.play('build'); const j = w.s.reg[arg].f.length - 1; regSel = { f: j }; } draw(); },
    gridZoom(d) {
      const box = $('.rgwrap'), cv = $('#rgrid');
      const cx = (box.scrollLeft + box.clientWidth/2) / cv.clientWidth;
      const cy = (box.scrollTop + box.clientHeight/2) / cv.clientHeight;
      gridZoom = +d.k;
      cv.style.width = gridZoom*100 + '%';
      box.scrollTo(cx*cv.clientWidth - box.clientWidth/2, cy*cv.clientHeight - box.clientHeight/2);
      document.querySelectorAll('.rgzoom button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.k === gridZoom));
    },
    fwork(d) { say(w.work(i0(), arg, +d.j, +d.k)); draw(); }, fpick(d) { regSel = regSel?.f === +d.j ? null : { f: +d.j }; draw(); }, fdemo() { const f = w.s.reg[arg]?.f[regSel?.f]; if (!f) return; if (!sure(`demo${arg}:${f.k}:${f.x}:${f.y}`, `もう一度押すと${E.FAC[f.k].name}${f.b ? 'の建設をやめます' : 'を取り壊します'}`)) return; const half = f.b > 0; if (say(w.demolish(i0(), arg, regSel.f), half ? '建設をやめ、資源が戻りました' : '取り壊しました')) regSel = null; draw(); },
    gov(d) { say(w.setGov(i0(), arg, d.k === 'me' ? null : d.k), d.k === 'me' ? '自分で治めます' : `代官に任せました（重点：${E.GOV[d.k]}）`); draw(); }, fauto() { say(w.assign(arg), '働き手をおまかせで割り振り直しました'); draw(); }, regsel() { regSel = null; draw(); }, ffill() { const g = w.s.reg[arg]; g.fill = g.fill === false; draw(); }, recruit(d) { say(w.recruit(i0(), ui.sel, d.k)); },
    merge() {
      if (!arm()) return; const {r,corps,div}=arm();
      if (say(w.merge(r,i0(),corps,div))) ui.arm=w.at(r).find(a=>a.corps===corps&&a.own===i0()&&!a.bat&&!a.path.length&&!a.gar)?.id || ui.arm;
    }, split() { if (arm()) say(w.split(ui.arm), '部隊を2つに分けました'); }, disband() { if (!sure('dis' + ui.arm, 'もう一度押すとこの部隊を解散します')) return; if (say(w.disband(ui.arm))) ui.arm = 0; }, halt() { const a = arm(); if (!a) return; w.halt(a.id); toast('次の地域で止まります'); }, assault() { const a = arm(); if (!a) return; if (say(w.assault(i0(), a.r))) drain(); }, flee() { say(w.flee(ui.arm), '退却しました'); },
    learn(d) { if (say(w.learn(i0(), d.k))) G.sfx.play('tech'); draw(); }, culture(d) { w.choose(i0(), d.k); G.sfx.play('up'); modal = null; paused = was; draw(); prompts(); }, project() { say(w.project(i0())); draw(); },
    gift() { say(w.gift(i0(), arg), '贈り物を届けました'); draw(); }, propose(d) { const o = d.k === 'peace' ? JSON.parse(JSON.stringify(terms)) : undefined; if (say(w.propose(i0(), arg, d.k, o), '合意しました')) G.sfx.play('up'); view.paint(w); draw(); }, cancelT(d) { say(w.cancel(i0(), arg, d.k)); view.paint(w); draw(); }, war() { if (!sure('war' + arg, `もう一度押すと${w.s.nat[arg].name}に宣戦します`)) return; say(w.declare(i0(), arg, goal)); view.paint(w); draw(); },
    term(d) { const r = +d.k, i = terms.regs.indexOf(r); i < 0 ? terms.regs.push(r) : terms.regs.splice(i, 1); draw(); }, tgive(d) { const r = +d.k, i = terms.give.indexOf(r); i < 0 ? terms.give.push(r) : terms.give.splice(i, 1); draw(); }, tgold(d) { terms.gold = +d.k; draw(); },
    answer(d) { const o = w.s.offer[0]; if (!o) return shut(); say(o.type === 'call' ? w.answerCall(o.id, +d.k) : w.reply(o.id, +d.k)); view.paint(w); modal = null; paused = was; draw(); prompts(); },
    rein() { const a = arm(); if (!a) return; w.setRein(a.id, !!a.norein); toast(a.norein ? 'この部隊は補充しません' : '自国の領土で止まると、兵を補充します'); panel(true); },
    buyknow() { if (say(w.buyKnow(i0()), `知識 +${w.knowLot(i0())}`)) G.sfx.play('tech'); draw(); },
    battle(d) { open('battle', +d.k); }, lead() { lead(arg); }, autob() { shut(); }, alwaysauto() { w.s.cmd = 'none'; toast('設定からいつでも戻せます'); shut(); }, fleeb() { const b = w.s.bat.find(x => x.id === arg), a = b && w.sides(b).flat().find(a => a.own === i0()); if (a && !say(w.flee(a.id))) return; shut(); }, bdone: bexit,
    untrain(d) { if (say(w.cancelTrain(i0(), +d.r, +d.k), '訓練を取り消し、資源と人口が戻りました')) save(); if (modal) draw(); },
    enlist(d) { if (say(w.enlist(i0(),desk.base,d.k),E.CORPS[d.k].name+'の訓練を予約しました')) {save();draw();} },
    mdept(d) {
      resetDesk(d.id?+d.id:desk.id,d.k); open('army'); $('#modal .box').scrollTop=0;
    },
    mselect(d) { resetDesk(+d.k,desk.page==='cost'?'gear':desk.page); draw(); },
    mcount(d) {
      const a=w.arm(desk.id), q=(desk.pick[d.k]||0)+Number(d.q);
      if (q<0 || q>a.u[d.k] || splitSize()+Number(d.q)>=sum(a.u)) return;
      desk.pick[d.k]=q; draw();
    },
    mrename() {
      if (say(w.rename(i0(),desk.id,desk.draft),'分隊名を変更しました')) { desk.draft=''; draw(); }
    },
    mdetach() {
      if (!say(w.detach(i0(),desk.id,desk.pick,desk.draft),'新しい分隊を編成しました')) return;
      resetDesk(w.s.arm.at(-1).id,'gear'); draw(); save();
    },
    missue(d) {
      if (+d.q < 0) { const a = w.arm(desk.id), g = E.GEAR[d.k]; if (a?.std?.[g.role+g.slot] === d.k) a.std[g.role+g.slot] = '-'; if (say(w.issue(i0(),desk.id,d.k,-Math.max(1,Math.floor(a.kit?.[d.k]||0))),g.name+'を返却しました')) { save(); draw(); } return; }
      if (!say(w.setStd(i0(),desk.id,d.k))) return;
      const a = w.arm(desk.id), g = E.GEAR[d.k], q = Math.min(Math.floor(me().depot[d.k]||0), w.vacant(a,d.k)); if (q > 0) w.issue(i0(),desk.id,d.k,q);
      toast(g.name + (q > 0 ? 'を支給しました。以後も自動で補充します' : 'をこの分隊の装備に決めました。工房で作り次第届きます')); save(); draw();
    },
    stdreset() { say(w.clearStd(i0(),desk.id),'標準装備に戻しました'); draw(); },
    autokit() { const n = me(); n.autoKit = n.autoKit === false; if (n.autoKit) delete n.autoKit; draw(); },
    mbatch(d) { desk.batch=+d.k; draw(); },
    mproduce(d) {
      if (say(w.produce(i0(),d.k,desk.batch),E.GEAR[d.k].name+'を発注しました')) { save(); draw(); }
    },
    mcancel(d) { if (say(w.cancelForge(i0(),+d.k),'資源が戻りました')) { save(); draw(); } },
    mresume() { was=false; shut(); },
    toCamp() {
      const r=w.regsOf[i0()].find(r=>w.count(r,'camp') && w.ctrl(r)===i0() && !w.besieged(r));
      if (r===undefined) return toast('自領に兵営を建ててください',true);
      ui.arm=0; ui.sel=r; tab='u'; view.look(w.map.regs[r].x,w.map.regs[r].y); shut();
    },
    drill(d) {
      const practice=G.Battle.practice(w,d.k==='own');
      if (!practice) return toast('演習に参加できる分隊がありません',true);
      lead(0,practice);
    },
    bgroup(d) { bpick(+d.k); const q = bt.squads[+d.k], c = bt.center(q.id); if (!bt.hero) bv.look(c.x, c.z); },
    bsel() { bu.sel = new Set(mySquads().map(q => q.id)); bu.sig = ''; },
    bmulti() { bu.multi = !bu.multi; },
    bform() { const ids = picked(); if (!ids.length) return; const v = cycle(G.Battle.FORMS, bt.squads[ids[0]].form); ids.forEach(i => bt.deploy(i, { form: v })); },
    bfire() { const ids = picked(); if (!ids.length) return; const v = cycle(G.Battle.FIRE, bt.squads[ids[0]].fireAt); ids.forEach(i => bt.deploy(i, { fireAt: v })); },
    bplan() { const ids = picked(); if (!ids.length) return; const v = cycle(G.Battle.ORDERS, bt.squads[ids[0]].order); ids.forEach(i => bt.deploy(i, { order: v })); },
    bcmd(d) { if (order(d.k) && d.k !== 'hold' && d.k !== 'free') toast({ charge: '突撃開始', volley: '一斉射', rally: '再集結' }[d.k]); },
    bhero() { if (bt.hero) { bt.possess(null); bstick.hidden = true; bv.overview(); return; } const ids = picked(); if (!ids.length) return toast('分隊を選んでください', true); const f = bt.possess(ids[0]); if (f) { Object.assign(bv.cam, { x: f.x, z: f.z, dist: 14, pitch: .42, yaw: f.yaw }); bu.pause = false; } },
    bcenter() { bv.overview(); },
    bpause() { bu.prep = false; bu.pause = !bu.pause; bt.started = true; },
    bspeed() { bu.speed = bu.speed === 1 ? 2 : bu.speed === 2 ? 4 : 1; },
    bquit() {
      if (bt.b.drill) return bexit();
      if (!sure('bq' + bt.b.id, 'もう一度押すと撤退します')) return;
      bt.withdraw(); bend();
    },


    sound() { G.sfx.on = !G.sfx.on; store.set(OPT, { sound: G.sfx.on }); draw(); }, warendok() { if (fromChron) { fromChron = false; report = null; return ACT.cstat(); } report = null; modal = null; paused = was; draw(); prompts(); }, good(d) { open('good', d.k); },
  };
  Object.assign(ACT, X.ACT, Y.ACT, Z.ACT, V2.ACT, DV.ACT);
  /* ---- 説明の吹き出し（マウスを重ねる／長押し） ---- */
  const pct = v => Math.round(v * 100) + '%', ty = v => net(v) + '/年', row = (a, b, c = '') => `<div class="tr ${c}"><span>${a}</span><b>${b}</b></div>`;
  function TIP(key) {
    if (!w || !key) return ''; const [kind, ...rest] = key.split(':'), arg = rest.join(':'), i = w.s.me, n = me();
    if (kind === 'txt') return `<p>${arg}</p>`; if (kind === 'tariff' || kind === 'price') return Y.TIP(kind, arg);
    if (kind === 'date') { const sec = 1 / w.perStep(); return `<h4>暦</h4><p>${w.slow() ? '<b>戦時中</b>は時の流れが1/4になります（同じ時間で3か月）。経済と暦はゆっくり進み、軍は普段どおり動きます。' : '歴史が進むほど1年が短くなります。'}</p>${row('1倍速での1年', sec >= 1 ? `約${Math.round(sec)}秒` : `約${(sec).toFixed(2)}秒`)}${row('終わりの年', '西暦1950年')}`; }
    if (kind === 'res') {
      const g = arg, fl = w.flow(i), q = fl[g] || 0; if (g === 'know') { const r = n.net.know || 0, sch = w.regsOf[i].reduce((a, x) => a + w.count(x, 'school'), 0);
        return `<h4>研究 ${Math.round((n.era < 4 ? w.eraState(i).p : w.eraShare(i, 4)) * 100)}%</h4><p>${n.era < 4 ? '次の時代までの進み具合です。' : '産業時代の研究の進み具合です。'}知識は4つの分野の研究に流れます。住民・首都の町・学舎から生まれ、通商相手が多いほど、進んだ隣国と接するほど伸びます。</p>${row('1年の増加', ty(r), r > 0 ? 'ok' : '')}${row('学舎', sch + 'つ')}${row('通商による伸び', '+' + pct(w.tradeKnow(i) - 1))}${n.lag ? row('隣国からの伝来', 'あり', 'ok') : ''}<p class="h">足りないときは、区画に学舎を建てるか、市場で学者を招きます。</p>`; }
      const G0 = E.GOOD[g]; if (!w.unlocked(i, g)) return `<h4>${G0.name}</h4><p>${w.lockWhy(i, g)}。</p>`;
      let reg = 0; for (const r of w.regsOf[i]) reg += w.output(r)[g] || 0; const oc = w.occOut(i)[g] || 0, mk = n.mk?.[g] || 0, other = (n.net[g] || 0) - reg - oc;
      return `<h4>${G0.name} ${fmt(n.stock[g])}${g !== 'gold' ? ` / ${fmt(w.storeLimit(i))}` : ''}</h4>${row('1年の増減', ty(q), q < 0 ? 'ng' : 'ok')}${row('地域の産出', ty(reg))}${oc ? row('占領地から', ty(oc)) : ''}${Math.abs(other) > 1e-3 ? row(g === 'food' ? '住民と兵の食事など' : g === 'gold' ? '兵と施設の維持費など' : g === 'ale' || G0.lux ? '住民の消費など' : '消費など', ty(other), other < 0 ? 'ng' : '') : ''}${mk ? row(g === 'gold' ? '商人の貿易と関税' : mk > 0 ? '商人の輸入' : '商人の輸出', ty(mk)) : ''}${n.keep[g] ? row('維持の目標', n.keep[g] + (n.kf?.[g] ? '（金が足りない）' : ''), n.kf?.[g] ? 'ng' : '') : ''}${g !== 'gold' ? row('値段（国内／世界）', n.price[g].toFixed(2) + ' ／ ' + (w.s.price[g] * n.infl).toFixed(2)) : ''}${G0.lux ? `<p class="h">娯楽品。住民が使い、足りないと不満が増えて人口が伸びません（今の満足 ${pct(n.lux ?? 1)}）。</p>` : ''}${g === 'gold' ? '<p class="h">兵・施設の維持と、市場での買い物に使います。</p>' : ''}`;
    }
    if (kind === 'admin') { const L = w.admLoad(i), C = w.admCap(i); return `<h4>統治力 ${L.toFixed(1)} / ${C.toFixed(1)}</h4><p>治められる地域の量です。地域が増えると負担が増え、上限を超えると全土の統治が下がり不満が増えます。時代が進み、技術や文化で上限が増えます。</p>${L > C ? row('超過', (L - C).toFixed(1), 'ng') : ''}`; }
    if (kind === 'un') { const r = +arg, l = w.unrestWhy(r), g = w.s.reg[r]; return `<h4>不満 ${Math.round(g.un)}</h4><p>${E.REBEL.at}を超えると反乱が起きることがあります。産出も下がります。</p>${l.map(([t, v]) => row(t, (v > 0 ? '+' : '') + Math.round(v), v > 0 ? 'ng' : 'ok')).join('')}`; }
    if (kind === 'ctl') { const g = w.s.reg[+arg]; return `<h4>統治 ${pct(g.ctl)}</h4><p>地域をどれだけ治めているか。産出と効率に直接かかります。新しい土地や征服した土地は低く、時間とともに上がります。統治力が足りないと下がります。</p>`; }
    if (kind === 'eff') { const r = +arg, g = w.s.reg[r]; return `<h4>地域の効率 ${pct(w.eff(r))}</h4>${row('統治', pct(g.ctl))}${row('首都からの隔たり', `${w.hop(r)}地域 ${pct(w.decay(r))}`)}${w.governed(r) ? row('代官', pct(E.GOV_EFF)) : ''}${w.besieged(r) ? row('包囲中', '産出 50%', 'ng') : ''}<p class="h">施設ごとには、さらにマスの向きと町・倉庫からの近さがかかります。</p>`; }
    if (kind === 'gar') { const r = +arg, si = w.siegeInfo(r), g = w.s.reg[r]; return `<h4>守備隊 ${men(si.gar)} / ${men(si.max)}名</h4><p>人口・砦・時代で増え、首都は厚くなります。包囲の間は少しずつ削られ、0になると占領されます。包囲がないときは回復します。</p>${g.siege ? row('包囲の進み', pct(si.p)) + row('包囲する力', si.P.toFixed(0)) + row('守りの強さ', si.G.toFixed(0)) + (si.ok ? row('落ちるまで', '約' + durT(si.eta)) : row('進まない', `守りの${pct(E.WAR.MIN)}以上の力が要ります`, 'ng')) : ''}<p class="h">攻城兵は砦のある地域で特に強く、大軍ほど速く落とせます。</p>`; }
    if (kind === 'dig') return `<h4>陣地</h4><p>動かずにいる部隊は塹壕を掘ります（およそ${durT(E.DIG.TIME)}で完成）。攻められたとき、銃弾や砲弾に当たりにくくなります。研究が進むと鉄条網と対戦車壕が加わります。動くと失われます。</p><p class="h">戦車は塹壕を越えますが、対戦車壕・森・山・湿地では力が落ちます。</p>`;
    if (kind === 'sup') { const a = w.arm(+arg); if (!a) return ''; const d = w.depth(a); return `<h4>補給距離 ${d}地域</h4><p>自国から離れるほど士気が下がり、2地域を超えると兵が倒れていきます。敵の土地にいる間も少しずつ兵が減ります。</p>${a.pk && w.lost(a) ? row('補充を待つ兵', w.lost(a) + '人') + '<p class="h">自国の土地で止まっていると、兵営から費用を払って少しずつ補充されます。</p>' : ''}`; }
    if (kind === 'mor') return '<h4>士気</h4><p>低いと戦いで崩れやすくなります。自国の土地で休むと回復し、敵地の奥では下がります。</p>';
    if (kind === 'fac') { const D = E.FAC[arg]; if (!D) return ''; return `<h4>${D.name}</h4><p>${D.desc}</p>${D.slots ? row('働き手', D.slots + '人まで') : ''}${D.rate ? row('1人の産出', ty(D.rate) + (D.use ? `（${Object.keys(D.use).map(k => E.GOOD[k].name).join('')}を使う）` : '')) : ''}${D.max ? row('1地域に', D.max + 'つまで') : ''}${D.staff ? row('倉庫番', D.staff + '人') : ''}<p class="h">2×2マス。町から${E.REACH}マス以内は効率100%、離れるほど下がります。</p>`; }
    if (kind === 'unit') { const R = E.ROLE[arg]; return `<h4>${w.baseName(i, arg)}</h4><p>${R.desc}</p>${row('攻撃', R.atk)}${row('体力', R.hp)}${row('包囲する力', E.WAR.SIEGE[arg])}`; }
    if (kind === 'ww') { const x = w.s.nat[+arg]; return `<h4>戦争疲れ ${Math.round(x.ww)}</h4><p>戦争が長引くほど、戦いに負けるほど増えます。全土の不満が増え、講和を受け入れやすくなります。平和になると少しずつ減ります。</p>${row('全土の不満', '+' + Math.round(x.ww * .5), x.ww > 10 ? 'ng' : '')}`; }
    if (kind === 'wscore') { const x = w.s.war.find(q => q.id === +arg); if (!x) return ''; const sc = w.warScore(x, i); return `<h4>戦勝点 ${sc}</h4><p>占領した地域（首都は重い）と戦いの勝ち負けで決まります。講和で求められる条件の重さは、この点数と相手の戦争疲れで決まります。</p>${row('自軍が占領中', w.s.reg.filter(g => g.occ === i).length + '地域')}${row('敵が占領中', w.regsOf[i].filter(r => w.s.reg[r].occ >= 0).length + '地域', 'ng')}`; }
    if (kind === 'reg') { const r = +arg, g = w.s.reg[r], m = w.map.regs[r]; return `<h4>${m.name}</h4>${row('地形', E.LAND[m.land].name)}${row('特産', w.unlocked(i, m.good) ? E.GOOD[m.good].name : '未知の資源')}${g.own >= 0 ? row('国', w.s.nat[g.own].name) + row('人口', g.pop.toFixed(1)) + (g.occ >= 0 ? row('占領', w.s.nat[g.occ].name, 'ng') : '') + row('守備隊', men(w.gar(r)) + '名') : row('持ち主', g.wild ? `土着の民（約${men(g.wild + Math.floor(g.wild / 2))}名）` : 'なし')}${g.siege ? row('包囲', pct(w.siegeInfo(r).p), 'ng') : ''}`; }
    return '';
  }
  const tipBox = document.createElement('div'); tipBox.id = 'tip'; tipBox.hidden = true; tipBox.setAttribute('role', 'tooltip'); document.body.appendChild(tipBox); let tipEl = null, tipT = 0, tipHeld = false;
  const tipPlace = (x, y) => { const b = tipBox.getBoundingClientRect(); let L = x + 14, T = y + 16; if (L + b.width > innerWidth - 6) L = Math.max(6, x - b.width - 10); if (T + b.height > innerHeight - 6) T = Math.max(6, y - b.height - 12); tipBox.style.left = L + 'px'; tipBox.style.top = T + 'px'; };
  const tipShow = (key, x, y) => { const h = TIP(key); if (!h) return; tipBox.innerHTML = h; tipBox.hidden = false; tipPlace(x, y); }, tipHide = () => { clearTimeout(mapT); clearTimeout(tipT); tipBox.hidden = true; tipEl = null; };
  document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const el = e.target.closest('[data-tip]'); if (el === tipEl) return; tipHide(); tipEl = el; if (el) tipT = setTimeout(() => tipShow(el.dataset.tip, e.clientX, e.clientY), 260); });
  document.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !tipBox.hidden && tipEl) tipPlace(e.clientX, e.clientY); });
  let lp = 0; document.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { tipHide(); return; } tipHide(); const el = e.target.closest('[data-tip]'); if (!el) return; const x = e.clientX, y = e.clientY; lp = setTimeout(() => { tipHeld = true; tipEl = el; tipShow(el.dataset.tip, x, y); }, 480); });
  for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => clearTimeout(lp)); document.addEventListener('scroll', tipHide, true);
  document.addEventListener('click', e => { if (tipHeld) { tipHeld = false; e.preventDefault(); e.stopPropagation(); } }, true);
  // 地図の上：マウスを止めた地域の説明
  let mapT = 0; document.addEventListener('mousemove', e => { clearTimeout(mapT); if (!w || modal || e.target.id !== 'wv' || bt) return; if (tipEl === 'map') tipHide(); mapT = setTimeout(() => { const p = view.toWorld(e.clientX, e.clientY), r = view.regionAt(w, p.x, p.y); if (r >= 0) { tipEl = 'map'; tipShow('reg:' + r, e.clientX, e.clientY); } }, 650); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; hold = false; G.sfx.init(); G.sfx.play('tap'); ACT[b.dataset.act](b.dataset); if (w && !document.body.classList.contains('start') && !document.body.classList.contains('loading')) { if (bt) bhud(); else { hud(); panel(true); } } });
  document.addEventListener('pointerdown', e => { if (e.target.closest('#foot,#bfoot')) hold = true; }, true); for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => setTimeout(() => hold = false, 60), true);

  function tapWorld(p, right) {
    const a = arm(), i = i0(); if (right) { if (a && a.own === i) { const r = view.regionAt(w, p.x, p.y); if (r >= 0) go(a, r); } return; }
    const t = view.armyAt(p.x, p.y, i); if (t && (!a || t.own === i || a.own !== i) && t.id !== ui.arm) { ui.arm = t.id; ui.sel = -1; return G.sfx.play('tap'); } const r = view.regionAt(w, p.x, p.y); if (a && a.own === i && r >= 0 && !(t && t.id === a.id)) { if (r === a.r && !a.path.length) { ui.arm = 0; ui.sel = r; return; } return go(a, r); } ui.arm = 0; ui.sel = r;
  }
  function go(a, r) { if (say(w.march(a.id, r))) { view.fx.push({ r, t: 0, l: .5, c: '#ffe08c' }); G.sfx.play('tap'); } }
  function bind(cv, V, tap) {
    const P = new Map(); let g = null; const clamp = () => V().clamp ? V().clamp() : V().clampCam(); cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => { if (modal || !w) return; G.sfx.init(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 合成イベント */ } const p = V().toWorld(e.clientX, e.clientY); if (e.pointerType === 'mouse' && e.button === 2) return tap(p, true); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P.size === 2) { const [a, b] = [...P.values()]; g = { pinch: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; return; } g = { x: e.clientX, y: e.clientY, p, moved: false }; });
    cv.addEventListener('pointermove', e => { if (!P.has(e.pointerId) || !g) return; const o = P.get(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); const c = V().cam; if (g.pinch) { if (P.size < 2) return; const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; V().zoomAt(mx, my, d / g.pinch); c.x -= (mx - g.mx) / c.z; c.y -= (my - g.my) / c.z; clamp(); g = { pinch: d, mx, my }; return; } if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 9) return; g.moved = true; c.x -= (e.clientX - o.x) / c.z; c.y -= (e.clientY - o.y) / c.z; clamp(); });
    const up = e => { if (!P.delete(e.pointerId) || !g) return; if (g.pinch) { if (!P.size) g = null; return; } if (e.type === 'pointerup' && !modal) { if (!g.moved) tap(V().toWorld(e.clientX, e.clientY), false); panel(true); } g = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); if (!modal && w) V().zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * .0012)); }, { passive: false });
  }
  const keys = new Set();
  addEventListener('keydown', e => {
    if (e.target.matches('input,textarea,select') || e.isComposing) return;
    if (e.repeat || e.ctrlKey || e.metaKey || e.key === 'Tab' || e.key === 'Enter') return;
    if (document.body.classList.contains('start')) {
      if (e.key === 'Escape' && modal !== 'start' && modal !== 'wait') shut();
      return;
    }
    if (!w || modal === 'wait') return;
    const k = e.key.toLowerCase();
    if (modal) {
      if (document.body.classList.contains('browsing') && /^[1-5]$/.test(k)) ACT.sheet({ k:officeKeys[k-1] });
      if (k === 'escape' && !['event', 'culture', 'newera', 'over', 'bres', 'battle'].includes(modal)) shut();
      return;
    }
    keys.add(k);
    if (k === ' ' && bt?.hero) {
      e.preventDefault(); bt.input.dodge = true;
    } else if (bt?.hero && k === 'k') {
      bt.input.heavy = true;
    } else if (k === ' ' || bt && k === 'p') {
      e.preventDefault();
      if (bt) ACT.bpause(); else paused=!paused;
    } else if (bt && /^[1-9]$/.test(k)) {
      const q = mySquads()[+k-1]; if (q) ACT.bgroup({ k: q.id });
    } else if (!bt && k === 'escape') {
      ui.sel >= 0 || ui.arm ? ACT.close() : open('menu');
    } else if (!bt && /^[1-5]$/.test(k)) {
      open(officeKeys[k-1]);
    }
    if (bt) bhud(); else { hud(); panel(true); }
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());
  addEventListener('resize', () => {
    if (!w) return;
    if (bt) { blayout(); return; }
    const {top, bottom, right} = view.pad;
    const center = view.toWorld((view.w-right)/2, (view.h+top-bottom)/2);
    layout();
    view.look(center.x, center.y);
  }); addEventListener('pagehide', () => { if (!bt) save(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!bt) save(); last = 0; } });

  // 国政パネルの外を押すと、地図に命令を出さずにパネルだけ閉じる。
  $('#modal').addEventListener('click', e => {
    if (e.target === e.currentTarget && document.body.classList.contains('browsing')) shut();
  });

  // ---- 毎フレーム ----
  /* 大事なことが起きたら時間をゆるめる。10倍速は平時だけ */
  function calmDown(msg, to) { if (speed <= to) return; speed = to; if (msg) toast(msg, true); }
  let nid = 0; function drain() { let land = false; for (const e of w.ev) { if (e.type === 'note') { news.push({ ...e, id: ++nid, at: performance.now() }); if (e.bad) G.sfx.play('alarm'); } if (e.type === 'land') land = true; if (e.type === 'siege') calmDown('包囲されたので、時間を1倍に戻しました', 1); if (e.type === 'war') calmDown(e.by === w.s.me ? '' : '宣戦されたので、時間を1倍に戻しました', e.by === w.s.me ? 5 : 1); if (e.type === 'battle' && e.mine) G.sfx.play('wave'); if (e.type === 'done') G.sfx.play('done'); if (e.type === 'era') { prompts.era = 1; eraPlace = e.place; } if (e.type === 'warEnd') { reports.push(e.rep); if (reports.length > 3) reports.shift(); } if (e.type === 'battleEnd') view.fx.push({ r: e.r, t: 0, l: .6, c: '#ffd9a0' }); } w.ev.length = 0; const k = w.s.reg.map(g => g.own * 10 + g.occ + (view.mode === 'calm' && g.own === w.s.me ? (g.reb ? 900 : g.un > 70 ? 700 : g.un > 40 ? 400 : g.un > 18 ? 200 : 0) : 0)).join() + w.s.nat.map((n, j) => w.hos[0]?.[j] ? 1 : 0) + (view.mode === 'trade' ? Object.keys(me().trade) + '/' + Object.keys(me().emb) + w.s.nat.map(n => n.emb[w.s.me] ? 1 : 0) : ''); if (land || k !== drain.k) { drain.k = k; view.paint(w); } }
  function frame(t) {
    requestAnimationFrame(frame); const dt = last ? Math.min(.1, (t - last) / 1000) : 0; last = t; if (toastT > 0 && (toastT -= dt) <= 0) $('#toast').className = ''; if (!w || document.body.classList.contains('loading') || document.body.classList.contains('start')) return;
    if (bt) {
      if (keys.size && !modal && !bt.hero) {
        const k = (...l) => l.some(v => keys.has(v)) ? 1 : 0, step = 600 * dt;
        bv.pan(step * (k('a', 'arrowleft') - k('d', 'arrowright')), step * (k('w', 'arrowup') - k('s', 'arrowdown')));
        if (k('q') || k('e')) bv.turn(1.5 * dt * (k('q') - k('e')), 0);
      }
      steer();
      let ran = 0;
      if (!bu.pause && !modal) { acc += dt * bu.speed; let n = 0; while (acc >= G.Battle.DT && n++ < 6 && !bt.over) { bt.tick(); acc -= G.Battle.DT; ran += G.Battle.DT; } if (acc > G.Battle.DT) acc = G.Battle.DT; }
      for (const e of bt.fx) if (Math.random() < .12) G.sfx.play({ fire: 'shot', boom: 'boom', hit: 'melee', block: 'melee' }[e.type]);
      bv.draw(bu.sel, ran, dt);
      if (bt.over && !modal) bend();
      if ((hudT -= dt) <= 0) { hudT = .25; bhud(); }
      return;
    }
    const V = view, v = 640 * dt / V.cam.z; if (keys.size && !modal) { if (keys.has('a') || keys.has('arrowleft')) V.cam.x -= v; if (keys.has('d') || keys.has('arrowright')) V.cam.x += v; if (keys.has('w') || keys.has('arrowup')) V.cam.y -= v; if (keys.has('s') || keys.has('arrowdown')) V.cam.y += v; view.clamp(); }
    if (!paused && !modal) { acc += dt * speed; let n = 0; while (acc >= 1 && n++ < 4) { acc -= 1; w.tick(); if (w.ev.length) drain(); if (speed > 5 && w.slow()) speed = 5; prompts(); if (modal) break; if (w.s.t % (speed > 5 ? 200 : 40) === 0) save(); } if (acc > 1) acc = 1; }
    if (ui.arm && !w.arm(ui.arm)) ui.arm = 0; view.draw(w, ui, paused || modal ? 0 : Math.min(1, acc), dt); if ((hudT -= dt) <= 0) { hudT = .2; if (w.ev.length || view.mode === 'calm') drain(); hud(); panel(); }
  }
  view = new G.WorldView($('#wv')); bind($('#wv'), () => view, tapWorld); const mj = e => { const r = $('#emini').getBoundingClientRect(); view.look((e.clientX - r.left) / r.width * w.map.W, (e.clientY - r.top) / r.height * w.map.H); }; $('#emini').addEventListener('pointerdown', e => { if (w) mj(e); }); $('#emini').addEventListener('pointermove', e => { if (w && e.buttons) mj(e); });
  const o = store.get(OPT); if (o) G.sfx.on = o.sound !== false; document.body.classList.add('start'); modal = 'wait'; draw(); G.eart.load(() => { G.eart.all($('#time')); document.body.classList.remove('loading'); modal = 'start'; draw(); requestAnimationFrame(frame); }); G.edebug = { get w() { return w; }, get bt() { return bt; }, view, bv: () => bv, ui, bu, set speed(v) { speed = v; }, drain, open, lead, get modal() { return modal; } };
})(globalThis.MS);
