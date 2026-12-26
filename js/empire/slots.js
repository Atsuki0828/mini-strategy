/* 装備の枠。どの品がどの枠に入り、どの兵がどの枠を持ち、何と何が一緒に持てないかを決める。
   0武器 1胴の鎧 2道具 3盾 4兜 5手足 6弾薬 7副武器 8馬 9馬具 10馬鎧。
   品の枠は g.slot。短剣や拳銃など E.SIDE の品は、主武器（0）にも副武器（7）にもなる */
(function (G) {
  const E = G.E, GEAR = E.GEAR;
  E.SLOTS = ['武器', '鎧', '道具', '盾', '兜', '手足', '弾薬', '副武器', '馬', '馬具', '馬鎧'];
  E.SLOT_ORDER = [0, 1, 3, 6, 10, 8, 4, 9, 2, 5, 7]; // 金が足りないときに、先にそろえる順
  /* 枠を増やしたぶん、1品ごとの効果 p・費用と維持費 c を小さくする。全部そろえると、2枠だけだった頃より少し強くて高い */
  E.SLOT_WEIGHT = { 1: { p: .8, c: .7 }, 2: { p: .5, c: .4 }, 3: { p: .6, c: .45 }, 4: { p: .5, c: .4 }, 5: { p: .4, c: .3 }, 6: { p: .65, c: .5 }, 8: { p: .7, c: .6 }, 9: { p: .5, c: .4 }, 10: { p: .7, c: .55 } };
  E.SIDE_WEIGHT = .3;
  const slotOf = (g, k) => g.cat === 'wall' || k === 'shield' ? 3 : g.cat === 'helm' ? (/兜|ヘルム|バシネット|帽|ヘルメット|マスク/.test(g.name) ? 4 : 5) : ['arrow', 'mag', 'shell'].includes(g.cat) || ['pouch', 'belt', 'shell'].includes(k) || g.name === '戦車砲弾' ? 6 : g.cat === 'horsekit' ? (/馬$/.test(g.name) ? 8 : 9) : g.cat === 'armor' && /馬/.test(g.name) && !/騎兵/.test(g.name) || k === 'bard' ? 10 : g.slot;
  const SIDE = /^(石刀|骨製短剣|短剣|ショートソード|銃剣|拳銃|手榴弾|軍刀)$/; E.SIDE = {};
  for (const k in GEAR) {
    const g = GEAR[k]; g.slot = slotOf(g, k); if (g.slot === 0 && SIDE.test(g.name)) E.SIDE[k] = 1; const x = E.SLOT_WEIGHT[g.slot]; if (!x) continue;
    for (const a of ['hp', 'atk', 'speed', 'guard', 'shock', 'siege']) if (g[a]) g[a] = +(g[a] * x.p).toFixed(3); for (const a of ['range', 'ammo']) if (g[a]) g[a] = Math.max(1, Math.round(g[a] * x.p));
    for (const c in g.cost) g.cost[c] = Math.max(1, Math.round(g.cost[c] * x.c)); g.fee = +(g.fee * x.c).toFixed(4); g.time = Math.max(1, Math.round(g.time * x.c));
  }

  const TWO = /両手|大剣|パイク|ハルバード/;
  /* 武器の持ち方 */
  E.armOf = g => !g ? '' : /機関銃/.test(g.name) ? 'mg' : g.name === '投石紐' ? 'sling' : g.cat === 'bow' ? 'bow' : g.cat === 'cross' ? (g.name === '狙撃銃' ? 'gun' : 'cross') : g.cat === 'rifle' || g.firearm || g.name === '騎兵銃' ? 'gun' : /投槍/.test(g.name) ? 'throw' : TWO.test(g.name) ? 'two' : 'melee';
  const SHAPE = { bow: 'bow', longbow: 'bow', crossbow: 'cross', sling: 'sling', mg: 'mg', javelin: 'throw', axe: 'throw' };
  E.armOfShape = s => !s ? 'melee' : SHAPE[s] || 'gun';
  const shoots = a => ['bow', 'cross', 'sling', 'gun', 'mg'].includes(a);
  /* その兵が持てる枠。c: { kind:'foot'|'horse'|'beast'|'car'|'gun', arm } */
  E.slotsFor = c => c.kind === 'car' || c.kind === 'gun' ? [0, 1, 6, 2] : c.kind === 'horse' ? [0, 7, 1, 4, 8, 9, 10, ...(shoots(c.arm) ? [6] : [])] : c.kind === 'beast' ? [0, 7, 1, 4, ...(shoots(c.arm) ? [6] : [])]
    : c.arm === 'gun' ? [0, 7, 1, 4, 5, 6, 2] : c.arm === 'cross' ? [0, 7, 3, 1, 4, 6, 2] : shoots(c.arm) ? [0, 7, 1, 4, 6, 2] : c.arm === 'two' ? [0, 7, 1, 4, 5, 2] : [0, 7, 3, 1, 4, 5, 2];
  /* 主武器のほかの枠に、その品を入れられない理由。入れられるなら null */
  E.slotError = (c, slot, k) => {
    const g = GEAR[k], arm = c.arm, foot = c.kind === 'foot'; if (!g || !(g.slot === slot || slot === 7 && E.SIDE[k])) return '装備を選び直してください';
    if (!E.slotsFor(c).includes(slot)) return slot === 3 && foot ? (arm === 'two' ? '両手で使う武器と盾は一緒に持てません' : '撃つ武器と盾は一緒に持てません') : slot === 6 ? '撃つ武器を選んだときの品です' : 'この兵にその枠はありません';
    if (c.kind === 'car') return slot === 1 ? (g.cat === 'armor' && /戦車|装甲/.test(g.name) ? null : '車両の装甲を選んでください') : g.cat === 'vehicle' ? null : '車両の品ではありません';
    if (c.kind === 'gun') return g.role === 'sie' ? null : '砲の品ではありません';
    if (slot === 1) return /戦車|装甲/.test(g.name) || g.role === 'sie' ? 'この兵の鎧ではありません' : g.cat === 'armor' && foot ? '騎兵の鎧です' : foot && shoots(arm) && /全身|板金鎧/.test(g.name) ? '重すぎて、撃つ武器を扱えません' : null;
    if (slot === 2) return g.cat === 'pack' ? null : g.cat === 'optic' ? (shoots(arm) ? null : '撃つ武器を選んだときの品です') : 'この兵の道具ではありません';
    if (slot === 3) return arm === 'cross' ? (g.name === 'パヴィース' ? null : '撃つ武器と盾は一緒に持てません') : g.name === 'パヴィース' ? '弩を選んだときの盾です' : null;
    if (slot === 6) return arm === 'sling' ? (k === 'pouch' ? null : '投石紐の弾ではありません') : arm === 'gun' ? (g.cat === 'mag' ? null : '銃を選んだときの弾を選んでください') : arm === 'mg' ? (k === 'belt' || g.name === '機関銃弾' ? null : '機関銃の弾ではありません') : g.cat !== 'arrow' || k === 'belt' || g.name === '機関銃弾' ? '弓か弩を選んだときの品です' : arm === 'bow' && g.name === '弩矢' ? '弩の矢です' : null;
    if (slot === 7) return g.name === '銃剣' && !(foot && arm === 'gun') ? '長い銃に付ける品です' : arm === 'mg' && !/拳銃|短剣/.test(g.name) ? '荷が重すぎます' : null;
    return null;
  };
  /* 昔の3枠（武器・防具・携行品）の指定も、今の枠に直す */
  E.fitG = g => { const o = E.SLOTS.map((_, s) => (g.length > 3 ? g[s] : s ? null : g[0]) || null); if (g.length <= 3) { for (const s of [1, 2]) { const k = g[s]; if (k === '-') for (const x of s === 1 ? [1, 3] : [2, 4, 5, 6]) o[x] = '-'; else if (GEAR[k]) o[GEAR[k].slot] = k; } } return o; };
})(globalThis.MS);
