/* 折れ線グラフ。横軸は時間。文字列（SVG）を返し、指やマウスの位置に値を出す */
(function (G) {
  const reg = new Map(); let uid = 0;
  const nice = (a, b, n) => { const span = b - a || 1, raw = span / n, p = Math.pow(10, Math.floor(Math.log10(raw))), m = [1, 2, 2.5, 5, 10].find(k => k * p >= raw) * p, o = []; for (let v = Math.ceil(a / m - 1e-9) * m; v <= b + 1e-9; v += m) o.push(Math.abs(v) < m / 1e6 ? 0 : v); return o; };
  const num = v => { const a = Math.abs(v); return a >= 10000 ? (v / 1000).toFixed(0) + 'k' : a >= 100 ? v.toFixed(0) : a >= 10 ? (+v.toFixed(1)).toString() : (+v.toFixed(2)).toString(); };
  /* o: { x:[時刻], at:時刻→横位置の表示, series:[{name,color,data}], zero, unit, label, h } */
  G.chart = o => {
    const W = Math.max(280, Math.min(o.w || 640, innerWidth - 56)), H = o.h || 170, L = 46, R = o.series.length > 1 ? 14 : 12, T = 10, B = 24, n = o.x.length, fm = o.fmt || num;
    if (n < 2) return `<p class="chart-empty">${o.label}：記録が増えるとグラフが出ます。</p>`;
    let lo = Infinity, hi = -Infinity; for (const s of o.series) for (const v of s.data) { if (v < lo) lo = v; if (v > hi) hi = v; } if (o.zero) { lo = Math.min(0, lo); hi = Math.max(0, hi); } if (hi - lo < 1e-9) { hi += Math.abs(hi) * .1 || 1; lo -= o.zero && lo >= 0 ? 0 : Math.abs(lo) * .1 || 1; }
    const pad = (hi - lo) * .06; hi += pad; if (lo < 0 || !o.zero) lo -= pad; const x0 = o.x[0], x1 = o.x[n - 1] || 1, X = v => L + (v - x0) / (x1 - x0 || 1) * (W - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - B), id = 'g' + ++uid;
    reg.set(id, { o, X, Y, W, fm }); if (reg.size > 40) reg.delete(reg.keys().next().value);
    const tx = (W < 420 ? [0, .5, 1] : [0, .25, .5, .75, 1]).map(k => x0 + (x1 - x0) * k);
    return `<figure class="chart"><figcaption>${o.label}${o.series.length > 1 ? `<span class="lg">${o.series.map(s => `<i style="background:${s.color}"></i>${s.name}`).join('')}</span>` : ''}</figcaption><svg data-chart="${id}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.label}の推移">
      ${nice(lo, hi, 4).map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="${v === 0 ? 'zero' : 'grid'}"/><text x="${L - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${fm(v)}</text>`).join('')}
      ${tx.map((v, i) => `<text x="${X(v).toFixed(1)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === tx.length - 1 ? 'end' : 'middle'}">${o.at(v)}</text>`).join('')}
      ${o.series.map(s => `<path d="${s.data.map((v, i) => (i ? 'L' : 'M') + X(o.x[i]).toFixed(1) + ' ' + Y(v).toFixed(1)).join('')}" stroke="${s.color}"${s.bold ? ' style="stroke-width:3.5"' : ''}/><circle cx="${X(x1).toFixed(1)}" cy="${Y(s.data[n - 1]).toFixed(1)}" r="4" fill="${s.color}"/>`).join('')}
      <line class="cross" y1="${T}" y2="${H - B}" x1="-9" x2="-9"/></svg><output></output></figure>`;
  };
  const move = e => {
    const svg = e.target.closest?.('svg[data-chart]'); if (!svg) return; const c = reg.get(svg.dataset.chart); if (!c) return; const b = svg.getBoundingClientRect(), px = (e.clientX - b.left) / b.width * c.W, { o } = c; let k = 0, bd = 1e9; o.x.forEach((v, i) => { const d = Math.abs(c.X(v) - px); if (d < bd) { bd = d; k = i; } });
    const x = c.X(o.x[k]), ln = svg.querySelector('.cross'); ln.setAttribute('x1', x); ln.setAttribute('x2', x); const out = svg.parentNode.querySelector('output'); out.className = 'on'; out.textContent = `${o.at(o.x[k])}　${o.series.map(s => (o.series.length > 1 ? s.name + ' ' : '') + c.fm(s.data[k]) + (o.unit || '')).join('　')}`; const w = out.offsetWidth, fx = x / c.W * b.width; out.style.left = Math.max(0, Math.min(b.width - w, fx - w / 2)) + 'px';
  };
  addEventListener('pointermove', move); addEventListener('pointerdown', move);
  addEventListener('pointerout', e => { const s = e.target.closest?.('svg[data-chart]'); if (s && e.pointerType === 'mouse') { s.querySelector('.cross').setAttribute('x1', -9); s.querySelector('.cross').setAttribute('x2', -9); s.parentNode.querySelector('output').className = ''; } });
})(globalThis.MS);
