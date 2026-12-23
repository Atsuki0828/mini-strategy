/* 第2時代 古代 */
(function (D) {
  const { melee, shot, armor, gear, units } = D.api(2);
  melee('青銅剣', 90, 2.0, 1.0, 'cut', 'sword'); melee('青銅槍', 100, 2.7, 1.8, 'thrust', 'spear'); melee('青銅斧', 120, 2.0, 1.8, 'cut', 'axe');
  melee('鉄剣', 100, 2.2, 1.1, 'cut', 'sword'); melee('鉄槍', 110, 2.8, 1.9, 'thrust', 'spear'); melee('短剣', 45, 1.6, 0.4, 'thrust', 'dagger');
  melee('曲刀', 110, 2.1, 1.1, 'cut', 'curved'); melee('長槍', 120, 4.2, 4, 'thrust', 'pike'); melee('戦鎚', 140, 2.0, 2.2, 'blunt', 'mace');
  melee('戦斧', 150, 2.2, 2.2, 'cut', 'axe'); melee('騎槍', 300, 3.2, 3.5, 'thrust', 'lance');
  shot('短弓', 45, 40, 22, 3, 'bow', { type: 'thrust', mass: 0.6 }); shot('長弓', 80, 65, 32, 4.5, 'longbow', { type: 'thrust', mass: 0.9 });
  shot('複合弓', 70, 60, 32, 3.5, 'bow', { type: 'thrust', mass: 0.8 }); shot('投槍', 230, 26, 14, 4, 'javelin', { type: 'thrust', mass: 1 });
  shot('鉄製投槍', 270, 28, 15, 4.5, 'javelin', { type: 'thrust', mass: 1.3 }); shot('初期型弩', 90, 55, 32, 8, 'crossbow', { type: 'thrust', mass: 3 });
  armor('青銅鎧', 'body', 90, 14, 'bronze'); armor('鱗状鎧', 'body', 100, 13, 'scale'); armor('鎖帷子', 'body', 110, 12, 'mail', { thrust: 0.7 });
  armor('鉄製胸甲', 'body', 130, 11, 'plate'); armor('青銅兜', 'head', 90, 2, 'bronze');
  armor('青銅盾', 'shield', 100, 7, 'round'); armor('円盾', 'shield', 70, 4, 'round'); armor('大盾', 'shield', 90, 8, 'tower'); armor('長方形盾', 'shield', 95, 8, 'tower');
  armor('脛当て', 'limb', 60, 2, 'greave'); armor('腕当て', 'limb', 50, 1.5, 'greave'); armor('馬用革鎧', 'mount', 30, 15, 'barding');
  gear('補強架台', 'none', { acc: 0.15, reload: 0.1 }); gear('軍馬', 'none', { speed: 0.05, hp: 0.15 }); gear('馬具', 'none', { speed: 0.04 });
  gear('鞍', 'none', { power: 0.05 }); gear('青銅矢', 'quiver', { ammo: 1.05 }); gear('鉄矢', 'quiver', { ammo: 1.15 }); gear('投石弾', 'pouch', { ammo: 1.2 });
  gear('軍団旗', 'flag', { aura: { power: 0.08 } }); gear('医療道具', 'medkit', { aura: { heal: 4 } }); gear('補給馬車', 'box', { aura: { reload: 0.25 } });
  gear('攻城用工具', 'tools', { aura: { repair: 6 } });
  const std = { head: '青銅兜' };
  units('歩兵', [
    ['剣士', { w: '青銅剣', ...std, body: '革の胸当て', sh: '円盾' }],
    ['軽装歩兵', { w: '短剣', head: '革兜', body: '革の胸当て', sh: '円盾', speed: 1.2 }],
    ['重装歩兵', { w: '鉄剣', ...std, body: '鎖帷子', limb: '脛当て', sh: '長方形盾' }],
    ['重装槍兵', { w: '鉄槍', ...std, body: '青銅鎧', limb: '脛当て', sh: '大盾' }],
    ['盾兵', { w: '短剣', ...std, body: '鱗状鎧', sh: '大盾' }],
    ['精鋭剣士', { w: '鉄剣', ...std, body: '鉄製胸甲', limb: '腕当て', sh: '円盾', hp: 1.2 }],
    ['斧兵', { w: '青銅斧', ...std, body: '鱗状鎧' }],
    ['投槍歩兵', { w: '鉄製投槍', ...std, body: '革の胸当て', sh: '円盾' }],
    ['親衛隊', { w: '鉄剣', ...std, body: '鉄製胸甲', limb: '脛当て', sh: '青銅盾', hp: 1.35 }],
    ['徴集民兵', { w: '青銅槍', head: 'hair', body: '革の胸当て', hp: 0.85 }],
  ]);
  units('遠距離兵', [
    ['弓兵', { w: '短弓', head: '革兜', body: '革の胸当て', gear: '青銅矢' }],
    ['長弓兵', { w: '長弓', head: '革兜', body: '革の胸当て', gear: '鉄矢' }],
    ['複合弓兵', { w: '複合弓', ...std, body: '革の胸当て', gear: '鉄矢' }],
    ['投槍兵', { w: '投槍', head: '革兜', body: '革の胸当て', sh: '円盾' }],
    ['精鋭投石兵', { w: '投石紐', head: '革兜', body: '革の胸当て', gear: '投石弾', hp: 1.15 }],
  ]);
  const horse = { mount: 'horse' }, chariot = { veh: 'chariot' }, ele = { mount: 'elephant' };
  units('騎兵', [
    ['騎兵', { w: '鉄剣', ...std, body: '鱗状鎧', sh: '円盾', ...horse }],
    ['軽騎兵', { w: '短剣', head: '革兜', body: '革の胸当て', ...horse, speed: 1.15 }],
    ['重騎兵', { w: '騎槍', ...std, body: '鎖帷子', sh: '円盾', barding: '馬用革鎧', ...horse }],
    ['弓騎兵', { w: '複合弓', head: '革兜', body: '革の胸当て', ...horse }],
    ['槍騎兵', { w: '騎槍', ...std, body: '鱗状鎧', ...horse }],
    ['戦車兵（チャリオット）', { w: '青銅槍', ...std, body: '鱗状鎧', ...chariot }],
    ['戦車弓兵', { w: '複合弓', ...std, body: '鱗状鎧', ...chariot }],
    ['戦象', { w: '青銅槍', ...std, body: '鱗状鎧', ...ele }],
    ['象上弓兵', { w: '複合弓', ...std, body: '革の胸当て', ...ele }],
  ]);
  units('攻城兵器', [
    ['破城槌', { veh: 'ram', ...std, body: '革の胸当て' }],
    ['バリスタ', { veh: 'ballista', w: { name: 'バリスタの矢', kind: 'ranged', J: 1200, range: 90, half: 60, reload: 9, type: 'thrust', pen: 3, shape: 'none' } }],
    ['小型投石機', { veh: 'catapult', w: { name: '石弾', kind: 'ranged', J: 6000, range: 110, half: 45, reload: 14, type: 'blunt', splash: 2.5, pen: 8, shape: 'none' } }],
    ['攻城塔', { veh: 'tower', w: '複合弓', body: '鱗状鎧' }],
    ['攻城梯子部隊', { w: '鉄剣', ...std, body: '革の胸当て', gear: '攻城用工具', back: 'ladder' }],
  ]);
  units('特殊兵', [
    ['軍旗兵', { w: '短剣', ...std, body: '鱗状鎧', gear: '軍団旗' }],
    ['軍団指揮官', { w: '鉄剣', head: 'crest', body: '鉄製胸甲', gear: '軍団旗', hp: 1.5, ...horse }],
    ['軍医', { w: '短剣', head: 'hood', body: '革の胸当て', gear: '医療道具' }],
    ['工兵', { w: '青銅斧', ...std, body: '革の胸当て', gear: '攻城用工具' }],
    ['偵察騎兵', { w: '短剣', head: 'hood', body: '革の胸当て', ...horse, speed: 1.3 }],
    ['補給隊', { veh: 'wagon', gear: '補給馬車' }],
    ['伝令兵', { w: '短剣', head: '革兜', body: '革の胸当て', speed: 1.5, aura: { power: 0.04 } }],
  ]);
})(globalThis.MSF.DATA);
