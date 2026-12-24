/* 貿易の画面：交易路の一覧・契約・商館・禁輸。ui.js から部品（c）を受け取って組み立てる */
(function (G) {
  const E = G.E, T = E.TRADE;
  G.tradeParts = c => {
    const { ico, net } = c, W = () => c.w(), nm = g => E.GOOD[g].name, pc = v => Math.round(v * 100) + '%', yr = v => net(v).replace('+', ''), form = { g: null, dir: 'buy', k: 0, rate: 1 };
    const goods = l => l.length ? l.map(g => `<span>${ico('good|' + g, 32)}${nm(g)}</span>`).join('') : '<span>なし</span>';
    const seg = (f, list, cur) => `<div class="seg" role="group">${list.map(([k, t]) => `<button data-act="tset" data-f="${f}" data-k="${k}" class="${String(k) === String(cur) ? 'on' : ''}" aria-pressed="${String(k) === String(cur)}">${t}</button>`).join('')}</div>`;
    const grade = q => q >= 1.15 ? 'とても良い' : q >= .95 ? '良い' : q >= .7 ? 'ふつう' : '遠い';
    /* 交易路の状態を言葉で */
    function state(i, j) { const w = W(), o = w.route(i, j); if (!o.ok) return ['ng', `断たれています（${w.cutWhy(o)}）`]; return [o.toll.length ? '' : 'ok', `通じています・道は${grade(o.q)}${o.toll.length ? `・通行料 ${pc(T.TOLL * o.toll.length)}（${o.toll.map(k => w.s.nat[k].name).join('・')}）` : ''}`]; }
    const flows = (i, j) => { const f = W().s.nat[i].flo[j] || {}, on = s => Object.keys(f).filter(g => f[g] * s > .005).sort((a, b) => Math.abs(f[b]) - Math.abs(f[a])).slice(0, 5); return [on(1), on(-1), f]; };
    const conLine = (x, i) => { const w = W(), sell = x.a === i, j = sell ? x.b : x.a, st = { ok: ['ok', '順調'], cut: ['ng', '交易路が断たれ、止まっています'], lack: ['ng', `${sell ? '自国' : '相手'}の在庫が足りません`], poor: ['ng', `${sell ? '相手' : '自国'}の金が足りません`] }[x.st]; return `<div class="deal">${ico('good|' + x.g, 48)}<div><b>${w.s.nat[j].name}${sell ? 'へ売る' : 'から買う'}　${nm(x.g)} ${yr(x.q / 5)}/年</b><small>1個 金${x.p}・残り${c.dur(x.end - w.s.e)}・<span class="${st[0]}">${st[1]}</span></small></div><button data-act="conbreak" data-k="${x.id}">打ち切る</button></div>`; };

    function routesTab() {
      const w = W(); w.routes(); const i = w.s.me, n = w.s.nat[i], pals = Object.keys(n.trade).map(Number).filter(j => !w.s.nat[j].dead), out = w.outlet(i), slot = 2 + n.era, con = w.cons(i), post = w.s.reg.map((g, r) => r).filter(r => w.s.reg[r].post === i), emb = Object.keys(n.emb), by = w.s.nat.map((m, j) => j).filter(j => j !== i && !w.s.nat[j].dead && w.s.nat[j].emb[i]);
      const cand = w.s.nat.map((m, j) => j).filter(j => j !== i && !w.s.nat[j].dead && !n.trade[j] && !w.hos[i][j] && w.known(i, j)).sort((a, b) => w.worth(i, b) - w.worth(i, a)).slice(0, 4);
      return `<p class="market-note">通商条約を結ぶと交易路が引かれます。近いほど利益が大きく、相手の余った品は世界の市場より安く買えます。敵が途中の土地や沿岸を押さえると、道は断たれます。</p>
        <div class="stack two"><button data-act="tmap">地図で交易路を見る</button><button data-act="sheet" data-k="dip">外交を開く</button></div>
        ${out < .995 ? `<p class="tip ng">封鎖を受けています。行き来できる国は${pc(out)}で、商人が運べる量が減り、手数料が上がっています。</p>` : ''}
        ${by.length ? `<p class="tip ng">${by.map(j => `${w.s.nat[j].name}（${n && w.s.nat[j].emb[i].all ? '全面' : Object.keys(w.s.nat[j].emb[i].g).map(nm).join('・')}）`).join('、')}から禁輸されています。</p>` : ''}
        <h3>通商相手　<small>${pals.length} / ${slot}か国</small></h3>
        <div class="tradelist">${pals.map(j => { const [cl, t] = state(i, j), [a, b] = flows(i, j); return `<button data-act="nation" data-k="${j}">${ico('crest|' + w.s.nat[j].color)}<div><b>${w.nname(j)}　<span class="${w.route(i, j).ok ? 'ok' : 'ng'}">金${net(w.treatyGold(i, j))}/年</span></b><small class="${cl}">${t}</small>${a.length ? `<small class="gl">買っている ${goods(a)}</small>` : ''}${b.length ? `<small class="gl">売っている ${goods(b)}</small>` : ''}</div></button>`; }).join('') || '<p>まだいません。外交から通商条約を申し出ましょう。</p>'}</div>
        ${w.tollGold(i) > .001 ? `<p>他国の荷が自国を通る通行料　<b class="ok">金${net(w.tollGold(i))}/年</b></p>` : ''}
        ${cand.length ? `<h3>通商の候補</h3><div class="tradelist">${cand.map(j => { const l = w.match(i, j); return `<button data-act="nation" data-k="${j}">${ico('crest|' + w.s.nat[j].color)}<div><b>${w.nname(j)}</b><small class="${state(i, j)[0]}">${state(i, j)[1]}</small><small class="gl">足りない品のうち、買えそうな物 ${goods(l.slice(0, 5))}</small></div></button>`; }).join('')}</div>` : ''}
        <h3>契約　<small>${con.length} / ${T.CON.MAX}件</small></h3>${con.map(x => conLine(x, i)).join('') || '<p>相手国の画面から、決めた値段で売り買いを続ける契約を結べます。</p>'}
        <h3>商館　<small>${post.length} / ${w.postMax(i)}つ</small></h3>${post.map(r => `<div class="deal">${ico('crest|' + w.s.nat[w.s.reg[r].own].color)}<div><b>${w.rname(r)}</b><small>${w.s.nat[w.s.reg[r].own].name}・利益 金${net(w.postGold(r))}/年</small></div><button data-act="jump" data-r="${r}">見る</button></div>`).join('') || `<p>${n.era < 1 ? '古代から、' : ''}通商相手の町に商館を置くと、毎年利益が入ります。相手国の画面から開けます。</p>`}
        ${emb.length ? `<h3>自国の禁輸</h3><div class="pick">${emb.map(j => `<button data-act="nation" data-k="${j}">${w.s.nat[j].name}<small>${n.emb[j].all ? '全面' : Object.keys(n.emb[j].g).map(nm).join('・')}</small></button>`).join('')}</div>` : ''}`;
    }

    /* 相手国の画面に出す貿易の項目 */
    function nation(j) {
      const w = W(); w.routes(); const i = w.s.me, n = w.s.nat[i], x = w.s.nat[j], [cl, t] = state(i, j), tr = n.trade[j], ex = w.exports(j).filter(g => w.unlocked(i, g)), e = n.emb[j], L = E.GOODS.filter(g => g !== 'gold' && w.unlocked(i, g) && w.unlocked(j, g)), wants = w.lacking(j).filter(g => w.unlocked(i, g));
      let h = `<h3>貿易</h3><dl class="tradeinfo"><dt>交易路</dt><dd class="${cl}">${t}</dd>${tr ? `<dt>条約の利益</dt><dd>金${net(w.treatyGold(i, j))}/年</dd>` : ''}<dt>相手が売れる品</dt><dd class="gl">${goods(ex.slice(0, 8))}</dd><dt>相手がほしい品</dt><dd class="gl">${goods(wants.slice(0, 8))}</dd>${x.emb[i] ? `<dt>相手の禁輸</dt><dd class="ng">${x.emb[i].all ? '全面' : Object.keys(x.emb[i].g).map(nm).join('・')}</dd>` : ''}${x.open?.to === i && x.open.until > w.s.t ? `<dt>通商の強制</dt><dd class="ok">利益1.5倍・残り${c.durT(x.open.until - w.s.t)}</dd>` : ''}${n.open?.to === j && n.open.until > w.s.t ? `<dt>通商の強制</dt><dd class="ng">利益3割減・残り${c.durT(n.open.until - w.s.t)}</dd>` : ''}</dl>`;
      if (tr) {
        if (!L.includes(form.g)) form.g = ex.find(g => L.includes(g)) || L[0]; const o = { g: form.g, dir: form.dir, k: form.k, rate: form.rate }, er = w.conError(i, j, o) || w.dipError(i, j, 'con'), q = w.judge(i, j, 'con', o), Q = w.conSize(i, form.k), p = w.s.price[form.g] * form.rate;
        h += `<details data-d="con"><summary><span>長期の契約</span><span style="font-size:13px;margin-left:auto">${w.cons(i).length} / ${T.CON.MAX}件</span></summary><div>${w.cons(i).filter(k => k.a === j || k.b === j).map(k => conLine(k, i)).join('')}<p>値段を固定し、約${w.yrs(T.CON.TIME)}続けて売り買いします。在庫や金が足りない状態が続くと違約になり、信用と友好度が下がります。</p>
          ${seg('dir', [['buy', '買う'], ['sell', '売る']], form.dir)}<div class="pick goodpick">${L.map(g => `<button data-act="tset" data-f="g" data-k="${g}" class="${form.g === g ? 'on' : ''}" aria-pressed="${form.g === g}">${ico('good|' + g, 32)}${nm(g)}</button>`).join('')}</div>
          ${seg('k', T.CON.Q.map((_, k) => [k, `${yr(w.conSize(i, k) / 5)}/年`]), form.k)}${seg('rate', T.CON.RATE.map(r => [r, r === 1 ? '相場' : pc(r)]), form.rate)}
          <p>${form.dir === 'buy' ? '支払い' : '受け取り'}　金${yr(Q / 5 * p * n.infl)}/年（1個 金${p.toFixed(2)}）</p>${er ? `<p class="ng">${er}</p>` : `<div class="why">${q.why.map(([a, b]) => `<span>${a}</span><span class="${b >= 0 ? 'ok' : 'ng'}">${b > 0 ? '+' : ''}${b}</span>`).join('')}<b>合計（0以上で受諾）</b><b class="${q.v >= 0 ? 'ok' : 'ng'}">${q.v}</b></div><button class="main" style="width:100%" data-act="tcon">この内容で申し出る</button>`}</div></details>`;
        const R = w.regsOf[j].filter(r => !(w.s.reg[r].post >= 0)).sort((a, b) => w.s.reg[b].pop - w.s.reg[a].pop).slice(0, 4), mine = w.regsOf[j].filter(r => w.s.reg[r].post === i), gain = r => { const g = w.s.reg[r], v = g.post; g.post = i; const y = w.postGold(r); if (v === undefined) delete g.post; else g.post = v; return y; };
        h += `<details data-d="post"><summary><span>商館</span><span style="font-size:13px;margin-left:auto">${mine.length ? mine.map(r => w.rname(r)).join('・') : `金${w.postCost(i).gold}`}</span></summary><div><p>相手の町に投資し、毎年利益を受け取ります。商人が運べる量も増えます。戦争になると没収されます。</p><div class="pick">${R.map(r => { const e = w.postError(i, r); return `<button data-act="tpost" data-k="${r}" ${e ? 'disabled' : ''}>${w.rname(r)}<small>${e || `金${net(gain(r))}/年`}</small></button>`; }).join('') || '<span>置ける町がありません</span>'}</div></div></details>`;
      }
      const e1 = w.embError(i, j), eA = w.embError(i, j, true);
      if (!w.friendly(i, j)) h += `<details data-d="emb"><summary><span>禁輸</span><span class="${e ? 'ng' : ''}" style="font-size:13px;margin-left:auto">${e ? (e.all ? '全面' : Object.keys(e.g).map(nm).join('・')) : 'なし'}</span></summary><div>${e1 ? `<p>${e1}</p>` : `<p>選んだ品を、この国に売らないようにします。その品を多く作っている国ほど効き、相手の買値が上がって品薄になります。友好度が下がり、条約の利益も減ります。</p><div class="pick goodpick">${L.map(g => { const on = !!e?.g?.[g]; const s = w.s.nat.reduce((a, m) => a + (m.made[g] || 0), 0); return `<button data-act="temb" data-k="${g}" class="${on ? 'on' : ''}" aria-pressed="${on}" ${e?.all ? 'disabled' : ''}>${ico('good|' + g, 32)}${nm(g)}<small>世界の${s ? pc((n.made[g] || 0) / s) : '0%'}</small></button>`; }).join('')}</div><button class="warn" style="width:100%" data-act="temb" data-k="all" ${eA && !e?.all ? 'disabled' : ''}>${e?.all ? '全面禁輸を解く' : `全面禁輸にする<small>${eA || '領内と沿岸の通行も断ります'}</small>`}</button>`}</div></details>`;
      return h;
    }
    const j = () => c.arg(), ACT = {
      tset(d) { form[d.f] = d.f === 'k' || d.f === 'rate' ? +d.k : d.k; c.draw(); }, tcon() { const w = W(); c.say(w.propose(w.s.me, j(), 'con', { g: form.g, dir: form.dir, k: form.k, rate: form.rate }), '契約を結びました'); c.draw(); },
      temb(d) { const w = W(); c.say(w.embargo(w.s.me, j(), d.k)); c.draw(); }, tpost(d) { const w = W(); c.say(w.openPost(w.s.me, +d.k), '商館を開きました'); c.draw(); }, conbreak(d) { if (!c.sure('con' + d.k, 'もう一度押すと打ち切ります（信用と友好度が下がります）')) return; const w = W(); c.say(w.breakCon(w.s.me, +d.k)); c.draw(); }, tmap() { c.toMap('trade'); },
    };
    /* 契約の申し出の説明 */
    const conText = (o, from) => { const w = W(), q = w.conSize(from, o.k), me = w.s.nat[w.s.me], p = w.s.price[o.g] * o.rate; return `${nm(o.g)}を${yr(q / 5)}/年、約${w.yrs(T.CON.TIME)}、${o.dir === 'buy' ? '売ってほしい' : '買ってほしい'}と言っています。${o.dir === 'buy' ? '受け取り' : '支払い'}は金${yr(q / 5 * p * me.infl)}/年（相場の${pc(o.rate)}）です。今の在庫は${c.fmt(me.stock[o.g])}、1年の増減は${net(w.flow(w.s.me)[o.g] || 0)}です。`; };
    return { routesTab, nation, ACT, conText };
  };

  /* 世界地図に自国の交易路を描く。view.js の draw から呼ばれる */
  G.drawRoutes = (v, w, c, inv, now) => {
    const me = w.s.me; if (me < 0) return; w.routes(); const { port, L } = w.lanes, M = w.map.regs, n = w.s.nat[me];
    for (const k in n.trade) {
      const j = +k, o = w.route(me, j); if (!o.p.length) continue; const pts = []; let px = M[o.p[0][0]].x; const put = (x, y) => { px += v.dx(x, px); pts.push([px, y]); };
      o.p.forEach(([r, sea], q) => { if (q && sea) { const a = o.p[q - 1][0], e = L[a].find(e => e.id === r); if (port[a]) put(...port[a]); if (e) put(...e.mid); if (port[r]) put(...port[r]); if (o.p[q + 1]?.[1]) return; } put(M[r].x, M[r].y + 6); });
      const f = n.flo[k] || {}; let vol = 0; for (const g in f) vol += Math.abs(f[g]) * E.GOOD[g].price; const wd = (2.5 + Math.min(6, Math.sqrt(vol) * 4)) * inv, path = () => { c.beginPath(); pts.forEach((p, q) => { if (!q) c.moveTo(...p); else if (q < pts.length - 1) { const z = pts[q + 1]; c.quadraticCurveTo(p[0], p[1], (p[0] + z[0]) / 2, (p[1] + z[1]) / 2); } else c.lineTo(...p); }); c.stroke(); };
      c.lineCap = c.lineJoin = 'round'; c.setLineDash([]); c.strokeStyle = 'rgba(12,18,26,.75)'; c.lineWidth = wd + 3 * inv; path(); c.strokeStyle = !o.ok ? '#ff6a4a' : o.toll.length ? '#8fd0ff' : '#ffd36e'; c.lineWidth = wd; if (!o.ok) c.setLineDash([3 * inv, 9 * inv]); else if (o.toll.length) c.setLineDash([16 * inv, 7 * inv]); path();
      if (o.ok) { c.setLineDash([2 * inv, 22 * inv]); c.lineDashOffset = -now * 26 * inv; c.strokeStyle = '#fffbe8'; c.lineWidth = Math.max(2 * inv, wd * .55); path(); c.lineDashOffset = 0; } c.setLineDash([]);
      if (!o.ok && o.r !== undefined) { const g = M[o.r], s = 11 * inv; for (const [wd, col] of [[8, '#1b120c'], [4.5, '#ff6a4a']]) { c.lineWidth = wd * inv; c.strokeStyle = col; c.beginPath(); c.moveTo(g.x - s, g.y - s); c.lineTo(g.x + s, g.y + s); c.moveTo(g.x + s, g.y - s); c.lineTo(g.x - s, g.y + s); c.stroke(); } }
    }
  };
})(globalThis.MS);
