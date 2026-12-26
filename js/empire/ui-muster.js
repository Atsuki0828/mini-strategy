/* 編制の画面：編制の一覧・徴兵・組み立て・部隊の編制替え。ui.js から部品（c）を受け取って組み立てる */
(function (G) {
  const E = G.E, T = E.MUSTER, GEAR = E.GEAR;
  G.musterParts = c => {
    const W = () => c.w(), me = () => W().s.me, { ico, esc, men, cost, dur, gearArt, gearText, annual } = c, KINDS = Object.keys(T.KIND);
    const blank = () => ({ kind: 'foot', body: '', tr: 1, g: E.fitG([null]) }), st = { t: blank(), from: null, name: '', old: false, open: null };
    const icon = s => ico(`unit|${s.role}|${s.era}|${W().s.nat[me()].color}|${W().lookOf(s)}`, 96), pct = v => Math.round(v * 100) + '%';
    const parts = t => { const n = t.g.map((k, s) => k === '-' ? '' : k ? GEAR[k].name : s || t.body ? '' : ''); const l = n.filter(Boolean); return l.length ? l.join('・') + (t.g.some((k, s) => !k && s) ? '・ほかはおまかせ' : '') : '装備はおまかせ'; };
    const about = s => { const w = W(), i = me(); return `<small>${T.TRAIN[s.tr].name}・熟練度${T.TRAIN[s.tr].xp + 1}から・有利 ${s.beats ? E.ROLE[s.beats].name : 'なし'}${s.trait ? '・' + s.trait : ''}${s.doctrine?.name ? '・' + s.doctrine.name : ''}</small>`; };
    /* 登録前の案も含めて、費用と時間を出す */
    const price = s => { const w = W(), i = me(), k = E.SKILL[G.Battle.shapeOf(s.chassis, s.role, s.era, GEAR[s.g[0]] ? s.g[0] : undefined)]?.train || 1; return { cost: w.specCost(i, s), time: s.train * k, slow: k > 1 }; };

    function card(t) {
      const w = W(), i = me(), s = w.C(t.k), p = price(s), up = w.better(i, t.k), l = w.unitsOf(i, t.k), old = w.unitsOf(i, t.k, true), er = w.specialistError(i, c.base(), t.k), num = l.reduce((v, a) => v + G.World.sum(a.u), 0), names = up ? up.g.filter((k, j) => k && k !== t.g[j]).map(k => GEAR[k].name).join('・') : '';
      return `<article class="corps tplcard"><div>${icon(s)}</div><div><b>${esc(s.name)}</b>${num ? ` <small>${l.length}隊 ${men(num)}名</small>` : ''}<small>${parts(t)}</small>${about(s)}<div>${cost(p.cost)}　<small>${dur(p.time)}</small></div>${t.roll ? `<small class="ok">旧式の${old.length}隊を順に更新しています</small>` : ''}
        <div class="tplacts"><button data-act="tpledit" data-k="${t.k}">編集</button>${up ? `<button class="on" data-act="tplup" data-k="${t.k}">${names}に更新</button>` : old.length && !t.roll ? `<button class="on" data-act="tplup" data-k="${t.k}">旧式の${old.length}隊を更新</button>` : ''}<button data-act="tpldrop" data-k="${t.k}">消す</button></div></div>
        <div><button class="main" data-act="tplgo" data-k="${t.k}" ${er ? 'disabled' : ''}>訓練</button>${er ? `<small>${er}</small>` : ''}</div></article>`;
    }
    function page() {
      const w = W(), i = me(), l = w.tpls(i), rec = w.reco(i).map((x, j) => ({ ...x, j })).filter(x => !l.some(t => w.same(t, x.t)));
      return `<div class="equipment-row"><b>自分の編制　${l.length} / ${T.MAX}</b><button class="main" data-act="tplnew">＋ 新しく作る</button></div><div class="equipment-list troops">${l.map(card).join('') || '<p>まだありません。おすすめから選ぶか、新しく作りましょう。</p>'}</div>
        ${rec.length ? `<details data-d="reco" ${l.length < 4 ? 'open' : ''}><summary>今の時代のおすすめ　${rec.length}</summary><div>${rec.map(({ tag, t, j }) => { const s = w.draft(t), p = price(s); return `<article class="corps tplcard"><div>${icon(s)}</div><div><b>${esc(s.name)}</b> <small class="ok">${tag}</small><small>${parts(t)}</small>${about(s)}<div>${cost(p.cost)}　<small>${dur(p.time)}</small></div></div><div><button data-act="tpladd" data-k="${j}">追加</button><button data-act="tpltweak" data-k="${j}">手直し</button></div></article>`; }).join('')}</div></details>` : ''}`;
    }
    /* 地図の「徴兵」に並べる札 */
    function cards(r) {
      const w = W(), i = me(), l = w.tpls(i), rec = l.length > 3 ? [] : w.reco(i).map((x, j) => ({ ...x, j })).filter(x => !l.some(t => w.same(t, x.t))).slice(0, 4 - l.length), one = (s, attr, sub = '') => `<button class="card" ${attr}>${ico(`unit|${s.role}|${s.era}|${w.s.nat[i].color}|${w.lookOf(s)}`, 96, 'p')}<span>${esc(s.name)}</span>${sub}${cost(price(s).cost)}</button>`;
      return l.map(t => one(w.C(t.k), `data-act="tplgo" data-k="${t.k}" data-r="${r}"`)).join('') + rec.map(x => one(w.draft(x.t), `data-act="tplrec" data-k="${x.j}" data-r="${r}"`, '<span class="gc">おすすめ</span>')).join('') + '<button class="card" data-act="mdept" data-k="troops"><span style="font-size:24px">＋</span><span>編制を作る</span></button>';
    }

    // ---- 組み立て -----------------------------------------------------
    const SOFT = /両手|撃つ武器と|重すぎ/;
    function choices(slot) {
      const w = W(), i = me(), t = st.t, n = w.s.nat[i], l = []; for (const k in GEAR) { const g = GEAR[k]; if (g.slot !== slot && !(slot === 7 && E.SIDE[k] && k !== t.g[0]) || !w.gearOpen(i, k)) continue; const e = w.partError(t, slot, k); if (e && !SOFT.test(e)) continue; l.push({ k, g, e }); }
      l.sort((a, b) => b.g.era - a.g.era); const fresh = l.filter(x => x.g.era >= n.era - 1 || x.k === t.g[slot]), show = st.old || !fresh.length ? l : fresh, cur = t.g[slot] || '';
      const btn = (k, name, sub, e, art) => `<button data-act="tplpart" data-s="${slot}" data-k="${k}" class="gearpick ${cur === k ? 'on' : ''}" aria-pressed="${cur === k}" ${e ? 'disabled' : ''}>${art || ''}<span>${name}<small>${e || sub}</small></span></button>`;
      return `<div class="gearpicks">${slot || t.body ? btn('', 'おまかせ', slot ? '研究に合わせて一番良い物' : '元からの武器') + (slot ? btn('-', 'なし', '身軽で安い') : '') : ''}${show.map(({ k, g, e }) => btn(k, g.name, gearText(g), e, gearArt(k))).join('')}</div>${show.length < l.length ? `<button data-act="tplold">古い時代の物も出す（ほか${l.length - show.length}）</button>` : ''}`;
    }
    function sheet() {
      const w = W(), i = me(), t = st.t, B = w.bodies(i, t.kind), need = !['foot', 'horse'].includes(t.kind), err = w.tplError(i, { ...t, name: st.name }), can = t.body || GEAR[t.g[0]], s = can && !w.partError(t, 0, t.g[0]) ? w.draft({ ...t, name: '' }) : null, p = s && price(s), from = st.from && w.newest(st.from);
      const sec = (slot) => { const k = t.g[slot]; return `<details data-d="tplg${slot}" ${st.open === slot || slot === 0 && !can ? 'open' : ''}><summary><span>${E.SLOTS[slot]}</span><span class="pickd">${k === '-' ? 'なし' : k ? GEAR[k].name : slot || t.body ? 'おまかせ' : '選んでください'}</span></summary><div>${choices(slot)}</div></details>`; };
      return `${c.back(from ? '編制を直す' : '編制を作る')}
        <h3>兵の種類</h3><div class="seg" role="group">${KINDS.map(k => `<button data-act="tplkind" data-k="${k}" class="${t.kind === k ? 'on' : ''}" aria-pressed="${t.kind === k}" ${w.kindOpen(i, k) ? '' : 'disabled'}>${T.KIND[k].name}</button>`).join('')}</div>
        ${need || B.length ? `<div class="pick">${need ? '' : `<button data-act="tplbody" data-k="" class="${t.body ? '' : 'on'}">${t.kind === 'horse' ? '馬' : '武器で決める'}</button>`}${B.sort((a, b) => b.era - a.era).map(b => `<button data-act="tplbody" data-k="${b.key}" class="${t.body === b.key ? 'on' : ''}" aria-pressed="${t.body === b.key}">${b.name}<small>${b.civ ? b.civ + '固有・' + b.doctrine.name : E.ERA[b.era].name + '・' + b.trait}</small></button>`).join('')}</div>` : ''}
        <h3>訓練</h3><div class="seg trainseg" role="group">${T.TRAIN.map((x, j) => `<button data-act="tpltr" data-k="${j}" class="${t.tr === j ? 'on' : ''}" aria-pressed="${t.tr === j}" ${w.trainOpen(i, j) ? '' : 'disabled'}>${x.name}<small>${w.trainOpen(i, j) ? `熟練度${x.xp + 1}から・${x.desc}` : `「${E.STUDY.NODE[T.ELITE].name}」の研究が必要`}</small></button>`).join('')}</div>
        <h3>装備</h3>${sec(0)}${can ? `<details data-d="tplmore" ${st.open > 0 || t.g.some((k, s) => s && k) ? 'open' : ''}><summary><span>ほかの装備</span><span class="pickd">${(l => l ? l + 'か所を指定' : 'すべておまかせ')(t.g.filter((k, s) => s && k).length)}</span></summary><div>${w.slotsFor(t).slice(1).map(sec).join('')}</div></details>` : ''}
        <h3>名前</h3><div class="naming"><input id="tplName" value="${esc(st.name)}" maxlength="12" aria-label="編制の名前" placeholder="${s ? esc(s.name) : '空欄なら自動'}"></div>${from && w.unitsOf(i, from.k).length ? '<small>今いる部隊は前の版のまま残ります。一覧の「更新」を押すと、順に新しい版へ変わります。</small>' : ''}
        <div class="tplsum">${s ? icon(s) : ''}<div>${s ? `<b>${esc(st.name || s.name)}</b><small>攻撃 ${pct(s.atk)}　耐久 ${pct(s.hp)}　移動 ${pct(s.speed)}　${s.range >= 55 ? '射程' : '間合い'} ${s.range}</small><small>有利 ${s.beats ? E.ROLE[s.beats].name : 'なし'}　俸給 金${annual(s.fee * w.m(i, 'upkeep'))}/年　訓練 ${dur(p.time)}${p.slow ? '（弓・投石は長い）' : ''}</small>${cost(p.cost)}` : ''}${err ? `<small class="ng">${err}</small>` : ''}</div><button class="main" data-act="tplsave" ${err ? 'disabled' : ''}>保存</button></div>`;
    }
    /* 部隊の画面に出す、編制と編制替えの行 */
    function squad(a) {
      const w = W(), i = me(), s = w.C(a.corps), l = w.tpls(i).filter(t => t.k !== a.corps); if (a.ref) return `<div class="equipment-row"><span>「${esc(w.C(a.ref.k)?.name || '')}」への訓練中　${Math.round(100 * (1 - a.ref.left / a.ref.tot))}%${w.readyError(i, a) ? '（自領で待機すると進みます）' : `　残り${dur(a.ref.left)}`}</span><button data-act="refitno" data-k="${a.id}">やめる</button></div>`;
      const key = l.some(t => t.k === st.to) ? st.to : l[0]?.k, er = key && w.refitError(i, a.id, key);
      return `<div class="equipment-row"><span>編制　${s ? `${esc(s.name)}${s.tpl?.old ? '（旧式）' : ''}` : '通常兵（編制なし）'}${a.green > w.s.e ? `　<b class="ng">弓に不慣れ　残り${dur(a.green - w.s.e)}</b>` : ''}</span></div>${l.length ? `<label class="divto">編制を変える<select id="refitTo">${l.map(t => `<option value="${t.k}" ${t.k === key ? 'selected' : ''}>${esc(w.C(t.k).name)}</option>`).join('')}</select><button data-act="refitgo" data-id="${a.id}" data-k="${key}" ${er ? 'disabled' : ''}>変える</button></label><small>${cost(w.refitCost(i, a, key))}　${dur(w.refitTime(a, key))}${er ? `　<span class="ng">${er}</span>` : ''}</small>` : ''}`;
    }
    document.addEventListener('input', e => { if (e.target.id === 'tplName') st.name = e.target.value; });
    document.addEventListener('change', e => { if (e.target.id === 'refitTo') { st.to = e.target.value; c.draw(); } });
    const start = (t, from, name = '') => { Object.assign(st, { t: { kind: t.kind, body: t.body || '', tr: t.tr, g: [...t.g] }, from, name, old: false, open: null }); c.open('tpl'); };
    /* 種類や武器を変えて合わなくなった品は、おまかせに戻す */
    const fix = () => { const w = W(); for (const s of E.SLOTS.keys()) if (st.t.g[s] && st.t.g[s] !== '-' && w.partError(st.t, s, st.t.g[s])) st.t.g[s] = null; };
    const go = (k, r) => { const w = W(), n = w.C(k)?.name; if (c.say(w.enlist(me(), r, k), `${n}の訓練を予約しました`)) c.save(); c.refresh(); }, rec = j => W().reco(me())[j]?.t;
    const ACT = {
      tplnew() { start(blank(), null); st.open = 0; c.draw(); }, tpledit(d) { const t = W().newest(d.k); start(t, t.k, t.name || ''); }, tpltweak(d) { const t = rec(+d.k); if (t) start(t, null); },
      tpladd(d) { const t = rec(+d.k); if (!t) return; const r = W().saveTpl(me(), t); c.say(r.err, '編制に加えました'); c.save(); c.draw(); }, tplgo(d) { go(d.k, d.r === undefined ? c.base() : +d.r); }, tplrec(d) { const t = rec(+d.k); if (!t) return; const k = W().ensureTpl(me(), t); if (k) go(k, +d.r); },
      tplup(d) { c.say(W().upgradeTpl(me(), d.k), W().unitsOf(me(), d.k).length ? '部隊を1隊ずつ、金に余裕があるときに更新します' : '編制を更新しました'); c.save(); c.draw(); }, tpldrop(d) { if (!c.sure('tpl' + d.k, 'もう一度押すと、この編制を消します（部隊は残ります）')) return; c.say(W().dropTpl(me(), d.k), '編制を消しました'); c.draw(); },
      tplkind(d) { if (st.t.kind === d.k) return; const need = !['foot', 'horse'].includes(d.k); st.t = { ...blank(), kind: d.k, tr: st.t.tr }; if (need) st.t.body = W().bodies(me(), d.k).sort((a, b) => b.era - a.era || !!b.civ - !!a.civ)[0]?.key || ''; st.open = need ? null : 0; c.draw(); }, tplbody(d) { st.t.body = d.k; st.t.g = E.fitG([null]); st.open = d.k ? null : 0; c.draw(); }, tpltr(d) { st.t.tr = +d.k; c.draw(); },
      tplpart(d) { st.t.g[+d.s] = d.k || null; fix(); st.open = +d.s; c.draw(); }, tplold() { st.old = true; c.draw(); },
      tplsave() { const r = W().saveTpl(me(), { ...st.t, name: st.name.trim() }, st.from); if (!c.say(r.err, '編制を保存しました')) return; c.save(); c.office('troops'); },
      refitgo(d) { if (c.say(W().refit2(me(), +d.id, d.k), '編制を変える訓練を始めました')) c.save(); c.draw(); }, refitno(d) { c.say(W().cancelRefit(me(), +d.k), 'やめました。資源が戻ります'); c.draw(); },
    };
    return { page, cards, sheet, squad, ACT };
  };
})(globalThis.MS);
