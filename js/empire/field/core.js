/* 兵種・武器・防具・装備の登録簿。数値は実物の目安。
   J: 当たったときの運動エネルギー / pen: 均質圧延鋼板の貫通力(mm) / tnt: 炸薬量(TNT換算g)
   防具の J は、それを抜くのに必要なエネルギー。射程は ranges.js で決める。 */
(function (root) {
  'use strict';
  const D = { eras: ['石器時代', '古代', '中世', '火薬時代', '産業時代', '文明固有'], units: {}, weapons: {}, armors: {}, gear: {} };
  const put = (map, era, o) => { o.era = era; map[era + ':' + o.name] = o; };
  /* 同じ名前があれば近い時代のものを使う */
  D.find = (map, era, name) => {
    for (let e = era; e >= 1; e--) if (map[e + ':' + name]) return map[e + ':' + name];
    for (let e = 1; e <= 6; e++) if (map[e + ':' + name]) return map[e + ':' + name];
    return null;
  };
  D.api = (era) => ({
    /* 近接: 名前, エネルギーJ, 間合いm, 重さkg, 種類(cut/thrust/blunt), 形 */
    melee: (name, J, reach, mass, type, shape) => put(D.weapons, era, { name, kind: 'melee', J, reach, mass, type, shape }),
    /* 射撃: 名前, J, 射程m, 命中が半分になる距離m, 装填秒, 形, {pen, tnt, type, splash} */
    shot: (name, J, range, half, reload, shape, x) => put(D.weapons, era, Object.assign({ name, kind: 'ranged', J, range, half, reload, shape, type: 'bullet', mass: 3 }, x)),
    /* 防具: slot = body / head / limb / shield / mount / hull */
    armor: (name, slot, J, weight, look, x) => put(D.armors, era, Object.assign({ name, slot, J, weight, look }, x)),
    /* その他装備: 効果は ammo(威力倍率) speed hp heal repair power reload acc */
    gear: (name, look, x) => put(D.gear, era, Object.assign({ name, look }, x)),
    /* ユニット: 分類, 名前, {w 武器, body, head, limb, sh 盾, gear, mount, veh, aura} */
    units: (group, list) => list.forEach(([name, o]) => put(D.units, era, Object.assign({ name, group }, o))),
  });
  (root.MSF = root.MSF || {}).DATA = D;
})(globalThis);
