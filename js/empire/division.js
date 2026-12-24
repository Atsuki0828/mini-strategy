/* 師団：兵科の違う分隊を束ねて、1つの部隊として動かす。world.js の World に足す。画面には触らない。
   s.div: [{ id, own, name }]  分隊の a.div が師団の番号。a.want は合流を待つ師団。地域の g.todiv は新兵の配属先（なし=自動、0=入れない）
   兵科・装備・熟練度・士気は分隊ごとに残り、強さの補正はない。行軍は一番遅い分隊に合わせ、先頭の分隊（mates の先頭）がまとめて進める */
(function (G) {
  const E = G.E, sum = G.World.sum, free = a => !a.gar && !a.bat && !a.path.length && !(a.flee > 0), bad = v => !v || !v.trim() || [...v].length > 12 || /[<>"&'\x00-\x1f]/.test(v);
  const add = o => { for (const k of Object.getOwnPropertyNames(o)) Object.defineProperty(G.World.prototype, k, Object.getOwnPropertyDescriptor(o, k)); };
  add({
    division(id) { return this.s.div.find(d => d.id === id); },
    squads(id) { return id ? this.s.arm.filter(a => a.div === id) : []; },
    /* a と一緒に動く分隊。師団でなければ a だけ */
    mates(a) { return a.div ? this.squads(a.div) : [a]; },
    lead(a) { return a.div ? this.s.arm.find(x => x.div === a.div) : a; },
    divsOf(i) { return this.s.div.filter(d => d.own === i); },
    /* 師団に加えられる、または新しい師団にできる分隊 */
    loose(i, r) { return this.at(r).filter(a => a.own === i && !a.div && free(a)); },
    divName(i) { const used = new Set(this.divsOf(i).map(d => d.name)); let k = 1; while (used.has(`第${k}師団`)) k++; return `第${k}師団`; },
    makeDiv(i, ids, name) {
      const l = [...new Set(ids)].map(id => this.arm(id)); if (l.length < 2) return '分隊を2つ以上選んでください'; if (l.some(a => !a || a.own !== i || i < 0 || a.div || !free(a))) return '待機中で、ほかの師団に入っていない分隊を選んでください'; if (l.some(a => a.r !== l[0].r)) return '同じ地域の分隊を選んでください';
      if (name && bad(name)) return '師団名を確認してください（12文字まで）'; const d = { id: this.s.id++, own: i, name: name ? name.trim() : this.divName(i) }; this.s.div.push(d); for (const a of l) { a.div = d.id; delete a.want; } return null;
    },
    joinDiv(i, id, div) { const a = this.arm(id), l = this.squads(div); if (!a || a.own !== i || a.div || !free(a)) return '待機中で、ほかの師団に入っていない分隊を選んでください'; if (!l.length || l[0].own !== i) return '師団がありません'; if (l[0].r !== a.r || !l.every(free)) return '同じ地域で師団が待機しているときに加えられます'; a.div = div; delete a.want; return null; },
    leaveDiv(i, id) { const a = this.arm(id); if (!a || a.own !== i || !a.div) return '師団に入っていません'; if (a.bat) return '戦闘中は外せません'; const d = a.div; delete a.div; this.trimDiv(d); return null; },
    breakDiv(i, div) { const l = this.squads(div); if (!l.length || l[0].own !== i) return '師団がありません'; if (l.some(a => a.bat)) return '戦闘中は解けません'; for (const a of l) delete a.div; this.trimDiv(div); return null; },
    renameDiv(i, div, name) { const d = this.division(div); if (!d || d.own !== i) return '師団がありません'; if (bad(name)) return '師団名を確認してください（12文字まで）'; d.name = name.trim(); return null; },
    trimDiv(id) { if (id && !this.s.arm.some(a => a.div === id)) { this.s.div = this.s.div.filter(d => d.id !== id); for (const a of this.s.arm) if (a.want === id) delete a.want; for (const g of this.s.reg) if (g.todiv === id) delete g.todiv; } },
    /* 次の地域までの時間。師団は一番遅い分隊に合わせる */
    paceOf(a, adj) { return this.mates(a).reduce((v, x) => Math.max(v, this.stepCost(x, adj)), 0); },
    /* 行き先・進み具合を先頭にそろえる */
    follow(a) { for (const x of this.mates(a)) if (x !== a && !x.bat && x.r === a.r) { x.path = [...a.path]; x.go = a.go; x.tot = a.tot; } },
    halt(id) { const a = this.arm(id); if (!a) return '部隊がありません'; for (const x of this.mates(a)) x.path = x.go ? x.path.slice(0, 1) : []; return null; },
    /* 新兵の配属先。null なら師団に入れない */
    postFor(i, r) { const g = this.s.reg[r], here = d => { const l = this.squads(d); return l.length && l[0].r === r && l.every(free); }; if (g.todiv === 0) return null; if (g.todiv) return this.division(g.todiv)?.own === i ? { div: g.todiv, here: here(g.todiv) } : null; const d = this.divsOf(i).find(d => here(d.id)); return d ? { div: d.id, here: true } : null; },
    setPost(i, r, v) { const g = this.s.reg[r]; if (g.own !== i) return '自国の地域を選んでください'; if (v === 'auto') delete g.todiv; else if (+v === 0) g.todiv = 0; else { if (this.division(+v)?.own !== i) return '師団がありません'; g.todiv = +v; } return null; },
    /* 合流を待つ分隊を、師団が同じ地域に来たら加える。同じ兵科の分隊があればまとめる */
    tickDivs() { for (const a of [...this.s.arm]) if (a.want) { const d = a.want; if (a.div || !this.division(d)) { delete a.want; continue; } const same = this.squads(d).find(x => x.corps === a.corps); if (this.joinDiv(a.own, a.id, d)) continue; if (same) this.fuse(same, a); if (a.own === this.s.me) this.note(`新兵が${this.division(d).name}に合流しました`, { good: 1, r: a.r }); } },
    divMen(id) { return this.squads(id).reduce((v, a) => v + sum(a.u), 0); },
  });
})(globalThis.MS);
