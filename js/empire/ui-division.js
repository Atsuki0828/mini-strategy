/* 師団の画面。ui.js から部品（c）を受け取って組み立てる */
(function (G) {
  const E = G.E;
  G.divisionParts = c => {
    const W = () => c.w(), { men, esc, ico } = c, sum = G.World.sum, st = { pick: new Set(), name: '', key: '' };
    const role = u => E.ROLES.reduce((b, r) => u[r] > u[b] ? r : b, 'inf'), tot = l => l.reduce((o, a) => { for (const k of E.ROLES) o[k] += a.u[k]; return o; }, { inf: 0, rng: 0, cav: 0, sie: 0 });
    const mix = l => { const u = tot(l); return E.ROLES.filter(k => men(u[k])).map(k => `${E.ROLE[k].name}<strong>${men(u[k])}</strong>`).join('・'); };
    const icon = a => { const w = W(), k = role(a.u); return ico(`unit|${k}|${w.unitEra(a, k)}|${w.s.nat[a.own].color}|${w.lookOf(a.corps)}`, 96); };
    const row = (a, btn) => { const w = W(); return `<div class="deal">${icon(a)}<div><b>${esc(w.squadName(a))}</b><small>${men(sum(a.u))}名・士気 ${Math.round(a.mor * 100)}%・熟練度 ${(1 + (a.xp || 0)).toFixed(1)}</small></div>${btn}</div>`; };
    const field = (v, ph) => `<input id="divName" value="${esc(v)}" maxlength="12" aria-label="師団名" placeholder="${esc(ph)}">`;
    const naming = () => { const e = document.querySelector('#divName'); return e ? e.value : ''; };

    /* arg: 'd番号' なら編成ずみの師団、'r番号' ならその地域で新しく作る */
    function sheet() {
      const w = W(), i = w.s.me, key = String(c.arg()), id = +key.slice(1);
      if (key !== st.key) { st.key = key; st.name = ''; st.pick = new Set(key[0] === 'r' ? w.loose(i, id).map(a => a.id) : []); }
      if (key[0] === 'd') {
        const d = w.division(id), l = w.squads(id); if (!d || !l.length) return `${c.back('師団')}<p>この師団はなくなりました。</p>`; const a = l[0], near = w.loose(i, a.r), fight = l.some(x => x.bat), idle = !fight && !a.path.length && !(a.flee > 0);
        return `${c.back('師団')}<h2 class="divhead">${esc(d.name)}　<small>${men(w.divMen(id))}名・${w.rname(a.r)}・${fight ? '交戦中' : a.path.length ? '行軍中' : a.flee > 0 ? '退却中' : '待機中'}</small></h2><p>${mix(l)}</p>
          <h3>分隊　<small>${l.length}隊</small></h3>${l.map(x => row(x, `<button data-act="divedit" data-k="${x.id}">装備</button><button data-act="divleave" data-k="${x.id}" ${fight ? 'disabled' : ''}>外す</button>`)).join('')}
          ${idle && new Set(l.map(x => x.corps || '')).size < l.length ? '<button data-act="divfuse">同じ兵科の分隊をまとめる</button>' : ''}
          <h3>加えられる分隊</h3>${near.length ? near.map(x => row(x, `<button class="main" data-act="divjoin" data-k="${x.id}" ${idle ? '' : 'disabled'}>加える</button>`)).join('') : '<p>同じ地域で待機している分隊がありません。</p>'}
          <h3>名前</h3><div class="naming">${field(d.name, '師団名')}<button data-act="divname">改名</button></div>
          <div class="stack two"><button data-act="goarm" data-k="${a.id}">地図へ</button><button class="warn" data-act="divbreak" ${fight ? 'disabled' : ''}>師団を解く</button></div>
          <p class="tip">師団は一番遅い分隊に合わせて進みます。兵科を組み合わせても、強さの補正はありません。</p>`;
      }
      const l = w.loose(i, id), on = l.filter(a => st.pick.has(a.id));
      return `${c.back('師団を編成')}<p>${w.rname(id)}で待機中の分隊から選びます。兵科・装備・熟練度は分隊ごとに残り、いつでも外せます。</p>${l.map(a => row(a, `<button data-act="divpick" data-k="${a.id}" class="${st.pick.has(a.id) ? 'on' : ''}" aria-pressed="${st.pick.has(a.id)}">${st.pick.has(a.id) ? '入れる ✓' : '入れない'}</button>`)).join('') || '<p>待機中の分隊がありません。</p>'}
        <h3>名前</h3><div class="naming">${field(st.name, w.divName(i))}</div><p>${on.length ? `合計 ${men(on.reduce((v, a) => v + sum(a.u), 0))}名　${mix(on)}` : ''}</p>
        <button class="main" style="width:100%" data-act="divmake" ${on.length < 2 ? 'disabled' : ''}>${on.length < 2 ? '分隊を2つ以上選んでください' : `${on.length}隊で師団を編成する`}</button>`;
    }
    /* 地図で師団を選んだときの下の欄 */
    function panel(a, close) {
      const w = W(), i = w.s.me, d = w.division(a.div), l = w.mates(a), g = w.s.reg[a.r], hc = w.ctrl(a.r), foe = hc >= 0 && w.hos[i][hc], fight = l.find(x => x.bat), dp = w.depth(a), n = l.reduce((v, x) => v + sum(x.u), 0), mor = l.reduce((v, x) => v + x.mor * sum(x.u), 0) / (n || 1), big = l.reduce((b, x) => sum(x.u) > sum(b.u) ? x : b), lost = l.reduce((v, x) => v + (w.lost(x) || 0), 0), si = foe && !fight ? w.siegeInfo(a.r) : null, dig = Math.min(...l.map(x => x.dig || 0));
      return `<div class="ph">${icon(big)}<div><b>${esc(d.name)}　${men(n)}名</b><p>${l.length}隊　${mix(l)}</p><p><span data-tip="mor">士気 ${Math.round(mor * 100)}%</span>・<span data-tip="sup:${a.id}" class="${dp > 1 ? 'ng' : 'ok'}">補給距離 ${dp}地域${lost ? `・補充待ち${men(lost)}名` : ''}</span>${w.digLevel(i) && !fight && !a.path.length && dig ? `・<span data-tip="dig">塹壕 ${Math.round(dig * 100)}%</span>` : ''}・${fight ? '交戦中' : a.path.length ? `${w.rname(a.path.at(-1))}へ行軍中` : si ? `<span data-tip="gar:${a.r}" class="${si.ok ? '' : 'ng'}">${si.ok ? `包囲${Math.round(si.p * 100)}%・守備隊${men(si.gar)}名・約${c.durT(si.eta)}で落ちる` : `守備隊${men(si.gar)}名に対して兵が足りず包囲が進みません`}</span>` : '<strong>行き先の地域をタップ</strong>'}</p></div>${close}</div>
        <div class="acts">${fight ? `<button class="main" data-act="battle" data-k="${fight.bat}">戦況を見る</button><button class="warn" data-act="flee">退却</button>` : `${foe && !a.path.length ? `<button class="main" data-act="assault" data-tip="txt:守備隊と正面から戦います。勝てばすぐ占領でき、負けても守備隊は減ります">強襲する<small>勝率約${Math.round(w.assaultOdds(i, a.r) * 100)}%</small></button>` : ''}${a.path.length ? '<button data-act="halt">止まる</button>' : ''}<button data-act="divopen" data-k="d${a.div}">編成と装備</button><button data-act="rein" aria-pressed="${!a.norein}" data-tip="txt:オンの間、兵営を持つ国の部隊は自国の領土で止まると、資源を払って減った兵を補充します">補充${a.norein ? 'オフ' : 'オン'}</button>`}</div>`;
    }
    /* 部隊一覧の並び。師団ごとに見出しを付ける */
    function rows(l, line) { const w = W(), i = w.s.me, one = l.filter(a => !a.div); return w.divsOf(i).map(d => { const m = l.filter(a => a.div === d.id); return m.length ? `<button class="roll divroll" data-act="divopen" data-k="d${d.id}"><span><b>${esc(d.name)}</b><small>${w.rname(m[0].r)}　${m.length}隊　編成を開く</small></span><strong>${men(w.divMen(d.id))}名</strong></button><div class="divin">${m.map(line).join('')}</div>` : ''; }).join('') + (one.length && one.length < l.length ? '<small class="divsep">師団に入っていない分隊</small>' : '') + one.map(line).join(''); }
    /* 分隊の画面に出す所属の行 */
    function belong(a) { const w = W(), d = w.division(a.div), wait = w.division(a.want), n = w.loose(a.own, a.r).length; return `<div class="equipment-row"><span>所属　${d ? esc(d.name) : wait ? `${esc(wait.name)}への合流待ち` : '師団なし'}</span>${d ? `<button data-act="divopen" data-k="d${d.id}">師団を開く</button>` : `<button data-act="divopen" data-k="r${a.r}" ${n > 1 && !a.path.length && !a.bat ? '' : 'disabled'}>${n > 1 ? '師団を編成' : '同じ地域に待機分隊が2つ必要'}</button>`}</div>`; }
    /* 徴兵した兵の配属先 */
    function dest(r) { const w = W(), i = w.s.me, l = w.divsOf(i), g = w.s.reg[r]; if (!l.length) return ''; const v = g.todiv === undefined ? 'auto' : String(g.todiv); return `<label class="divto">新兵の配属先<select data-divto="${r}">${[['auto', '自動（ここで待機中の師団へ）'], ['0', '師団に入れない'], ...l.map(d => [String(d.id), `${d.name}（${w.rname(w.squads(d.id)[0].r)}）`])].map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>${g.todiv && !w.postFor(i, r)?.here ? '<small>師団が離れているので、新兵はここで待ち、師団が来ると合流します。</small>' : ''}`; }
    document.addEventListener('change', e => { const r = e.target.dataset?.divto; if (r === undefined) return; c.say(W().setPost(W().s.me, +r, e.target.value)); c.draw(); c.panel(); });
    document.addEventListener('input', e => { if (e.target.id === 'divName') st.name = e.target.value; });
    const id = () => +String(c.arg()).slice(1), me = () => W().s.me, done = (r, m) => { const ok = c.say(r, m); c.draw(); return ok; };
    const ACT = {
      divopen(d) { c.open('div', d.k); }, divpick(d) { st.pick.has(+d.k) ? st.pick.delete(+d.k) : st.pick.add(+d.k); c.draw(); },
      divmake() { const w = W(), ids = w.loose(me(), id()).filter(a => st.pick.has(a.id)).map(a => a.id); if (c.say(w.makeDiv(me(), ids, st.name.trim()), '師団を編成しました')) { c.select(ids[0]); c.open('div', 'd' + w.s.div.at(-1).id); } },
      divjoin(d) { done(W().joinDiv(me(), +d.k, id()), '師団に加えました'); }, divleave(d) { done(W().leaveDiv(me(), +d.k), '師団から外しました'); }, divname() { done(W().renameDiv(me(), id(), naming()), '師団名を変更しました'); },
      divfuse() { const w = W(), l = w.squads(id()); if (!l.length) return; for (const k of new Set(l.map(a => a.corps))) w.merge(l[0].r, me(), k, id()); c.say(null, '同じ兵科の分隊をまとめました'); c.draw(); },
      divbreak() { if (!c.sure('div' + id(), 'もう一度押すと師団を解きます（分隊は残ります）')) return; if (c.say(W().breakDiv(me(), id()), '師団を解きました')) c.open('army'); }, divedit(d) { c.edit(+d.k); },
    };
    return { sheet, panel, rows, belong, dest, ACT };
  };
})(globalThis.MS);
