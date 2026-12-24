/* 研究・時代の告知・資源の推移・戦争の統計の画面。ui.js から部品（c）を受け取って組み立てる */
(function (G) {
  const E = G.E, S = E.STUDY, N = S.NODE, F = Object.keys(S.FIELD);
  const EFF = { food: '食料', wood: '木', stone: '石', gold: '金', good: '特産品', know: '知識', cap: '人口上限', adm: '統治力', calm: '不満', dip: '友好', trade: '交易', army: '兵力上限', upkeep: '維持費', recruit: '徴兵費', build: '建設費', fort: '砦', move: '行軍', inf: '歩兵', rng: '射手', cav: '騎兵', sie: '攻城' };
  const effText = l => l.map(([k, v]) => `${EFF[k] || k} ${v >= 1 ? '+' : '−'}${Math.round(Math.abs(v - 1) * 100)}%`).join('・');
  const yr = y => y < 0 ? `前${-y}年` : `${y}年`, BLUE = '#3987e5', ORANGE = '#d95926';
  G.studySheets = c => {
    const { back, ico, fmt, net, dur, durT, men, esc, ages } = c; let tab = 'mil', era = null, range = 'rec', good = 'food';
    const W = () => c.w(), me = () => W().s.nat[W().s.me];
    const unlocks = (x, max = 4) => { const w = W(), n = me(), us = x.units.map(k => E.CORPS[k]).filter(u => !u.civ || w.s.mapk === 'earth' && u.civ === n.name).map(u => u.name), gs = x.gear.map(k => E.GEAR[k].name), l = (t, a) => a.length ? `<small class="ul"><b>${t}</b>${a.slice(0, max).join('・')}${a.length > max ? ` ほか${a.length - max}` : ''}</small>` : ''; return (x.base ? `<small class="ul"><b>基本兵</b>${E.ROLE[x.base].names[x.era]}になる</small>` : '') + l('兵', us) + l('装備', gs); };
    const at = e => { const y = Math.round(W().yearAt(e)); return y < 0 ? '前' + -y : '' + y; };
    function node(id) {
      const w = W(), i = w.s.me, n = me(), x = N[id], done = n.sd[id], err = done ? null : w.studyError(i, id), on = n.st[x.field] === id, p = n.sp[id] || 0, early = w.early(id), sp = w.spread(i, id), eta = !err && !done ? w.studyEta(i, id) : 0;
      return `<article class="node ${done ? 'done' : err ? 'lock' : on ? 'on' : ''}"><div><b>${x.name}</b><i>${yr(x.year)}ごろ</i></div>${x.eff.length ? `<small class="ef">${effText(x.eff)}</small>` : ''}${unlocks(x)}
        ${done ? '<small class="ok">✓ 研究ずみ</small>' : `${p > 0 ? `<div class="bar"><i style="width:${p * 100}%"></i></div>` : ''}${early > .15 ? `<small class="ng">史実より早いため費用 ${(1 + early).toFixed(1)}倍</small>` : ''}${sp && !err ? `<small class="ok">${sp}か国が研究ずみ（費用 −${Math.round(Math.min(S.SPREAD_MAX, S.SPREAD * sp) * 100)}%）</small>` : ''}${err ? `<small>${err}</small>` : on ? `<small class="now">研究中　${eta < 1e6 ? '約' + dur(eta) : '知識が足りません'}</small>` : `<button data-act="study" data-k="${id}">先に研究する${eta < 1e6 ? `<small>約${dur(eta)}</small>` : ''}</button>`}`}</article>`;
    }
    const SHEET = {
      era() {
        const w = W(), i = w.s.me, n = me(), st = w.eraState(i), sh = w.studyShare(i), nx = E.ERA[n.era + 1], e = Math.min(n.era, era ?? n.era), by = S.BY[e], know = n.net.know || 0;
        const tiles = F.map(f => { const [d, q, t] = st.f[f], id = n.st[f], x = N[id], p = n.sp[id] || 0, eta = id ? w.studyEta(i, id) : Infinity; return `<section class="field ${tab === f ? 'on' : ''}"><button class="ft" data-act="studytab" data-k="${f}" aria-pressed="${tab === f}">${ico('insignia|' + S.FIELD[f].icon, 64)}<b>${S.FIELD[f].name}</b><span class="${d >= q ? 'ok' : ''}">${d} / ${nx ? q : t}</span></button><div class="pips">${Array.from({ length: t }, (_, k) => `<i class="${k < d ? 'f' : ''} ${k === q - 1 && nx ? 'q' : ''}"></i>`).join('')}</div>${x ? `<small>${x.name}</small><div class="bar"><i style="width:${p * 100}%"></i></div><small class="dim">${eta < 1e6 ? '約' + dur(eta) : '—'}</small>` : '<small class="dim">研究できる項目がありません</small>'}<div class="sh"><button data-act="studyw" data-k="${f}" data-q="-1" aria-label="${S.FIELD[f].name}への配分を減らす">−</button><b>${Math.round(sh[f] * 100)}%</b><button data-act="studyw" data-k="${f}" data-q="1" aria-label="${S.FIELD[f].name}への配分を増やす">＋</button></div></section>`; }).join('');
        const list = tab === 'mil' ? Object.keys(S.LINE).map(l => { const q = by.mil.filter(k => N[k].line === l); return q.length ? `<div class="line"><h4>${S.LINE[l]}</h4><div class="nodes">${q.map(node).join('')}</div></div>` : ''; }).join('') : `<div class="line"><div class="nodes">${by[tab].map(node).join('')}</div></div>`;
        const pol = Object.keys(E.TECH).filter(k => E.TECH[k].era <= n.era && !n.tech[k] && !n.tech[w.rival(k)] && k < w.rival(k)).map(k => [k, w.rival(k)].sort((a, b) => Object.keys(E.TECH).indexOf(a) - Object.keys(E.TECH).indexOf(b))), done = Object.keys(n.tech);
        const polHtml = pol.length ? `<h3>国の方針</h3><p>左右どちらか一方だけ選べます。選び直しはできません。</p><div class="list">${pol.map(pr => { const left = w.policyLeft(i, pr[0]); return `<div class="duo">${pr.map(q => `<button data-act="learn" data-k="${q}" ${left ? 'disabled' : ''}><b>${E.TECH[q].name}</b><small>${E.TECH[q].desc}</small><span class="${left ? 'ng' : 'ok'}">${left ? `研究あと${left}つで選べます` : '選ぶ'}</span></button>`).join('')}</div>`; }).join('')}</div>` : '';
        const ready = pol.some(p => !w.policyLeft(i, p[0]));
        return `${back('研究', '閉じる')}${ages(n.era, n.color)}
          <div class="goal"><div><b>${nx ? `${nx.name}まで` : '最後の時代'}</b><span>${nx ? `この時代の研究 <b>${st.all}</b> / ${st.need}` : `産業時代の研究 <b>${st.all}</b> / ${st.sum}`}</span></div><div class="bar big"><i style="width:${(nx ? st.p : st.all / st.sum) * 100}%"></i></div><small>${nx ? '4つの分野がそれぞれ目盛りに届き、合計も足りると、自動で次の時代へ移ります。' : '研究を進めるほど、博覧会や世界会議が進めやすくなります。'}　知識 1年${net(know)}${n.lag ? '　進んだ隣国から知識が伝わっています' : ''}</small></div>
          ${ready ? polHtml : ''}
          <div class="fields">${tiles}</div>
          <div class="acts"><button data-act="studyauto" aria-pressed="${!n.sw}" class="${n.sw ? '' : 'on'}">配分はおまかせ${n.sw ? '：オフ' : '：オン'}</button>${n.era ? `<select data-study="era" aria-label="表示する時代">${E.ERA.slice(0, n.era + 1).map((x, k) => `<option value="${k}" ${k === e ? 'selected' : ''}>${x.name}の研究</option>`).join('')}</select>` : ''}</div>
          <h3>${S.FIELD[tab].name}　<small>${E.ERA[e].name}</small></h3>${list}${ready ? '' : polHtml}${done.length ? `<p class="dim">定めた方針：${done.map(k => E.TECH[k].name).join('・')}</p>` : ''}`;
      },
      newera() {
        const w = W(), i = w.s.me, n = me(), e = E.ERA[n.era], place = c.place() || 1, y = w.year(), gs = E.GOODS.filter(k => E.GOOD[k].era === n.era), first = F.map(f => N[S.BY[n.era][f][0]]), pol = w.pending(i) >= 0;
        return `<div class="epoch" data-era="${n.era}"><small>${y < 0 ? '紀元前' + -y : '西暦' + y}年</small><h1>${e.name}</h1><p class="rank">${place === 1 ? `${n.name}は、世界で最初にこの時代へ入りました` : `${n.name}は、世界で${place}番目にこの時代へ入りました`}</p>${ages(n.era, n.color)}</div>
          <div class="versus" style="grid-template-columns:repeat(4,1fr)">${E.ROLES.map(r => { const g = Math.max(E.ROLE[r].era || 0, w.gen(i, r)); return `<div class="${w.gen(i, r) < 0 ? 'dimmed' : ''}">${ico(`unit|${r}|${g}|${n.color}`, 96)}<small>${w.gen(i, r) < 0 ? '研究が必要' : E.ROLE[r].names[g]}</small></div>`; }).join('')}</div>
          <p>兵はすぐには変わりません。軍事の研究を進めるたびに、新しい兵や装備が少しずつ加わります。</p>
          ${gs.length && n.era ? `<h3>新しく採れる資源</h3><div class="need">${gs.map(k => `<span>${ico('good|' + k, 40)}${E.GOOD[k].name}</span>`).join('')}</div>` : ''}
          <h3>最初の研究</h3><ul class="firsts">${first.map(x => `<li><b>${x.name}</b><small>${S.FIELD[x.field].name}・${yr(x.year)}ごろ${x.eff.length ? '・' + effText(x.eff) : ''}</small></li>`).join('')}</ul>
          <div class="stack"><button class="main" data-act="${pol ? 'sheet' : 'shut'}" data-k="culture">${pol ? '進む道を選ぶ' : '新しい時代へ'}</button>${pol ? '' : '<button data-act="sheet" data-k="era">研究を見る</button>'}</div>`;
      },
      good() {
        const w = W(), i = w.s.me, n = me(), a = c.arg(); if (a && (E.GOOD[a] || a === 'know')) { good = a; c.clearArg(); } const g = good, G0 = E.GOOD[g], R = w.s.rec, H = w.s.hist, long = range === 'all', x = long ? H?.e : R?.e, q = w.flow(i)[g] || 0, keys = ['know', ...E.GOODS].filter(k => k === 'know' || w.unlocked(i, k));
        const one = (label, data, o = {}) => data?.length ? G.chart({ label, x: x.slice(-data.length), at, series: [{ name: label, color: o.color || '#d9a441', data }], ...o }) : '';
        const per = R?.e.map(e => w.perStep(e)) || [];
        const ch = g === 'know' ? one('1年に得る知識', long ? H?.nat[i].know.map((v, k) => v / w.perStep(H.e[k])) : R?.net.know?.map((v, k) => v / per[k]), { zero: true }) : one('在庫', long ? H?.stock[g] : R?.stock[g], { zero: true }) + (long ? '' : one('1年の増減', R?.net[g]?.map((v, k) => v / per[k]), { zero: true, color: BLUE })) + (g === 'gold' ? '' : one('相場（1個あたりの金）', long ? H?.price[g] : R?.price[g], { color: ORANGE }));
        return `${back(g === 'know' ? '知識の推移' : G0.name + 'の推移', '閉じる')}<div class="goodtabs">${keys.map(k => `<button data-act="goodpick" data-k="${k}" class="${k === g ? 'on' : ''}" aria-pressed="${k === g}" aria-label="${k === 'know' ? '知識' : E.GOOD[k].name}">${ico('good|' + k, 48)}<small>${k === 'know' ? '知識' : E.GOOD[k].name}</small></button>`).join('')}</div>
          <div class="kpi">${g === 'know' ? '' : `<span>在庫<b>${fmt(n.stock[g])}</b></span>`}<span>1年の増減<b class="${q < 0 ? 'ng' : 'ok'}">${net(q)}</b></span>${g === 'know' || g === 'gold' ? '' : `<span>相場<b>${w.s.price[g].toFixed(2)}</b></span>`}</div>
          <div class="seg">${[['rec', '最近'], ['all', '全期間']].map(([k, t]) => `<button data-act="goodrange" data-k="${k}" class="${range === k ? 'on' : ''}" aria-pressed="${range === k}">${t}</button>`).join('')}</div>${ch || '<p class="chart-empty">記録が増えるとグラフが出ます。</p>'}<div class="stack"><button data-act="sheet" data-k="${g === 'know' ? 'era' : 'market'}">${g === 'know' ? '研究を開く' : '市場を開く'}</button></div>`;
      },
      warend() {
        const w = W(), i = w.s.me, r = c.report(); if (!r) return `${back('戦争の結果', '閉じる')}<p>記録がありません。</p>`; const A = r.a.includes(i), my = A ? r.sa : r.sd, en = A ? r.sd : r.sa, nm = l => l.map(j => w.s.nat[j].name).join('・'), sc = A ? r.score : -r.score, T = r.terms || {}, mine = A ? r.a : r.d;
        const got = (T.regs || []), giv = (T.give || []), byMe = mine.includes(T.by), gain = byMe ? got : giv, loss = byMe ? giv : got, bits = []; if (gain.length) bits.push(`<span class="ok">獲得：${gain.map(k => w.rname(k)).join('・')}</span>`); if (loss.length) bits.push(`<span class="ng">割譲：${loss.map(k => w.rname(k)).join('・')}</span>`); if (T.gold) bits.push(`賠償金 ${T.gold}（${byMe ? '受け取り' : '支払い'}）`); if (T.vassal >= 0) bits.push(`${w.s.nat[T.vassal].name}が属国に`); if (r.how === 'dead') bits.push('相手の国が滅びました'); if (!bits.length) bits.push('領土の変化なし');
        const row = (t, a, b, big) => `<div class="cmp"><b>${a}</b><span>${t}</span><b>${b}</b></div>`, m = v => men(v) + '名', L = r.log || [], span = Math.max(0, w.yearAt(r.e1) - w.yearAt(r.e0)), title = gain.length > loss.length || T.vassal >= 0 && T.vassal !== i && byMe ? '勝利' : loss.length > gain.length || T.vassal === i ? '敗北' : sc > 20 ? '優勢のうちに終結' : sc < -20 ? '劣勢のうちに終結' : '引き分け', x = L.map(p => p[0]);
        return `<h1 class="${title === '勝利' ? 'ok' : title === '敗北' ? 'ng' : ''}">${title}</h1><p>${nm(mine)} 対 ${nm(A ? r.d : r.a)}　${span < 1 ? Math.max(1, Math.round(span * 12)) + 'か月' : (span < 10 ? Math.round(span * 10) / 10 : Math.round(span)) + '年'}の戦争</p><p>${bits.join('　')}</p>
          <div class="cmp head"><b>自国側</b><span></span><b>敵側</b></div>${row('戦死', m(my.lost), m(en.lost))}${row('守備隊の損失', m(my.gar), m(en.gar))}${row('戦いの勝利', my.win + '回', en.win + '回')}${row('占領した地域', my.regs, en.regs)}${row('開戦時の兵力', m(A ? r.ap : r.dp), m(A ? r.dp : r.ap))}${row('終戦時の兵力', m(A ? r.a1 : r.d1), m(A ? r.d1 : r.a1))}
          ${L.length > 1 ? G.chart({ label: '戦勝点（自国側から見た値）', x, at: v => `${Math.round(v / (x.at(-1) || 1) * 100)}%`, series: [{ name: '戦勝点', color: '#d9a441', data: L.map(p => A ? p[1] : -p[1]) }], zero: true, h: 140 }) + G.chart({ label: '兵力（名）', x, at: v => `${Math.round(v / (x.at(-1) || 1) * 100)}%`, series: [{ name: '自国側', color: BLUE, data: L.map(p => men(A ? p[2] : p[3])) }, { name: '敵側', color: ORANGE, data: L.map(p => men(A ? p[3] : p[2])) }], zero: true, h: 150 }) + '<small class="dim">横軸は開戦から終戦までの経過</small>' : ''}
          ${r.caps.length ? `<h3>占領の経過</h3><p>${r.caps.slice(-12).map(k => `${at(k.e)}年 ${w.s.nat[k.by].name}が${w.rname(k.r)}`).join('<br>')}</p>` : ''}<div class="stack"><button class="main" data-act="warendok">閉じる</button></div>`;
      },
      menu: () => { const w = W(), G1 = G.sfx, k = w.s.cmd || 'big'; return `${back('設定')}<h3>自国の戦闘</h3><div class="seg">${[['big', '大事な戦いのみ'], ['all', 'すべて指揮'], ['none', 'すべて自動']].map(([v, t]) => `<button data-act="cmd" data-k="${v}" class="${k === v ? 'on' : ''}" aria-pressed="${k === v}">${t}</button>`).join('')}</div><p class="dim">大事な戦い：首都の攻防、自軍の3割以上が加わる戦い、兵力が近い大軍どうしの戦い</p><div class="stack"><button data-act="sound">効果音：${G1.on ? 'オン' : 'オフ'}</button><button data-act="savenow">いま保存する</button><button data-act="sheet" data-k="help">遊び方</button><button data-act="quit">保存してタイトルへ</button></div>`; },
    };
    const ACT = {
      study(d) { const w = W(); if (c.say(w.setStudy(w.s.me, d.k), `「${N[d.k].name}」を先に進めます`)) c.draw(); },
      studytab(d) { tab = d.k; c.draw(); }, studyauto() { const w = W(), n = me(); if (n.sw) w.setShare(w.s.me, null); else w.setShare(w.s.me, { ...w.studyShare(w.s.me) }); c.draw(); },
      studyw(d) { const w = W(), s = { ...w.studyShare(w.s.me) }; s[d.k] = Math.max(0, Math.min(.85, Math.round((s[d.k] + .1 * d.q) * 20) / 20)); const rest = F.filter(f => f !== d.k), t = rest.reduce((a, f) => a + s[f], 0); for (const f of rest) s[f] = t ? s[f] / t * (1 - s[d.k]) : (1 - s[d.k]) / rest.length; c.say(w.setShare(w.s.me, s)); c.draw(); },
      goodpick(d) { good = d.k; c.draw(); }, goodrange(d) { range = d.k; c.draw(); }, cmd(d) { W().s.cmd = d.k; c.draw(); },
    };
    document.addEventListener('change', e => { if (e.target.dataset?.study === 'era') { era = +e.target.value; c.draw(); } });
    return { SHEET, ACT, reset() { era = null; tab = 'mil'; }, effText };
  };
})(globalThis.MS);
