/* 品目ごとの収支の内訳の画面。ui-market.js と ui.js の吹き出しから使う */
(function (G) {
  const E = G.E;
  G.ledgerParts = c => {
    const { net } = c, W = () => c.w(), yr = v => net(Math.abs(v)).replace('+', '');
    const bar = (x, top, cl) => { const w = Math.max(2, Math.round(100 * x.v / top)), head = `<span class="lt">${x.t}</span><span class="lb ${cl}"><i style="width:${w}%"></i></span><b class="${cl}">${cl === 'ok' ? '+' : '−'}${yr(x.v)}</b>`; return x.sub.length ? `<details data-d="led${x.t}"><summary class="ledrow">${head}</summary><div class="ledsub">${x.sub.map(([t, v, r]) => `<button data-act="regopen" data-r="${r}"><span>${t}</span><b>${yr(v)}</b></button>`).join('')}</div></details>` : `<div class="ledrow">${head}</div>`; };
    const over = (i, g) => { const w = W(), t = w.runway(i, g); return Number.isFinite(t) && w.span(t) < 60 && t < 900 ? w.yrs(t) : ''; };
    /* 減っている理由になっている、いちばん大きな出 */
    const cause = (i, g) => W().breakdown(i, g).out[0]?.t || '';
    function panel(g) {
      const w = W(), i = w.s.me, n = w.s.nat[i], B = w.breakdown(i, g), top = Math.max(1e-9, ...B.in.map(x => x.v), ...B.out.map(x => x.v)), A = w.actual(g), left = g === 'know' ? '' : over(i, g), once = Object.keys(E.LEDGER).filter(k => Math.abs(A.by[k] || 0) > 1e-4).sort((a, b) => Math.abs(A.by[b]) - Math.abs(A.by[a]));
      const total = l => l.reduce((a, x) => a + x.v, 0), side = (name, l, cl) => `<section><h4><span>${name}</span><b class="${cl}">${cl === 'ok' ? '+' : '−'}${yr(total(l))}</b></h4>${l.map(x => bar(x, top, cl)).join('') || '<p class="market-note">ありません</p>'}</section>`;
      return `<h3>収支の内訳　<small>1年あたり</small></h3>${left ? `<p class="ledwarn">このままだと約${left}で尽きます。いちばん多い使い道は「${cause(i, g)}」です。</p>` : ''}<div class="ledger2">${side('入り', B.in, 'ok')}${side('出', B.out, 'ng')}</div><div class="ledsum"><span>ふだんの収支</span><b class="${B.sum < 0 ? 'ng' : 'ok'}">${net(B.sum)}/年</b></div>
        ${g === 'know' || A.n < 10 ? '' : `<details data-d="ledonce" ${once.length ? 'open' : ''}><summary><span>一時的な出入り</span><small style="margin-left:auto">直近 約${w.yrs(A.n)}の平均</small></summary><div>${once.map(k => `<div class="ledrow two"><span class="lt">${E.LEDGER[k]}</span><b class="${A.by[k] < 0 ? 'ng' : 'ok'}">${net(A.by[k])}</b></div>`).join('') || '<p class="market-note">ありませんでした</p>'}<div class="ledsum"><span>実際の在庫の増減</span><b class="${A.all < 0 ? 'ng' : 'ok'}">${net(A.all)}/年</b></div></div></details>`}`;
    }
    /* 吹き出し用の短い内訳 */
    function brief(g, row) { const w = W(), i = w.s.me, B = w.breakdown(i, g), l = [...B.in.map(x => [x.t, x.v]), ...B.out.map(x => [x.t, -x.v])].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])), left = over(i, g); return l.slice(0, 7).map(([t, v]) => row(t, net(v) + '/年', v < 0 ? 'ng' : '')).join('') + (l.length > 7 ? `<p class="h">ほか${l.length - 7}件</p>` : '') + (left ? row('尽きるまで', '約' + left, 'ng') : ''); }
    return { panel, brief, over, cause };
  };
})(globalThis.MS);
