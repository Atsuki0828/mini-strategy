/* 第1時代 石器時代 */
(function (D) {
  const { melee, shot, armor, gear, units } = D.api(1);
  melee('石槍', 80, 2.6, 1.6, 'thrust', 'spear'); melee('木槍', 60, 2.6, 1.3, 'thrust', 'spear'); melee('石斧', 100, 2.0, 1.8, 'cut', 'axe');
  melee('石刀', 45, 1.7, 0.6, 'cut', 'short'); melee('骨製短剣', 35, 1.5, 0.3, 'thrust', 'dagger'); melee('棍棒', 90, 1.9, 1.5, 'blunt', 'club');
  melee('黒曜石の刃', 65, 1.7, 0.6, 'cut', 'short');
  shot('投石紐', 70, 35, 18, 3, 'sling', { type: 'blunt', mass: 0.3 }); shot('投槍', 220, 24, 14, 4, 'javelin', { type: 'thrust', mass: 1 });
  shot('原始弓', 40, 40, 20, 3.5, 'bow', { type: 'thrust', mass: 0.7 });
  armor('革張り盾', 'shield', 45, 3, 'hide'); armor('木盾', 'shield', 60, 4, 'round');
  armor('革の胸当て', 'body', 25, 3, 'leather'); armor('毛皮鎧', 'body', 20, 4, 'fur'); armor('骨製鎧', 'body', 35, 6, 'bone'); armor('革兜', 'head', 30, 0.8, 'cap');
  gear('投射弾袋', 'pouch'); gear('石矢', 'quiver', { ammo: 0.95 }); gear('矢筒', 'quiver', { reload: 0.15 }); gear('狩猟用具', 'tools', { acc: 0.1 });
  gear('携帯食料', 'pack', { regen: 0.2 }); gear('部族旗', 'flag', { aura: { power: 0.06 } });
  const skin = { head: 'hair', body: '毛皮鎧' };
  units('歩兵', [
    ['戦士', { w: '石槍', body: '革の胸当て', sh: '革張り盾' }],
    ['槍兵', { w: '木槍', ...skin }],
    ['斧戦士', { w: '石斧', ...skin }],
    ['盾持ち戦士', { w: '石刀', body: '革の胸当て', sh: '木盾' }],
    ['部族長親衛隊', { w: '黒曜石の刃', body: '骨製鎧', head: '革兜', sh: '木盾' }],
    ['棍棒兵', { w: '棍棒', ...skin }],
  ]);
  units('遠距離兵', [
    ['投石兵', { w: '投石紐', ...skin, gear: '投射弾袋' }],
    ['狩人', { w: '原始弓', ...skin, gear: '狩猟用具' }],
    ['投槍兵', { w: '投槍', ...skin }],
    ['原始弓兵', { w: '原始弓', ...skin, gear: '矢筒' }],
  ]);
  units('特殊兵', [
    ['斥候', { w: '骨製短剣', head: 'hood', body: '革の胸当て', speed: 1.35 }],
    ['呪術師', { w: '棍棒', head: 'feather', body: '毛皮鎧', aura: { heal: 3 } }],
    ['部族長', { w: '石斧', head: 'feather', body: '骨製鎧', gear: '部族旗', hp: 1.5 }],
    ['荷運び兵', { w: '石刀', ...skin, gear: '携帯食料', aura: { reload: 0.2 } }],
  ]);
})(globalThis.MSF.DATA);
