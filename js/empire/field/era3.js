/* 第3時代 中世 */
(function (D) {
  const { melee, shot, armor, gear, units } = D.api(3);
  melee('鋼鉄剣', 110, 2.2, 1.1, 'cut', 'sword'); melee('ロングソード', 130, 2.5, 1.5, 'cut', 'sword'); melee('ショートソード', 80, 1.8, 0.8, 'thrust', 'short');
  melee('両手剣', 190, 2.8, 2.5, 'cut', 'great'); melee('大剣', 210, 2.9, 3.2, 'cut', 'great'); melee('曲刀', 120, 2.2, 1.1, 'cut', 'curved');
  melee('戦斧', 160, 2.2, 2, 'cut', 'axe'); melee('両手斧', 220, 2.6, 3, 'cut', 'bigaxe'); melee('戦鎚', 170, 2.2, 2.2, 'blunt', 'mace');
  melee('メイス', 130, 1.9, 1.8, 'blunt', 'mace'); melee('フレイル', 150, 2.2, 2, 'blunt', 'flail'); melee('ハルバード', 230, 3.3, 3, 'cut', 'halberd');
  melee('パイク', 130, 5.0, 5, 'thrust', 'pike'); melee('長槍', 125, 4.0, 3.5, 'thrust', 'pike'); melee('重騎槍', 450, 3.6, 5, 'thrust', 'lance');
  shot('短弓', 55, 40, 22, 3, 'bow', { type: 'thrust' }); shot('長弓', 110, 70, 35, 4.5, 'longbow', { type: 'thrust' });
  shot('強化複合弓', 95, 65, 35, 4, 'bow', { type: 'thrust' }); shot('弩', 130, 60, 35, 9, 'crossbow', { type: 'thrust' });
  shot('重弩', 200, 70, 40, 14, 'crossbow', { type: 'thrust' }); shot('連弩', 35, 35, 16, 0.9, 'crossbow', { type: 'thrust' });
  shot('火槍', 500, 14, 8, 20, 'longgun', { type: 'thrust', tnt: 5 }); shot('初期型手銃', 900, 30, 14, 25, 'longgun');
  armor('板金鎧', 'body', 220, 22, 'plate'); armor('全身板金鎧', 'body', 260, 28, 'plate', { full: true }); armor('鎖帷子', 'body', 120, 11, 'mail', { thrust: 0.7 });
  armor('強化革鎧', 'body', 55, 8, 'leather'); armor('布製防具', 'body', 40, 6, 'coat'); armor('鱗甲', 'body', 130, 15, 'scale'); armor('胸甲', 'body', 180, 9, 'plate');
  armor('鉄兜', 'head', 120, 2, 'iron'); armor('グレートヘルム', 'head', 190, 3.5, 'great'); armor('バシネット', 'head', 180, 3, 'bascinet');
  armor('木製盾', 'shield', 70, 4, 'round'); armor('鉄製盾', 'shield', 140, 7, 'round'); armor('カイトシールド', 'shield', 90, 6, 'kite');
  armor('ヒーターシールド', 'shield', 100, 5, 'heater'); armor('パヴィース', 'shield', 160, 10, 'pavise');
  armor('鋼鉄製腕当て', 'limb', 140, 3, 'greave'); armor('鋼鉄製脛当て', 'limb', 150, 3, 'greave'); armor('馬鎧', 'mount', 130, 30, 'barding');
  gear('軽軍馬', 'none', { speed: 0.12 }); gear('重軍馬', 'none', { speed: -0.08, hp: 0.4 }); gear('精鋭軍馬', 'none', { speed: 0.1, hp: 0.25 });
  gear('鐙', 'none', { power: 0.1 }); gear('強化鞍', 'none', { power: 0.08, hp: 0.05 }); gear('鉄製馬蹄', 'none', { speed: 0.06 });
  gear('鋼鉄矢', 'quiver', { ammo: 1.2 }); gear('火矢', 'quiver', { ammo: 1.1 }); gear('弩矢', 'quiver', { ammo: 1.1 }); gear('徹甲矢', 'quiver', { ammo: 1.35 });
  gear('攻城用石弾', 'box', { ammo: 1.25 }); gear('軍旗', 'flag', { aura: { power: 0.08 } }); gear('角笛', 'horn', { aura: { reload: 0.1 } });
  gear('野戦医療具', 'medkit', { aura: { heal: 5 } }); gear('攻城用工具', 'tools', { aura: { repair: 8 } }); gear('補給馬車', 'box', { aura: { reload: 0.25 } });
  const iron = { head: '鉄兜' }, horse = { mount: 'horse' };
  units('歩兵', [
    ['重装歩兵', { w: 'ロングソード', head: 'バシネット', body: '板金鎧', sh: 'ヒーターシールド' }],
    ['軽装歩兵', { w: 'ショートソード', ...iron, body: '強化革鎧', sh: '木製盾', speed: 1.15 }],
    ['盾剣兵', { w: '鋼鉄剣', ...iron, body: '鎖帷子', sh: 'カイトシールド' }],
    ['長槍兵', { w: '長槍', ...iron, body: '鎖帷子' }],
    ['パイク兵', { w: 'パイク', ...iron, body: '胸甲' }],
    ['ハルバード兵', { w: 'ハルバード', ...iron, body: '胸甲' }],
    ['両手剣兵', { w: '両手剣', ...iron, body: '胸甲', limb: '鋼鉄製腕当て' }],
    ['戦斧兵', { w: '両手斧', ...iron, body: '鎖帷子' }],
    ['戦鎚兵', { w: '戦鎚', ...iron, body: '鱗甲' }],
    ['下馬騎士', { w: 'ロングソード', head: 'グレートヘルム', body: '全身板金鎧', sh: 'ヒーターシールド', hp: 1.2 }],
    ['王国親衛隊', { w: 'ハルバード', head: 'バシネット', body: '板金鎧', limb: '鋼鉄製脛当て', hp: 1.3 }],
    ['城塞守備兵', { w: '長槍', ...iron, body: '鎖帷子', sh: '鉄製盾' }],
    ['農民徴集兵', { w: '戦斧', head: 'hood', body: '布製防具', hp: 0.85 }],
    ['傭兵', { w: 'フレイル', ...iron, body: '胸甲', sh: '木製盾' }],
    ['精鋭近衛兵', { w: '大剣', head: 'グレートヘルム', body: '全身板金鎧', limb: '鋼鉄製腕当て', hp: 1.4 }],
  ]);
  units('遠距離兵', [
    ['弩兵', { w: '弩', ...iron, body: '鎖帷子', gear: '弩矢' }],
    ['短弓兵', { w: '短弓', head: 'hood', body: '布製防具', gear: '鋼鉄矢' }],
    ['長弓兵', { w: '長弓', ...iron, body: '布製防具', gear: '徹甲矢' }],
    ['複合弓兵', { w: '強化複合弓', ...iron, body: '強化革鎧', gear: '鋼鉄矢' }],
    ['重弩兵', { w: '重弩', ...iron, body: '胸甲', gear: '弩矢' }],
    ['パヴィース弩兵', { w: '弩', ...iron, body: '鎖帷子', sh: 'パヴィース', gear: '弩矢' }],
    ['連弩兵', { w: '連弩', ...iron, body: '強化革鎧', gear: '弩矢' }],
    ['精鋭弓兵', { w: '長弓', head: 'バシネット', body: '胸甲', gear: '徹甲矢', hp: 1.2 }],
    ['火矢兵', { w: '長弓', head: 'hood', body: '布製防具', gear: '火矢' }],
  ]);
  units('騎兵', [
    ['騎士', { w: '重騎槍', head: 'グレートヘルム', body: '板金鎧', sh: 'ヒーターシールド', barding: '馬鎧', ...horse }],
    ['軽騎兵', { w: '鋼鉄剣', ...iron, body: '強化革鎧', ...horse, speed: 1.15 }],
    ['重装騎兵', { w: 'メイス', head: 'バシネット', body: '胸甲', sh: '鉄製盾', barding: '馬鎧', ...horse }],
    ['槍騎兵', { w: '重騎槍', ...iron, body: '鎖帷子', ...horse }],
    ['騎馬弓兵', { w: '強化複合弓', ...iron, body: '強化革鎧', ...horse }],
    ['騎馬弩兵', { w: '弩', ...iron, body: '鎖帷子', ...horse }],
    ['重装騎士', { w: '重騎槍', head: 'グレートヘルム', body: '全身板金鎧', sh: '鉄製盾', barding: '馬鎧', ...horse, hp: 1.2 }],
    ['王国近衛騎士', { w: 'ロングソード', head: 'バシネット', body: '全身板金鎧', sh: 'ヒーターシールド', barding: '馬鎧', ...horse, hp: 1.35 }],
    ['騎士団', { w: '重騎槍', head: 'グレートヘルム', body: '板金鎧', sh: 'カイトシールド', barding: '馬鎧', gear: '軍旗', ...horse }],
    ['斥候騎兵', { w: 'ショートソード', head: 'hood', body: '布製防具', ...horse, speed: 1.3 }],
  ]);
  const siege = (veh, name, J, range, half, reload, x) => ({ veh, w: { name, kind: 'ranged', J, range, half, reload, type: 'blunt', shape: 'none', ...x } });
  units('攻城兵器', [
    ['投石機', siege('catapult', '石弾', 9000, 110, 45, 14, { splash: 3, pen: 10 })],
    ['大型投石機', siege('catapult', '大石弾', 25000, 120, 45, 20, { splash: 4, pen: 18 })],
    ['トレビュシェット', siege('trebuchet', '巨石弾', 70000, 160, 60, 30, { splash: 5, pen: 30 })],
    ['重バリスタ', siege('ballista', '大矢', 3000, 110, 70, 11, { type: 'thrust', pen: 6 })],
    ['大型破城槌', { veh: 'ram', ...iron, body: '鎖帷子', hp: 1.6 }],
    ['攻城塔', { veh: 'tower', w: '弩', body: '鎖帷子' }],
    ['火炎投石機', siege('catapult', '火炎弾', 7000, 105, 40, 16, { splash: 5, tnt: 60 })],
    ['初期型大砲', siege('cannon', '石丸', 150000, 140, 55, 35, { splash: 1.2, pen: 60 })],
  ]);
  units('特殊兵', [
    ['将軍', { w: 'ロングソード', head: 'crest', body: '全身板金鎧', gear: '軍旗', barding: '馬鎧', ...horse, hp: 1.6 }],
    ['騎士団長', { w: '大剣', head: 'crest', body: '全身板金鎧', gear: '角笛', ...horse, hp: 1.5 }],
    ['軍旗兵', { w: 'ショートソード', ...iron, body: '鎖帷子', gear: '軍旗' }],
    ['鼓手', { w: 'ショートソード', head: 'hood', body: '布製防具', back: 'drum', aura: { reload: 0.12 } }],
    ['軍医', { w: 'ショートソード', head: 'hood', body: '布製防具', gear: '野戦医療具' }],
    ['従軍聖職者', { w: 'メイス', head: 'hood', body: 'robe', aura: { heal: 2, power: 0.05 } }],
    ['攻城工兵', { w: '戦斧', ...iron, body: '強化革鎧', gear: '攻城用工具' }],
    ['野戦工兵', { w: '戦鎚', ...iron, body: '布製防具', gear: '攻城用工具' }],
    ['補給隊', { veh: 'wagon', gear: '補給馬車' }],
    ['輸送馬車', { veh: 'wagon', aura: { reload: 0.15, regen: 0.2 } }],
    ['密偵', { w: 'ショートソード', head: 'hood', body: 'robe', speed: 1.4 }],
  ]);
})(globalThis.MSF.DATA);
