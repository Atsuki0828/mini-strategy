/* 第4時代 火薬時代 */
(function (D) {
  const { melee, shot, armor, gear, units } = D.api(4);
  shot('火縄銃', 2300, 60, 28, 18, 'longgun'); shot('車輪式銃', 2000, 55, 28, 18, 'longgun'); shot('フリントロック銃', 2200, 65, 30, 14, 'longgun');
  shot('マスケット銃', 2800, 70, 32, 13, 'longgun'); shot('前装ライフル', 2100, 120, 70, 16, 'longgun'); shot('精密銃身', 2400, 150, 100, 17, 'longgun');
  shot('カービン銃', 1500, 55, 28, 10, 'gun'); shot('拳銃', 500, 25, 10, 8, 'pistol'); shot('騎兵銃', 1400, 50, 25, 11, 'gun');
  shot('手榴弾', 100, 20, 14, 6, 'grenade', { tnt: 60, splash: 4 });
  shot('軽量大砲', 300000, 150, 70, 12, 'none', { pen: 80, splash: 2 }); shot('重量大砲', 900000, 200, 90, 22, 'none', { pen: 140, splash: 3 });
  shot('榴弾砲', 250000, 190, 80, 16, 'none', { pen: 30, tnt: 700, splash: 11 }); shot('臼砲', 80000, 140, 50, 20, 'none', { tnt: 1500, splash: 14, pen: 20 });
  melee('銃剣', 120, 2.5, 4.5, 'thrust', 'bayonet'); melee('サーベル', 110, 2.2, 1, 'cut', 'curved'); melee('レイピア', 70, 2.4, 1.1, 'thrust', 'rapier'); melee('騎兵槍', 350, 3.4, 3, 'thrust', 'lance');
  armor('軍服', 'body', 15, 2, 'coat'); armor('強化軍服', 'body', 30, 3, 'coat'); armor('革製胸当て', 'body', 40, 4, 'leather');
  armor('鋼鉄製胸甲', 'body', 700, 8, 'plate'); armor('胸甲騎兵用鎧', 'body', 900, 12, 'plate');
  armor('軍帽', 'head', 15, 0.5, 'shako'); armor('鉄製軍帽', 'head', 160, 1.5, 'morion'); armor('軽量馬鎧', 'mount', 60, 12, 'barding'); armor('防護手袋', 'limb', 20, 0.5, 'glove');
  gear('榴弾箱', 'box', { ammo: 1.15, reload: 0.1 }); gear('黒色火薬', 'pouch', { ammo: 1.0, reload: 0.05 }); gear('鉛弾', 'pouch', { ammo: 1.08 });
  gear('紙製薬莢', 'pouch', { reload: 0.25 }); gear('弾薬箱', 'box', { aura: { reload: 0.2 } }); gear('砲弾', 'box', { ammo: 1.05 });
  gear('榴弾', 'box', { ammo: 1.1 }); gear('散弾', 'box', { acc: 0.3, ammo: 0.8 }); gear('軍用望遠鏡', 'scope', { acc: 0.15 }); gear('測距器', 'scope', { aura: { acc: 0.15 } });
  gear('軍旗', 'flag', { aura: { power: 0.08 } }); gear('軍楽器', 'horn', { aura: { reload: 0.12 } }); gear('野戦医療箱', 'medkit', { aura: { heal: 6 } });
  gear('軍用馬車', 'box', { aura: { regen: 0.2, reload: 0.1 } }); gear('砲車', 'none', { speed: 0.4 }); gear('補給物資', 'pack', { aura: { reload: 0.2 } });
  gear('塹壕構築用具', 'tools', { aura: { repair: 8 } });
  const c = { head: '軍帽', body: '軍服' }, horse = { mount: 'horse' };
  units('歩兵', [
    ['銃兵', { w: 'フリントロック銃', ...c, gear: '紙製薬莢' }],
    ['火縄銃兵', { w: '火縄銃', head: '鉄製軍帽', body: '革製胸当て', gear: '黒色火薬' }],
    ['マスケット銃兵', { w: 'マスケット銃', ...c, gear: '鉛弾' }],
    ['戦列歩兵', { w: 'マスケット銃', ...c, gear: '紙製薬莢' }],
    ['銃剣兵', { w: '銃剣', ...c }],
    ['擲弾兵', { w: '手榴弾', head: '軍帽', body: '強化軍服', gear: '榴弾箱' }],
    ['近衛歩兵', { w: 'マスケット銃', head: '軍帽', body: '強化軍服', gear: '紙製薬莢', hp: 1.3 }],
    ['精鋭戦列歩兵', { w: 'マスケット銃', head: '軍帽', body: '強化軍服', gear: '紙製薬莢', hp: 1.2 }],
    ['パイク兵', { w: { name: 'パイク', kind: 'melee', J: 130, reach: 5, mass: 5, type: 'thrust', shape: 'pike' }, head: '鉄製軍帽', body: '鋼鉄製胸甲' }],
    ['民兵', { w: '火縄銃', head: 'hood', body: '軍服', hp: 0.85 }],
    ['傭兵銃兵', { w: '車輪式銃', head: '鉄製軍帽', body: '革製胸当て' }],
    ['海兵隊', { w: 'フリントロック銃', ...c, gear: '紙製薬莢', speed: 1.1, hp: 1.15 }],
  ]);
  units('遠距離兵', [
    ['散兵', { w: 'フリントロック銃', ...c, speed: 1.15 }],
    ['猟兵', { w: '前装ライフル', ...c }],
    ['狙撃兵', { w: '精密銃身', head: 'hood', body: '軍服', gear: '軍用望遠鏡' }],
    ['ライフル射手', { w: '前装ライフル', ...c, gear: '鉛弾' }],
    ['軽歩兵', { w: 'カービン銃', ...c, speed: 1.2 }],
    ['精鋭散兵', { w: '前装ライフル', head: '軍帽', body: '強化軍服', speed: 1.15, hp: 1.2 }],
    ['擲弾筒兵', { w: { name: '擲弾筒', kind: 'ranged', J: 2000, range: 55, half: 25, reload: 14, type: 'bullet', tnt: 120, splash: 5, shape: 'tube' }, ...c, gear: '榴弾' }],
  ]);
  units('騎兵', [
    ['竜騎兵', { w: 'カービン銃', head: '鉄製軍帽', body: '強化軍服', ...horse }],
    ['軽騎兵', { w: 'サーベル', ...c, ...horse, speed: 1.15 }],
    ['重騎兵', { w: 'サーベル', head: '鉄製軍帽', body: '鋼鉄製胸甲', barding: '軽量馬鎧', ...horse }],
    ['胸甲騎兵', { w: 'サーベル', head: '鉄製軍帽', body: '胸甲騎兵用鎧', limb: '防護手袋', ...horse, hp: 1.2 }],
    ['ユサール騎兵', { w: 'サーベル', ...c, ...horse, speed: 1.2 }],
    ['槍騎兵', { w: '騎兵槍', ...c, ...horse }],
    ['騎馬銃兵', { w: '騎兵銃', ...c, ...horse }],
    ['近衛騎兵', { w: 'レイピア', head: '鉄製軍帽', body: '鋼鉄製胸甲', ...horse, hp: 1.35 }],
    ['偵察騎兵', { w: '拳銃', ...c, gear: '軍用望遠鏡', ...horse, speed: 1.3 }],
  ]);
  const g = (veh, w, x) => ({ veh, w, ...c, ...x });
  units('砲兵', [
    ['大砲', g('cannon', '軽量大砲', { gear: '砲弾' })],
    ['軽砲兵', g('cannon', '軽量大砲', { gear: '砲車' })],
    ['重砲兵', g('cannon', '重量大砲', { gear: '砲弾' })],
    ['野戦砲兵', g('cannon', '軽量大砲', { gear: '榴弾' })],
    ['騎馬砲兵', g('cannon', '軽量大砲', { gear: '砲車', speed: 2 })],
    ['榴弾砲', g('howitzer', '榴弾砲')],
    ['臼砲', g('mortar', '臼砲')],
    ['攻城砲', g('cannon', '重量大砲', { hp: 1.4, speed: 0.6 })],
    ['ロケット砲兵', g('rocket', { name: 'コングリーヴ・ロケット', kind: 'ranged', J: 50000, range: 170, half: 35, reload: 10, type: 'bullet', tnt: 800, splash: 10, pen: 15, shape: 'none' })],
    ['多砲身砲', g('multigun', { name: '多砲身射撃', kind: 'ranged', J: 2500, range: 90, half: 45, reload: 0.35, type: 'bullet', shape: 'none' })],
  ]);
  units('特殊兵', [
    ['将軍', { w: 'サーベル', head: 'crest', body: '強化軍服', gear: '軍旗', ...horse, hp: 1.6 }],
    ['参謀', { w: '拳銃', ...c, gear: '軍用望遠鏡', aura: { acc: 0.1, reload: 0.08 } }],
    ['軍旗兵', { w: 'サーベル', ...c, gear: '軍旗' }],
    ['鼓笛兵', { w: '拳銃', ...c, back: 'drum', gear: '軍楽器' }],
    ['軍楽隊', { w: '拳銃', head: '軍帽', body: '強化軍服', gear: '軍楽器' }],
    ['軍医', { w: '拳銃', ...c, gear: '野戦医療箱' }],
    ['衛生兵', { w: '拳銃', ...c, back: 'medkit', aura: { heal: 4 } }],
    ['工兵', { w: 'カービン銃', ...c, gear: '塹壕構築用具' }],
    ['架橋工兵', { w: 'カービン銃', ...c, gear: '塹壕構築用具', back: 'ladder' }],
    ['塹壕工兵', { w: 'カービン銃', head: '鉄製軍帽', body: '強化軍服', gear: '塹壕構築用具' }],
    ['弾薬輸送隊', { veh: 'wagon', gear: '弾薬箱' }],
    ['補給部隊', { veh: 'wagon', gear: '軍用馬車' }],
    ['伝令騎兵', { w: '拳銃', ...c, ...horse, speed: 1.4, aura: { reload: 0.06 } }],
  ]);
})(globalThis.MSF.DATA);
