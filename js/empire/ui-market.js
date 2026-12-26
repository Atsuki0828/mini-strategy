/* 市場・財政・資源の画面。ui.js から部品（c）を受け取って組み立てる */
(function (G) {
  const E = G.E, M = E.MARKET, GOLD = '#d9a441', BLUE = '#3987e5', ORANGE = '#d95926', GROUPS = Object.keys(E.GROUP);
  const inGroup = k => E.GOODS.filter(g => g !== 'gold' && E.GOOD[g].group === k);
  G.marketSheets = c => {
    const { back, ico, fmt, net } = c, LD = () => c.ledger, W = () => c.w(), me = () => W().s.nat[W().s.me]; let tab = 'goods', lot = 20, range = 'rec', good = 'food';
    const pc = v => Math.round(v * 100) + '%', at = e => { const y = Math.round(W().yearAt(e)); return y < 0 ? '前' + -y : '' + y; }, p2 = v => v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toFixed(2);
    const seg = (act, list, cur, label) => `<div class="seg" role="group" aria-label="${label}">${list.map(([k, t]) => `<button data-act="${act}" data-k="${k}" class="${String(k) === String(cur) ? 'on' : ''}" aria-pressed="${String(k) === String(cur)}">${t}</button>`).join('')}</div>`;
    const tabs = () => seg('mtab', [['goods', '市場'], ['route', '交易路'], ['money', '財政']], tab, '画面の切り替え');
    /* 国内の物価を基準と比べた言葉。色だけに頼らない */
    const level = g => { const n = me(), v = n.price[g] / E.GOOD[g].price; return v > 1.7 ? ['高騰', 'ng'] : v > 1.2 ? ['高い', 'ng'] : v < .7 ? ['安い', 'ok'] : ['', '']; };
    function row(g) {
      const w = W(), i = w.s.me, n = me(), name = E.GOOD[g].name, q = w.flow(i)[g] || 0, S = w.quote(i, g, -(lot || Infinity)), B = w.quote(i, g, lot || Infinity), t = n.mk?.[g] || 0, [lv, cl] = level(g), pol = w.policy(i, g), keep = n.keep[g];
      const tag = [Math.abs(t) > .03 ? `${t > 0 ? '輸入' : '輸出'} ${net(Math.abs(t)).replace('+', '')}/年` : '', keep ? `${keep}を維持${n.kf?.[g] ? '（金か倉が足りない）' : ''}` : '', pol !== 'auto' ? M.POLICY[pol] : '', w.tight(i, g) > .05 ? `世界の${Math.round(w.tight(i, g) * 100)}%が売ってくれない` : '', w.sellers(i, g).length ? `${w.sellers(i, g).slice(0, 2).map(j => w.s.nat[j].name).join('・')}から安く買える` : '', LD().over(i, g) ? `約${LD().over(i, g)}で尽きる（主に${LD().cause(i, g)}）` : '', w.barred(i, g) ? '旧大陸と接触するまで輸入不可' : ''].filter(Boolean).join('・');
      return `<div class="quote">
        <button class="commodity" data-act="good" data-k="${g}" data-tip="res:${g}" aria-label="${name}の詳細">${ico('good|' + g)}<b>${name}</b></button>
        <div class="quantity">${fmt(n.stock[g])}<small class="${q < 0 ? 'ng' : 'ok'}">${net(q)}</small></div>
        <div class="quantity" data-tip="price:${g}">${p2(n.price[g])}${lv ? `<i class="lv ${cl}">${lv}</i>` : ''}<small>世界 ${p2(w.s.price[g] * n.infl)}</small></div>
        <button data-act="deal" data-k="${g}" data-q="-1" ${!S.n || lot && S.n < lot ? 'disabled' : ''} aria-label="${name}を${S.n}売る　金+${S.gold.toFixed(0)}">+${S.gold.toFixed(0)}</button>
        <button data-act="deal" data-k="${g}" data-q="1" ${!B.n || lot && B.n < lot ? 'disabled' : ''} aria-label="${name}を${B.n}買う　金−${B.gold.toFixed(0)}">−${B.gold.toFixed(0)}</button>
        ${tag ? `<small class="${n.kf?.[g] || LD().over(i, g) ? 'ng' : ''}">${tag}</small>` : ''}</div>`;
    }
    function goodsTab() {
      const w = W(), i = w.s.me, n = me(), later = E.GOODS.filter(g => g !== 'gold' && !w.unlocked(i, g));
      return `<p class="market-note">在庫が減ると商人が輸入し、余ると輸出します（おまかせ）。品目を押すと、どこで作られ何に使われたかの内訳、推移、方針が出ます。</p>
        <div class="marketbar">${seg('lot', [[20, '20ずつ'], [100, '100ずつ'], [0, '最大']], lot, '1回に売り買いする量')}<small data-tip="txt:通商相手が増えるほど手数料が下がり、商人が運べる量も増えます">手数料 約${pc(w.margin(i))}・商人の運ぶ量 1年${net(w.cargo(i) / 5).replace('+', '')}</small></div>
        ${GROUPS.map(k => { const l = inGroup(k).filter(g => w.unlocked(i, g)); return l.length ? `<section class="mgroup"><header><h3>${E.GROUP[k]}</h3><label data-tip="tariff">関税 <select data-tariff="${k}" aria-label="${E.GROUP[k]}の関税">${M.RATES.map(v => `<option value="${v}" ${n.tar[k] === v ? 'selected' : ''}>${v ? pc(v) : 'なし'}</option>`).join('')}</select></label></header>
          <div class="quote headings"><span>品目</span><span>在庫・年間</span><span>国内の値段</span><span>売る</span><span>買う</span></div>${l.map(row).join('')}</section>` : ''; }).join('')}
        <p class="market-note">蔵に入るのは各品目 ${fmt(w.storeLimit(i))} まで。4割を超えると少しずつ傷みます。関税が高いほど輸入が減って国内が高くなり、全体で30%を超えると外交も悪くなります。</p>
        <div class="li scholar">${ico('good|know')}<div><b>学者を招く</b><small>知識 +${w.knowLot(i)}。招くたびに費用が上がり、時間とともに戻ります。</small></div><button class="main" data-act="buyknow" ${n.stock.gold < w.knowPrice(i) ? 'disabled' : ''}>金${w.knowPrice(i)}</button></div>
        ${later.length ? `<details data-d="future"><summary>まだ扱えない品目（${later.length}）</summary><div class="future">${later.map(g => `<div class="commodity">${ico('good|' + g)}${E.GOOD[g].name}<small>${w.lockWhy(i, g)}</small></div>`).join('')}</div></details>` : ''}`;
    }
    const HOW = ['石器時代は借りる相手がいません。貢ぎ物が尽きると、兵が離れて不満が増えます。', '古代は貨幣の金を減らして（改鋳）穴を埋めます。やりすぎると物価と俸給が上がります。', '中世は商人から高い利息で借ります。返せないと信用を失い、最後は国家破産です。', '火薬時代は公債で借ります。信用が高いほど安く、多く借りられます。', '産業時代は国債で借り、足りない分は紙幣で払います。刷りすぎると物価が暴騰します。'];
    function moneyTab() {
      const w = W(), i = w.s.me, n = me(), b = w.books(i), per = w.perStep(), lim = w.debtLimit(i), R = w.s.rec, F = R?.fin, x = R?.e || [], yr = w.rate(i) / per, line = ([t, v, tip]) => Math.abs(v) < 1e-6 ? '' : `<div class="equipment-row" ${tip ? `data-tip="txt:${tip}"` : ''}>${t}<b class="${v < 0 ? 'ng' : 'ok'}">${net(v)}</b></div>`, ch = (label, k, o) => F?.[k]?.length > 1 ? G.chart({ label, x: x.slice(-F[k].length), at, h: 140, series: [{ name: label, color: GOLD, data: F[k] }], ...o }) : '';
      const step = Math.max(10, Math.round(lim * .2 / 10) * 10);
      return `<div class="kpi"><span>国庫の金<b>${fmt(n.stock.gold)}</b></span><span>1年の収支<b class="${b.sum < 0 ? 'ng' : 'ok'}">${net(b.sum)}</b></span>${n.era >= 2 || n.debt ? `<span>借金<b class="${n.debt ? 'ng' : ''}">${fmt(n.debt)}<small> / ${fmt(lim)}</small></b></span><span data-tip="txt:払い続けると上がり、未払いや借りすぎで下がります">信用<b>${Math.round(n.cred)}</b></span>` : ''}<span data-tip="txt:暮らしに要る品の値段。1.3倍を超えると不満が増えます">物価<b class="${n.cpi > 1.3 ? 'ng' : ''}">${n.cpi.toFixed(2)}倍</b></span>${n.infl > 1.01 ? `<span data-tip="txt:通貨を増やしすぎた分。物価と俸給が上がり、時間とともに落ち着きます">通貨の値下がり<b class="ng">${n.infl.toFixed(2)}倍</b></span>` : ''}</div>
        ${n.def > 0 ? `<p class="tip ng">国家破産の影響中です。あと${c.dur(n.def)}、借金ができず、産出 −15%・貿易は半分になります。</p>` : ''}${n.unpaid > .1 ? `<p class="tip ng">給料の${pc(n.unpaid)}が未払いです。士気が下がり、続くと兵が去ります。</p>` : ''}
        <p class="market-note">${HOW[n.era]}</p>
        <div class="stack two">${n.era >= 2 ? `<button data-act="borrow" data-k="${step}" ${lim - n.debt < 1 ? 'disabled' : ''}>金${Math.min(step, Math.max(0, Math.floor(lim - n.debt)))}を借りる<small>利息 年${(yr * 100).toFixed(yr < .1 ? 1 : 0)}%</small></button><button data-act="repay" ${n.debt > 0 && n.stock.gold >= 1 ? '' : 'disabled'}>借金を返す<small>${n.debt > 0 ? `金${fmt(Math.min(n.debt, n.stock.gold))}` : '借金なし'}</small></button>` : ''}${n.era >= 1 ? `<button class="warn" data-act="mint" ${n.infl >= E.FINANCE.MAX * .9 ? 'disabled' : ''}>${n.era >= 4 ? '紙幣を増刷する' : '貨幣を改鋳する'}<small>金 +${w.mintSize(i)}・通貨が値下がり</small></button>` : ''}${n.debt > 0 ? `<button data-act="autopay" aria-pressed="${n.autopay !== false}">余裕があれば返済：${n.autopay !== false ? 'する' : 'しない'}</button>` : ''}</div>
        <div class="books"><section><h3>収入（1年）</h3>${b.in.map(line).join('') || '<p>—</p>'}</section><section><h3>支出（1年）</h3>${b.out.map(line).join('') || '<p>—</p>'}</section></div>
        ${ch('国庫の金', 'gold', { zero: true })}${ch('物価（基準の何倍か）', 'cpi', { color: ORANGE })}${n.debt || F?.debt?.some(v => v > 0) ? ch('借金', 'debt', { zero: true }) : ''}`;
    }
    const SHEET = {
      market() { return `${back({ goods: '市場', route: '交易路', money: '財政' }[tab], '閉じる')}<div class="treasury"><strong data-tip="res:gold">${ico('good|gold')} 金　${fmt(me().stock.gold)} <small class="${(W().flow(W().s.me).gold || 0) < 0 ? 'ng' : 'ok'}">${net(W().flow(W().s.me).gold || 0)}/年</small></strong>${tabs()}</div>${tab === 'goods' ? goodsTab() : tab === 'route' ? c.trade.routesTab() : moneyTab()}`; },
      good() {
        const w = W(), i = w.s.me, n = me(), a = c.arg(); if (a && (E.GOOD[a] || a === 'know')) { good = a; c.clearArg(); } const g = good, G0 = E.GOOD[g], R = w.s.rec, H = w.s.hist, long = range === 'all', x = (long ? H?.e : R?.e) || [], q = w.flow(i)[g] || 0, keys = ['know', ...E.GOODS].filter(k => k === 'know' || w.unlocked(i, k));
        const many = (label, l, o = {}) => { l = l.filter(s => s.data?.length > 1); if (!l.length) return ''; const m = Math.min(...l.map(s => s.data.length)); return G.chart({ label, x: x.slice(-m), at, series: l.map(s => ({ ...s, data: s.data.slice(-m) })), ...o }); }, one = (label, data, o = {}) => many(label, [{ name: label, color: o.color || GOLD, data }], o), per = R?.e.map(e => w.perStep(e)) || [], yr = l => l?.map((v, k) => v / per[k + per.length - l.length]);
        const trade = g !== 'know' && g !== 'gold';
        const ch = g === 'know' ? one('1年に得る知識', long ? H?.nat[i].know.map((v, k) => v / w.perStep(H.e[k])) : yr(R?.net.know), { zero: true }) : one('在庫', long ? H?.stock[g] : R?.stock[g], { zero: true }) + (long ? '' : one('1年の増減', yr(R?.net[g]), { zero: true, color: BLUE })) + (trade ? many('値段（1個あたりの金）', [{ name: '国内', color: ORANGE, data: long ? H?.dom?.[g] : R?.dom?.[g] }, { name: '世界', color: BLUE, data: long ? H?.price[g] : R?.price[g] }]) + (long ? '' : one('1年の貿易（上が輸入、下が輸出）', yr(R?.trade?.[g]), { zero: true, color: BLUE })) : '');
        const fill = trade && n.fill[g] !== undefined && !['wood', 'stone'].includes(g) ? `<span>行き渡り<b class="${n.fill[g] < .8 ? 'ng' : 'ok'}">${pc(n.fill[g])}</b></span>` : '';
        const mill = Object.values(E.FAC).find(f => f.out === g && f.mill), from = Object.values(E.FAC).filter(f => f.use?.[g]).map(f => f.name), why = [mill ? `${mill.name}で、${Object.keys(mill.use).map(k => E.GOOD[k].name).join('と')}から作ります。` : '', from.length ? `${from.join('・')}の材料になります。` : ''].join('');
        return `${back(g === 'know' ? '知識の推移' : G0.name, '閉じる')}<div class="goodtabs">${keys.map(k => `<button data-act="goodpick" data-k="${k}" class="${k === g ? 'on' : ''}" aria-pressed="${k === g}" aria-label="${k === 'know' ? '知識' : E.GOOD[k].name}">${ico('good|' + k, 48)}<small>${k === 'know' ? '知識' : E.GOOD[k].name}</small></button>`).join('')}</div>
          <div class="kpi">${g === 'know' ? '' : `<span>在庫<b>${fmt(n.stock[g])}</b></span>`}<span>1年の増減<b class="${q < 0 ? 'ng' : 'ok'}">${net(q)}</b></span>${trade ? `<span>国内の値段<b>${p2(n.price[g])}</b></span><span>世界の値段<b>${p2(w.s.price[g] * n.infl)}</b></span>` : ''}${fill}</div>${why ? `<p class="market-note">${why}</p>` : ''}
          ${LD().panel(g)}
          ${trade ? `<h3>貿易の方針</h3>${seg('mpol', Object.entries(M.POLICY), w.policy(i, g), '貿易の方針')}<div class="keepbar"><span data-tip="txt:決めた量を保つよう自動で売り買いします。決めると、おまかせより優先されます">在庫を保つ</span>${seg('keep', [[0, 'なし'], [60, '60'], [150, '150'], [300, '300'], [600, '600'], [1200, '1200']], n.keep[g] || 0, '保つ量')}</div>` : ''}
          <h3>推移</h3>${seg('goodrange', [['rec', '最近'], ['all', '全期間']], range, '期間')}${ch || '<p class="chart-empty">記録が増えるとグラフが出ます。</p>'}<div class="stack"><button data-act="sheet" data-k="${g === 'know' ? 'era' : 'market'}">${g === 'know' ? '研究を開く' : '市場を開く'}</button></div>`;
      },
    };
    const say = (e, ok) => c.say(e, ok), ACT = {
      mtab(d) { tab = d.k; c.draw(); }, lot(d) { lot = +d.k; c.draw(); }, deal(d) { say(W().bulk(W().s.me, d.k, +d.q * (lot || Infinity))); c.draw(); },
      mpol(d) { say(W().setPolicy(W().s.me, good, d.k)); c.draw(); }, keep(d) { const n = me(); if (+d.k) n.keep[good] = +d.k; else delete n.keep[good]; c.draw(); },
      borrow(d) { const w = W(); say(w.borrow(w.s.me, +d.k), '金を借りました'); c.draw(); }, repay() { const w = W(); say(w.repay(w.s.me, Infinity), '借金を返しました'); c.draw(); }, mint() { const w = W(); say(w.mint(w.s.me), me().era >= 4 ? '紙幣を増刷しました' : '貨幣を改鋳しました'); c.draw(); }, autopay() { const n = me(); n.autopay = n.autopay === false; c.draw(); },
      goodpick(d) { good = d.k; c.draw(); }, goodrange(d) { range = d.k; c.draw(); }, money() { tab = 'money'; c.open('market'); },
    };
    document.addEventListener('change', e => { const k = e.target.dataset?.tariff; if (k) { const w = W(); say(w.setTariff(w.s.me, k, +e.target.value)); c.draw(); } });
    const TIP = (kind, arg) => { const w = W(), i = w.s.me, n = me(); if (kind === 'tariff') return '<h4>関税</h4><p>輸入品にかける税です。高いほど1個あたりの税は増えますが、商人の輸入が減り、国内の値段が上がります。10〜15%が収入の一番の目安です。</p>'; if (kind === 'price') { const g = arg, r = (a, b) => `<div class="tr"><span>${a}</span><b>${b}</b></div>`; return `<h4>${E.GOOD[g].name}の値段</h4>${r('国内', p2(n.price[g]))}${r('世界', p2(w.s.price[g] * n.infl))}${r('輸入すると', p2(w.buyPrice(i, g) * (1 + w.tariff(i, g))))}${r('輸出すると', p2(w.sellPrice(i, g)))}${r('手元に要る量', fmt(w.reserve(i, g)))}<p class="h">在庫が必要な量より少ないほど、国内の値段が上がります。輸入しても安い品だけを商人が運びます。</p>`; } return ''; };
    return { SHEET, ACT, TIP, reset() { tab = 'goods'; } };
  };
})(globalThis.MS);
