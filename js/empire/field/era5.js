/* 第5時代 産業時代 */
(function (D) {
  const { melee, shot, armor, gear, units } = D.api(5);
  const g = (name, J, range, half, reload, shape, x) => shot(name, J, range, half, reload, shape, x);
  g('ボルトアクションライフル', 3500, 160, 90, 3.5, 'longgun'); g('半自動小銃', 3300, 150, 85, 1.4, 'longgun'); g('自動小銃', 2000, 120, 60, 0.45, 'smg');
  g('短機関銃', 570, 60, 25, 0.22, 'smg'); g('軽機関銃', 3200, 150, 70, 0.28, 'mg'); g('重機関銃', 17000, 200, 100, 0.25, 'mg', { pen: 22 });
  g('狙撃銃', 3600, 220, 160, 5, 'longgun'); g('拳銃', 520, 30, 12, 1.2, 'pistol'); g('軍用散弾銃', 2600, 28, 18, 1.2, 'gun');
  g('手榴弾', 100, 25, 16, 5, 'grenade', { tnt: 60, splash: 5 }); g('対戦車手榴弾', 300, 18, 12, 7, 'grenade', { tnt: 500, splash: 3, pen: 60 });
  g('対戦車ライフル', 30000, 120, 70, 5, 'longgun', { pen: 35 }); g('対戦車ロケット', 100000, 60, 30, 9, 'tube', { tnt: 700, splash: 3, pen: 150 });
  g('火炎放射器', 900, 22, 30, 0.4, 'tube', { type: 'fire', splash: 1.8 }); g('迫撃砲', 30000, 160, 70, 4, 'none', { tnt: 500, splash: 10, pen: 8 });
  g('戦車砲', 1500000, 220, 140, 6, 'none', { tnt: 600, splash: 7, pen: 90 }); g('対戦車砲', 1000000, 200, 140, 4, 'none', { pen: 100, splash: 1 });
  g('榴弾砲', 3000000, 260, 90, 10, 'none', { tnt: 4000, splash: 20, pen: 50 }); g('高射砲', 3500000, 250, 150, 4, 'none', { tnt: 700, splash: 8, pen: 110 });
  melee('銃剣', 130, 2.5, 4.5, 'thrust', 'bayonet'); melee('軍刀', 120, 2.2, 1.1, 'cut', 'curved');
  armor('軍服', 'body', 15, 2, 'coat'); armor('防寒軍服', 'body', 30, 5, 'coat'); armor('迷彩服', 'body', 15, 2, 'coat', { hide: 0.12 });
  armor('鋼鉄製ヘルメット', 'head', 450, 1.2, 'steel'); armor('防弾胸甲', 'body', 900, 10, 'vest'); armor('防弾ベスト', 'body', 700, 7, 'vest');
  armor('ガスマスク', 'head', 10, 0.8, 'gas'); armor('軍用ブーツ', 'limb', 20, 1, 'glove', { speed: 0.04 });
  armor('戦車用軽装甲', 'hull', 0, 0, 'none', { mm: 25 }); armor('戦車用標準装甲', 'hull', 0, 0, 'none', { mm: 55 });
  armor('戦車用重装甲', 'hull', 0, 0, 'none', { mm: 100 }); armor('増加装甲', 'hull', 0, 0, 'none', { add: 20 });
  gear('給弾帯', 'pouch', { reload: 0.15 }); gear('小銃弾', 'pouch', { ammo: 1.05 }); gear('機関銃弾', 'box', { ammo: 1.05 }); gear('徹甲弾', 'box', { pen: 1.3 });
  gear('榴弾', 'box', { ammo: 1.1 }); gear('発煙弾', 'box', { aura: { acc: 0.05 } }); gear('迫撃砲弾', 'box', { ammo: 1.1 }); gear('戦車砲弾', 'box', { pen: 1.15 });
  gear('弾薬箱', 'box', { aura: { reload: 0.25 } }); gear('無線機', 'radio', { aura: { acc: 0.12 } }); gear('双眼鏡', 'scope', { acc: 0.1 }); gear('照準器', 'scope', { acc: 0.3 });
  gear('測距儀', 'scope', { aura: { acc: 0.18 } }); gear('携帯医療箱', 'medkit', { aura: { heal: 6 } }); gear('野戦調理器具', 'pack', { aura: { regen: 0.25 } });
  gear('軍用燃料', 'box', { speed: 0.1 }); gear('予備部品', 'box', { aura: { repair: 8 } }); gear('修理工具', 'tools', { aura: { repair: 12 } });
  gear('携帯食料', 'pack', { regen: 0.25 }); gear('軍用テント', 'tent', { aura: { heal: 1.5, regen: 0.15 } });
  const c = { head: '鋼鉄製ヘルメット', body: '軍服' };
  units('歩兵', [
    ['ライフル兵', { w: 'ボルトアクションライフル', ...c, gear: '小銃弾' }],
    ['徴集歩兵', { w: 'ボルトアクションライフル', ...c, hp: 0.85 }],
    ['正規歩兵', { w: '半自動小銃', ...c, gear: '小銃弾' }],
    ['精鋭歩兵', { w: '半自動小銃', ...c, limb: '軍用ブーツ', hp: 1.25 }],
    ['突撃歩兵', { w: '短機関銃', head: '鋼鉄製ヘルメット', body: '防弾胸甲', speed: 1.15 }],
    ['山岳兵', { w: 'ボルトアクションライフル', head: '鋼鉄製ヘルメット', body: '防寒軍服', speed: 1.15 }],
    ['海兵隊', { w: '半自動小銃', head: '鋼鉄製ヘルメット', body: '迷彩服', hp: 1.15 }],
    ['空挺兵', { w: '短機関銃', head: '鋼鉄製ヘルメット', body: '迷彩服', gear: '携帯食料', hp: 1.2 }],
    ['近衛歩兵', { w: '半自動小銃', head: '鋼鉄製ヘルメット', body: '防弾ベスト', hp: 1.3 }],
    ['対戦車兵', { w: '対戦車ロケット', ...c }],
    ['火炎放射兵', { w: '火炎放射器', head: 'ガスマスク', body: '防寒軍服' }],
    ['自動小銃兵', { w: '自動小銃', ...c, gear: '給弾帯' }],
    ['塹壕歩兵', { w: '軍用散弾銃', head: '鋼鉄製ヘルメット', body: '防弾胸甲' }],
  ]);
  units('遠距離兵', [
    ['機関銃兵', { w: '軽機関銃', ...c, gear: '給弾帯' }],
    ['軽機関銃兵', { w: '軽機関銃', ...c, gear: '機関銃弾', speed: 1.05 }],
    ['重機関銃兵', { w: '重機関銃', ...c, gear: '弾薬箱', speed: 0.6 }],
    ['狙撃兵', { w: '狙撃銃', head: 'hood', body: '迷彩服', gear: '照準器' }],
    ['精鋭狙撃兵', { w: '狙撃銃', head: 'hood', body: '迷彩服', gear: '照準器', hp: 1.25 }],
    ['迫撃砲兵', { veh: 'mortar', w: '迫撃砲', ...c, gear: '迫撃砲弾' }],
    ['擲弾兵', { w: '手榴弾', ...c }],
    ['対戦車ライフル兵', { w: '対戦車ライフル', ...c, gear: '徹甲弾' }],
  ]);
  const v = (veh, hull, w, x) => ({ veh, hull, w, ...x });
  units('機甲・車両', [
    ['戦車', v('mtank', '戦車用標準装甲', '戦車砲', { gear: '戦車砲弾', coax: true })],
    ['軍用自動車', v('car', null, '軽機関銃', { gear: '軍用燃料' })],
    ['軍用トラック', v('truck', null, null, { gear: '弾薬箱' })],
    ['軍用オートバイ', v('moto', null, '短機関銃', c)],
    ['偵察装甲車', v('armcar', '戦車用軽装甲', '重機関銃', { gear: '無線機' })],
    ['装甲兵員輸送車', v('apc', '戦車用軽装甲', '軽機関銃')],
    ['豆戦車', v('tankette', '戦車用軽装甲', '軽機関銃')],
    ['軽戦車', v('ltank', '戦車用軽装甲', { name: '37mm戦車砲', kind: 'ranged', J: 200000, range: 160, half: 100, reload: 4, type: 'bullet', tnt: 40, splash: 2, pen: 45, shape: 'none' }, { coax: true })],
    ['中戦車', v('mtank', '戦車用標準装甲', '戦車砲', { coax: true })],
    ['重戦車', v('htank', '戦車用重装甲', '高射砲', { coax: true })],
    ['超重戦車', v('shtank', '戦車用重装甲', '高射砲', { plus: 90, coax: true, hp: 1.8 })],
    ['駆逐戦車', v('td', '戦車用標準装甲', '高射砲', { plus: 25 })],
    ['突撃砲', v('assault', '戦車用標準装甲', '戦車砲', { gear: '榴弾' })],
    ['自走砲', v('spg', '戦車用軽装甲', '榴弾砲')],
    ['自走対空砲', v('spaa', '戦車用軽装甲', '重機関銃', { gear: '機関銃弾' })],
    ['装甲列車', v('train', '戦車用標準装甲', '戦車砲', { coax: true, hp: 2.5 })],
  ]);
  const a = (veh, w, x) => ({ veh, w, ...c, ...x });
  const gun = (name, J, range, half, reload, x) => ({ name, kind: 'ranged', J, range, half, reload, type: 'bullet', shape: 'none', ...x });
  units('砲兵', [
    ['野砲', a('cannon', gun('75mm野砲', 900000, 230, 110, 5, { tnt: 650, splash: 11, pen: 70 }))],
    ['軽野砲', a('cannon', gun('軽野砲弾', 500000, 200, 100, 4, { tnt: 400, splash: 9, pen: 45 }), { speed: 1.4 })],
    ['重野砲', a('cannon', gun('105mm野砲', 2000000, 260, 110, 8, { tnt: 2000, splash: 16, pen: 90 }), { speed: 0.7 })],
    ['榴弾砲', a('howitzer', '榴弾砲')],
    ['重榴弾砲', a('howitzer', gun('203mm榴弾', 15000000, 300, 100, 25, { tnt: 16000, splash: 32, pen: 90 }), { speed: 0.5, hp: 1.3 })],
    ['迫撃砲', a('mortar', '迫撃砲')],
    ['重迫撃砲', a('mortar', gun('120mm迫撃砲', 80000, 180, 70, 7, { tnt: 2200, splash: 16, pen: 20 }), { speed: 0.7 })],
    ['対戦車砲', a('atgun', '対戦車砲', { gear: '徹甲弾' })],
    ['高射砲', a('aagun', '高射砲')],
    ['ロケット砲', a('rocket', gun('多連装ロケット', 500000, 250, 50, 3, { tnt: 4900, splash: 18, pen: 30 }))],
    ['列車砲', a('railgun', gun('列車砲弾', 100000000, 320, 130, 45, { tnt: 45000, splash: 48, pen: 250 }), { hp: 3, speed: 0.4 })],
    ['要塞砲', a('fort', gun('要塞砲弾', 25000000, 300, 160, 20, { tnt: 20000, splash: 35, pen: 200 }), { hp: 4, speed: 0, mm: 60 })],
  ]);
  const p = (x) => ({ w: '拳銃', ...c, ...x });
  units('特殊兵', [
    ['将軍', p({ side: '軍刀', head: 'crest', gear: '無線機', hp: 1.6, aura: { power: 0.1, acc: 0.1, reload: 0.1 } })],
    ['参謀', p({ gear: '双眼鏡', aura: { acc: 0.1, reload: 0.08 } })],
    ['通信兵', p({ gear: '無線機' })],
    ['偵察兵', p({ w: '短機関銃', gear: '双眼鏡', speed: 1.3, body: '迷彩服' })],
    ['衛生兵', p({ gear: '携帯医療箱' })],
    ['軍医', p({ gear: '携帯医療箱', aura: { heal: 9 } })],
    ['野戦病院', { veh: 'hospital', aura: { heal: 14 }, gear: '軍用テント' }],
    ['戦闘工兵', p({ w: '短機関銃', gear: '修理工具' })],
    ['架橋工兵', p({ gear: '修理工具', back: 'ladder' })],
    ['地雷処理兵', p({ gear: '修理工具', body: '防弾胸甲' })],
    ['補給部隊', { veh: 'truck', gear: '弾薬箱' }],
    ['弾薬補給車', { veh: 'truck', gear: '弾薬箱' }],
    ['燃料補給車', { veh: 'truck', gear: '軍用燃料', aura: { speed: 0.15 } }],
    ['修理部隊', { veh: 'truck', gear: '予備部品' }],
    ['戦車回収車', { veh: 'apc', hull: '戦車用軽装甲', aura: { repair: 18 } }],
    ['観測兵', p({ gear: '測距儀' })],
  ]);
})(globalThis.MSF.DATA);
