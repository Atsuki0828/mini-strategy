/* 年表の画面：領土の移り変わり（タイムラプス）・諸国の統計・出来事の一覧。出来事の選択肢の説明もここで作る。
   c は ui.js の部品。c.raster() は地域番号の下絵 { id, w, h }（255は海） */
(function (G) {
  const E = G.E, HOLD = 1.6;
  const rgb = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)), light = h => '#' + rgb(h).map(v => Math.round(v + (255 - v) * .32).toString(16).padStart(2, '0')).join('');
  const NAME = { food: '食料の産出', wood: '木材の産出', stone: '石の産出', gold: '税と金の収入', good: '特産品と産業品の産出', know: '知識', cap: '人口の上限', adm: '行政力', calm: '不満', trade: '交易の利益', upkeep: '軍の維持費', recruit: '徴兵の費用', build: '建設の費用', fort: '守りの固さ', move: '行軍の速さ', inf: '歩兵の強さ', rng: '射手の強さ', cav: '騎兵の強さ', sie: '攻城兵器の強さ' };
  G.chronSheets = c => {
    const { back, fmt, esc } = c, W = () => c.w(), at = e => { const y = Math.round(W().yearAt(e)); return y < 0 ? `前${-y}` : `${y}`; }, year = e => { const y = Math.round(W().yearAt(e)); return y < 0 ? `紀元前${-y}年` : `西暦${y}年`; };
    let tab = 'map', metric = 'reg', who = 'all', pos = 0, play = false, len = 30, key = '', off = null, last = 0, flash = [], cap = null, capT = 0, lastOwn = '', done = false;
    const seg = (act, list, cur, label) => `<div class="seg" role="group" aria-label="${label}">${list.map(([k, t]) => `<button data-act="${act}" data-k="${k}" class="${String(k) === String(cur) ? 'on' : ''}" aria-pressed="${String(k) === String(cur)}">${t}</button>`).join('')}</div>`;
    const H = () => W().s.hist, N = () => H()?.e.length || 0, frameNow = () => Math.max(0, Math.min(N() - 1, Math.floor(pos))), own = ch => ch === '-' ? -1 : parseInt(ch, 36);

    // ---- 出来事の選択肢 -------------------------------------------------
    const pct = v => `${v > 0 ? '+' : '−'}${Math.abs(Math.round(v * 100))}%`, sg = v => `${v > 0 ? '+' : '−'}${Math.abs(v)}`;
    function lines(f, ev) {
      const w = W(), i = w.s.me, q = w.evScale(i), o = [], cost = w.eventCost(i, f), foe = ev.n >= 0 ? w.s.nat[ev.n].name : '', L = (t, good) => o.push(`<span class="${good ? 'ok' : 'ng'}">${t}</span>`);
      for (const g in cost) L(`${E.GOOD[g].name} −${cost[g]}`, false);
      for (const x in f) { const v = f[x];
        if (E.GOOD[x]) { if (v > 0) L(`${E.GOOD[x].name} +${Math.round(v * q)}`, true); } else if (x === 'pop') L(`${w.rname(ev.r !== undefined && w.s.reg[ev.r].own === i ? ev.r : w.s.nat[i].cap)}の人口 ${v < 0 ? '−' : '+'}${G.pplText(Math.abs(v) * (w.s.reg[ev.r !== undefined && w.s.reg[ev.r].own === i ? ev.r : w.s.nat[i].cap].per || 1))}`, v > 0); else if (x === 'popPct') L(`全土の人口 ${pct(v)}`, v > 0); else if (x === 'ctl') L(`全土の統治 ${pct(v)}`, v > 0); else if (x === 'un') L(`不満 ${sg(v)}`, v < 0);
        else if (x === 'trust') L(`信用 ${sg(v)}`, v > 0); else if (x === 'rel') L(`全ての国との友好 ${sg(v)}`, v > 0); else if (x === 'rn') L(`${foe}との友好 ${sg(v)}`, v > 0); else if (x === 'know') L(`研究 約${Math.round(v * 200)}%ぶん進む`, true); else if (x === 'units') L(`首都に歩兵 +${c.men(v)}名`, true); else if (x === 'mor') L(`全軍の士気 ${pct(v)}`, v > 0);
        else if (x === 'cred') L(`貸し手の信用 ${sg(v)}`, v > 0); else if (x === 'infl') L(v > 0 ? '通貨が値下がり' : '通貨の値打ちが戻る', v < 0); else if (x === 'ww') L(`戦争疲れ ${sg(v)}`, v < 0); else if (x === 'pr') L(`${E.GOOD[v[0]].name}の値段が${v[1] > 1 ? '上がる' : '下がる'}`, v[1] < 1);
        else if (x === 'b') for (const [k, m] of v) L(`${c.dur(w.evTime(f.t))}のあいだ ${NAME[k]} ${pct(m - 1)}`, ['calm', 'upkeep', 'recruit', 'build'].includes(k) ? m < 1 : m > 1); }
      return o;
    }
    const effects = (f, ev) => { const l = lines(f, ev), r = f.risk; if (r) { const g = lines(r[1], ev), b = lines(r[2], ev); l.push(`<em>${Math.round(r[0] * 100)}%で</em>${g.join('') || '<span>何も起きない</span>'}`, `<em>外れると</em>${b.join('') || '<span>何も起きない</span>'}`); } return l.length ? l.map(t => /^<em>/.test(t) ? `<span class="bet">${t}</span>` : t).join('') : '<span>何も変わらない</span>'; };

    // ---- 画面 ----------------------------------------------------------
    const tabs = () => seg('ctab', [['map', '領土の変化'], ['stat', '諸国の統計'], ['list', '出来事']], tab, '表示の切り替え');
    const MET = { reg: ['領土', '地域'], ppl: ['人口', '万人'], gdp: ['GDP', '億ドル'], army: ['兵力', '名'], gold: ['国庫の金', ''], prod: ['1年の産出（金に換算）', ''], know: ['1年の知識', ''] };
    const series = (k, i) => { const h = H(), d = h.nat[i][k]; return k === 'army' ? d.map(v => c.men(v)) : k === 'prod' || k === 'know' ? d.map((v, x) => +(v / W().perStep(h.e[x])).toFixed(2)) : d; };
    function mapTab() {
      return `<div class="tl"><b id="tly"></b><canvas id="tl" role="img" aria-label="領土の移り変わり"></canvas><p id="tlc" aria-live="off"></p></div>
        <div class="tlbar"><button data-act="tlplay" id="tlp" class="main">${play ? '停止' : '再生'}</button><input id="tls" type="range" min="0" max="${Math.max(1, N() - 1)}" step="1" value="${frameNow()}" aria-label="年代">${seg('tllen', [[30, '30秒'], [60, '60秒']], len, '再生の長さ')}</div><div id="tlr" class="tlrank"></div>`;
    }
    function statTab() {
      const w = W(), i = w.s.me, h = H(), last = l => l[l.length - 1] || 0, alive = w.s.nat.map((_, j) => j), rank = [...alive].sort((a, b) => last(series(metric, b)) - last(series(metric, a))), pick = [...new Set([...(i >= 0 ? [i] : []), ...rank.filter(j => !w.s.nat[j].dead)])].slice(0, 5);
      const nm = j => w.s.nat[j].name, head = `<tr><th>国</th>${Object.entries(MET).map(([k, m]) => `<th>${m[0].replace('1年の', '').replace('（金に換算）', '').replace('国庫の', '')}</th>`).join('')}<th>時代</th></tr>`;
      const wars = h.wars, lost = i < 0 ? 0 : wars.reduce((a, r) => a + (r.a.includes(i) ? r.sa.lost : r.d.includes(i) ? r.sd.lost : 0), 0), beat = i < 0 ? 0 : wars.reduce((a, r) => a + (r.a.includes(i) ? r.sd.lost : r.d.includes(i) ? r.sa.lost : 0), 0), mine = wars.map((r, k) => [r, k]).filter(([r]) => i >= 0 && r.a.concat(r.d).includes(i)), top = i < 0 ? 0 : Math.max(...h.nat[i].reg), topE = i < 0 ? 0 : h.e[h.nat[i].reg.indexOf(top)];
      return `${i >= 0 ? `<div class="kpi"><span>最大の領土<b>${top}地域<small>（${year(topE)}）</small></b></span><span>終えた研究<b>${Object.keys(w.s.nat[i].sd).length}</b></span><span>戦争<b>${mine.length}回</b></span><span>自軍の戦死<b>${fmt(c.men(lost))}名</b></span><span>敵の戦死<b>${fmt(c.men(beat))}名</b></span></div>` : ''}
        ${seg('cmet', Object.entries(MET).map(([k, m]) => [k, m[0].replace('（金に換算）', '')]), metric, '比べる数字')}
        ${G.chart({ label: `${MET[metric][0]}${pick.length > 1 ? `（${i >= 0 ? '自国と' : ''}上位の国）` : ''}`, x: h.e, at, h: 230, zero: true, unit: MET[metric][1], series: pick.map(j => ({ name: nm(j), color: light(w.s.nat[j].color), bold: j === i, data: series(metric, j) })) })}
        <div class="tablewrap"><table class="nations">${head}${rank.map(j => `<tr class="${j === i ? 'me' : ''} ${w.s.nat[j].dead ? 'dead' : ''}"><th><i style="background:${w.s.nat[j].color}"></i>${nm(j)}</th>${Object.keys(MET).map(k => `<td>${w.s.nat[j].dead ? '—' : fmt(last(series(k, j)))}</td>`).join('')}<td>${w.s.nat[j].dead ? '滅亡' : E.ERA[w.s.nat[j].era].name.replace('時代', '')}</td></tr>`).join('')}</table></div>
        ${mine.length ? `<h3>戦った戦争</h3><div class="stack wars">${mine.slice(-12).reverse().map(([r, k]) => { const foe = r.a.includes(i) ? r.d : r.a, sc = r.a.includes(i) ? r.score : -r.score; return `<button data-act="warsee" data-k="${k}">${foe.map(nm).join('・')}との戦争<small>${at(r.e0)}〜${at(r.e1)}年・戦勝点 ${sg(Math.round(sc)).replace('−0', '0')}</small></button>`; }).join('')}</div>` : ''}`;
    }
    function listTab() {
      const w = W(), i = w.s.me, name = i >= 0 ? w.s.nat[i].name : '', all = H().mark, l = (who === 'me' ? all.filter(m => m.i === i || m.text.includes(name)) : who === 'big' ? all.filter(m => m.big) : all).slice(-150).reverse(); let y = null;
      return `${seg('cwho', [['all', 'すべて'], ['big', '大きな出来事'], ...(i >= 0 ? [['me', '自国']] : [])], who, '絞り込み')}<ol class="annals">${l.map(m => { const t = year(m.e), same = t === y; y = t; return `<li class="${m.big ? 'big' : ''}"><time>${same ? '' : t}</time><span>${esc(m.text)}</span></li>`; }).join('') || '<li>まだ記録がありません。</li>'}</ol>`;
    }
    const SHEET = {
      event() {
        const w = W(), ev = w.s.event, e = ev && E.EV[ev.k]; if (!e) return `${back('出来事', '閉じる')}<p>出来事はありません。</p>`; const i = w.s.me;
        return `<h2>${e.name}</h2><p class="evt">${esc(w.eventText(ev))}</p><div class="stack">${e.opt.map((o, k) => { const err = w.eventError(i, o[1]); return `<button class="boon evopt" data-act="evt" data-k="${k}" ${err ? 'disabled' : ''}><b>${o[0]}</b><span class="fx">${effects(o[1], ev)}</span>${err ? `<small class="ng">${err}</small>` : ''}</button>`; }).join('')}</div>`;
      },
      chron() { if (N() < 2) return `${back('年表', '閉じる')}<p>記録がたまると、領土の移り変わりと統計が見られます。</p>`; return `${back('年表', '閉じる')}${tabs()}${tab === 'map' ? mapTab() : tab === 'stat' ? statTab() : listTab()}`; },
    };

    // ---- タイムラプス ----------------------------------------------------
    /* 1こま描く。持ち主が変わった地域は少しのあいだ明るくする */
    function paint(cv, k, now) {
      const w = W(), R = c.raster(), h = H(), s = h.own[k]; if (!R?.id) return; if (key !== w.seed + ':' + R.w) { key = w.seed + ':' + R.w; off = document.createElement('canvas'); off.width = R.w; off.height = R.h; lastOwn = ''; }
      if (lastOwn && lastOwn !== s && Math.abs(k - (cv._k ?? k)) < 6) for (let r = 0; r < s.length; r++) if (s[r] !== lastOwn[r]) flash[r] = now + 700; if (Math.abs(k - (cv._k ?? k)) >= 6) flash = []; cv._k = k; const lit = flash.some(t => t > now);
      if (lastOwn !== s || lit || cv._lit) {
        const x = off.getContext('2d'), im = x.createImageData(R.w, R.h), d = new Uint32Array(im.data.buffer), id = R.id, col = [...s].map((ch, r) => { const o = own(ch), a = o < 0 ? [104, 100, 88] : rgb(w.s.nat[o].color), f = flash[r] > now ? .55 * (flash[r] - now) / 700 : 0, v = a.map(z => z + (255 - z) * f | 0); return [255 << 24 | v[2] << 16 | v[1] << 8 | v[0], 255 << 24 | (v[2] * .55 | 0) << 16 | (v[1] * .55 | 0) << 8 | (v[0] * .55 | 0), 255 << 24 | (v[2] * .86 | 0) << 16 | (v[1] * .86 | 0) << 8 | (v[0] * .86 | 0)]; }), sea = 255 << 24 | 0x4a << 16 | 0x31 << 8 | 0x1a;
        for (let y = 0, p = 0; y < R.h; y++) for (let q = 0; q < R.w; q++, p++) { const a = id[p]; if (a === 255) { d[p] = sea; continue; } const b = q + 1 < R.w ? id[p + 1] : a, e = y + 1 < R.h ? id[p + R.w] : a; d[p] = col[a][b !== a && (b === 255 || s[b] !== s[a]) || e !== a && (e === 255 || s[e] !== s[a]) ? 1 : b !== a || e !== a ? 2 : 0]; }
        x.putImageData(im, 0, 0); lastOwn = s; cv._lit = lit;
      }
      const bw = cv.clientWidth, dpr = Math.min(2, devicePixelRatio || 1), W2 = Math.round(bw * dpr), H2 = Math.round(W2 * R.h / R.w); if (cv.width !== W2 || cv.height !== H2) { cv.width = W2; cv.height = H2; } const x = cv.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(off, 0, 0, W2, H2);
      const sx = W2 / w.map.W, sy = H2 / w.map.H, cnt = {}; for (const ch of s) if (ch !== '-') cnt[ch] = (cnt[ch] || 0) + 1; const small = bw < 520, fs = (small ? 10 : 12) * dpr; x.font = `600 ${fs}px system-ui,sans-serif`; x.textAlign = 'center'; x.lineJoin = 'round'; const box = [];
      for (const ch of Object.keys(cnt).sort((a, b) => (own(b) === w.s.me) - (own(a) === w.s.me) || cnt[b] - cnt[a])) { const i = own(ch), n = w.s.nat[i], r = s[n.cap] === ch ? n.cap : s.indexOf(ch), g = w.map.regs[r]; if (small && cnt[ch] < 2 && i !== w.s.me) continue; const tw = x.measureText(n.name).width, X = Math.max(tw / 2 + 3, Math.min(W2 - tw / 2 - 3, g.x * sx)), Y = g.y * sy - 6 * dpr; x.fillStyle = '#fff'; x.beginPath(); x.arc(g.x * sx, g.y * sy, 2.4 * dpr, 0, 7); x.fill(); if (box.some(b => Math.abs(b[0] - X) < (b[2] + tw) / 2 + 3 && Math.abs(b[1] - Y) < fs)) continue; box.push([X, Y, tw]); x.strokeStyle = '#0c1522'; x.lineWidth = 3 * dpr; x.strokeText(n.name, X, Y); x.fillStyle = i === w.s.me ? '#ffe08a' : '#fff'; x.fillText(n.name, X, Y); }
      if (cap?.r !== undefined && capT > 0) { const g = w.map.regs[cap.r], q = 1 - capT / HOLD; x.strokeStyle = `rgba(255,224,138,${1 - q})`; x.lineWidth = 2.5 * dpr; x.beginPath(); x.arc(g.x * sx, g.y * sy, (6 + 26 * q) * dpr, 0, 7); x.stroke(); }
    }
    function side(k) {
      const w = W(), h = H(), y = document.getElementById('tly'), t = document.getElementById('tlc'), r = document.getElementById('tlr'), sl = document.getElementById('tls'); if (y) y.textContent = year(h.e[k]); if (t) t.textContent = cap ? `${at(cap.e)}年　${cap.text}` : ''; if (sl && document.activeElement !== sl) sl.value = k; const l = w.s.nat.map((n, i) => [h.nat[i].reg[k] || 0, i]).filter(x => x[0]).sort((a, b) => b[0] - a[0]), top = l.slice(0, 6); if (w.s.me >= 0 && !top.some(x => x[1] === w.s.me)) { const m = l.find(x => x[1] === w.s.me); if (m) top[5] = m; } const mx = Math.max(1, ...top.map(x => x[0]));
      if (r) r.innerHTML = top.map(([v, i]) => `<div class="${i === w.s.me ? 'me' : ''}"><span>${w.s.nat[i].name}</span><i><u style="width:${v / mx * 100}%;background:${w.s.nat[i].color}"></u></i><b>${v}</b></div>`).join('');
    }
    /* その時点までで一番新しい、大きな出来事 */
    const capAt = k => { const e = H().e[k]; let m = null; for (const x of H().mark) if (x.big && x.e <= e) m = x; return m; };
    let shown = -1; function loop(t) {
      requestAnimationFrame(loop); const cv = document.getElementById('tl'); if (!cv || !c.w()) { play = false; shown = -1; last = t; return; } const dt = Math.min(.1, (t - last) / 1000 || 0); last = t; if (cv !== loop.cv) { loop.cv = cv; shown = -1; lastOwn = ''; flash = []; }
      if (play) { pos += dt * (N() - 1) / len; if (pos >= N() - 1) { pos = N() - 1; play = false; done = true; } } const b = document.getElementById('tlp'); if (b && b.textContent !== (play ? '停止' : '再生')) b.textContent = play ? '停止' : '再生';
      const k = frameNow(); capT -= dt; if (k !== shown) { const m = capAt(k); if (m !== cap && (capT <= 0 || !play)) { cap = m; capT = m ? HOLD : 0; } } if (k !== shown || cv._lit || capT > -.2 || cv.width < 2) { paint(cv, k, t); if (k !== shown || capT > HOLD - .1) side(k); shown = k; }
    }
    requestAnimationFrame(loop);
    document.addEventListener('input', e => { if (e.target.id === 'tls') { pos = +e.target.value; play = false; capT = 0; } });
    const ACT = {
      chron() { tab = 'map'; pos = 0; play = true; done = false; c.open('chron'); }, cstat() { tab = 'stat'; c.open('chron'); }, ctab(d) { tab = d.k; if (tab === 'map' && !play && !pos) play = true; c.draw(); }, tlplay() { if (!play && pos >= N() - 1) { pos = 0; cap = null; } play = !play; }, tllen(d) { len = +d.k; c.draw(); }, cmet(d) { metric = d.k; c.draw(); }, cwho(d) { who = d.k; c.draw(); },
      warsee(d) { c.setReport(H().wars[+d.k]); c.open('warend'); },
      evt(d) { const w = W(), ev = w.s.event, e = ev && E.EV[ev.k], o = e?.opt[+d.k], r = w.resolveEvent(+d.k); if (typeof r === 'string') { c.say(r); return; } if (r !== null && o) c.toast(r ? `うまくいきました：${o[0]}` : `うまくいきませんでした：${o[0]}`); c.next(); },
    };
    /* 続いている出来事の影響（国の画面に出す） */
    const lasting = () => { const w = W(), n = w.s.nat[w.s.me], l = n.fx || []; return l.length ? `<h3>続いている影響</h3>${l.map(f => `<div class="equipment-row">${f.name}<small>${f.b.map(([k, m]) => `${NAME[k]} ${pct(m - 1)}`).join('・')}（あと${c.dur(Math.max(0, f.e - w.s.e))}）</small></div>`).join('')}` : ''; };
    return { SHEET, ACT, lasting, reset() { tab = 'map'; pos = 0; play = false; cap = null; key = ''; lastOwn = ''; } };
  };
})(globalThis.MS);
