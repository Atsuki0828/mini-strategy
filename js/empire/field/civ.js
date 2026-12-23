/* 文明固有ユニット。武器と防具は各時代のものを使う */
(function (D) {
  const { melee, units } = D.api(6);
  melee('薙刀', 180, 3.0, 2.5, 'cut', 'halberd'); melee('大太刀', 220, 2.9, 3, 'cut', 'great'); melee('太刀', 130, 2.4, 1.2, 'cut', 'curved');
  melee('カマ剣', 120, 2.0, 1.4, 'cut', 'curved'); melee('投斧', 130, 1.9, 1, 'cut', 'axe');
  const { shot } = D.api(6);
  shot('投げ斧', 150, 20, 12, 3.5, 'axe', { type: 'cut', mass: 1 }); shot('火箭', 600, 60, 20, 6, 'bow', { tnt: 30, splash: 2.5 });
  const horse = { mount: 'horse' }, bronze = { head: '青銅兜' }, yoroi = { head: 'kabuto', body: 'yoroi' };
  const civ = (name, list) => units(name, list);
  civ('エジプト', [['戦車弓兵', { w: '複合弓', veh: 'chariot', ...bronze, body: '鱗状鎧' }], ['王家親衛隊', { w: 'カマ剣', ...bronze, body: '鱗状鎧', sh: '青銅盾', hp: 1.35 }],
    ['ナイル槍兵', { w: '青銅槍', head: 'hood', body: '革の胸当て', sh: '革張り盾' }], ['カマ剣兵', { w: 'カマ剣', ...bronze, body: '革の胸当て', sh: '円盾' }]]);
  civ('華夏', [['連弩兵', { w: '連弩', head: '鉄兜', body: '鱗甲', gear: '弩矢' }], ['重装弩兵', { w: '重弩', head: '鉄兜', body: '鱗甲', gear: '徹甲矢' }],
    ['火槍兵', { w: '火槍', head: '鉄兜', body: '鱗甲' }], ['皇帝親衛隊', { w: 'ハルバード', head: 'crest', body: '鱗甲', limb: '鋼鉄製腕当て', hp: 1.4 }], ['火箭兵', { w: '火箭', head: '鉄兜', body: '強化革鎧' }]]);
  civ('インダス', [['戦象', { w: '青銅槍', mount: 'elephant', ...bronze, body: '革の胸当て' }], ['象上弓兵', { w: '長弓', mount: 'elephant', head: '革兜', body: '革の胸当て' }],
    ['曲刀兵', { w: '曲刀', head: '革兜', body: '革の胸当て', sh: '円盾' }], ['象上槍兵', { w: '長槍', mount: 'elephant', ...bronze, body: '鱗状鎧' }]]);
  civ('ギリシア', [['ホプリタイ', { w: '鉄槍', ...bronze, body: '青銅鎧', limb: '脛当て', sh: '青銅盾' }], ['ファランクス槍兵', { w: '長槍', ...bronze, body: '青銅鎧', sh: '円盾' }],
    ['精鋭重装歩兵', { w: '鉄剣', head: 'crest', body: '青銅鎧', limb: '脛当て', sh: '青銅盾', hp: 1.3 }], ['ヘタイロイ騎兵', { w: '騎槍', ...bronze, body: '鉄製胸甲', ...horse, hp: 1.2 }]]);
  civ('ケルト', [['氏族戦士', { w: '鉄剣', head: 'hair', body: '毛皮鎧', sh: '長方形盾' }], ['大剣兵', { w: '大剣', head: 'hair', body: '革の胸当て' }],
    ['戦斧兵', { w: '両手斧', head: 'hair', body: '毛皮鎧' }], ['森林奇襲兵', { w: '鉄剣', head: 'hood', body: '革の胸当て', speed: 1.3 }]]);
  civ('アンデス', [['山岳投石兵', { w: '投石紐', head: 'hood', body: '布製防具', gear: '投石弾', speed: 1.1 }], ['山岳斥候', { w: '石刀', head: 'hood', body: '布製防具', speed: 1.4 }],
    ['精鋭棍棒兵', { w: '棍棒', head: 'feather', body: '布製防具', sh: '木盾', hp: 1.25 }], ['山岳補給隊', { w: '石刀', head: 'hood', body: '布製防具', gear: '携帯食料', aura: { reload: 0.2, regen: 0.2 } }]]);
  civ('オルメカ', [['黒曜石戦士', { w: '黒曜石の刃', head: 'feather', body: '革の胸当て', sh: '革張り盾' }], ['密林狩人', { w: '原始弓', head: 'hair', body: '毛皮鎧', gear: '狩猟用具' }],
    ['密林斥候', { w: '骨製短剣', head: 'hair', body: '革の胸当て', speed: 1.4 }], ['精鋭投槍兵', { w: '投槍', head: 'feather', body: '革の胸当て', hp: 1.25 }]]);
  civ('シュメール', [['戦闘車', { w: '青銅槍', veh: 'chariot', ...bronze, body: '革の胸当て' }], ['重装槍兵', { w: '青銅槍', ...bronze, body: '青銅鎧', sh: '大盾' }],
    ['都市守備兵', { w: '青銅槍', ...bronze, body: '革の胸当て', sh: '長方形盾' }], ['神殿親衛隊', { w: '青銅斧', head: 'crest', body: '青銅鎧', sh: '青銅盾', hp: 1.35 }]]);
  civ('スキタイ', [['草原弓騎兵', { w: '複合弓', head: 'hood', body: '革の胸当て', ...horse, speed: 1.15 }], ['重装遊牧騎兵', { w: '騎槍', ...bronze, body: '鱗状鎧', barding: '馬用革鎧', ...horse }],
    ['騎馬投槍兵', { w: '投槍', head: 'hood', body: '革の胸当て', ...horse }], ['遊牧民斥候', { w: '短剣', head: 'hood', body: '革の胸当て', ...horse, speed: 1.35 }]]);
  civ('ヤマト', [['武士', { w: '太刀', ...yoroi, hp: 1.25 }], ['足軽', { w: '太刀', head: '鉄兜', body: '胸甲' }], ['槍足軽', { w: '長槍', head: '鉄兜', body: '胸甲' }],
    ['弓足軽', { w: '長弓', head: '鉄兜', body: '胸甲' }], ['鉄砲足軽', { w: '火縄銃', head: '鉄兜', body: '胸甲', gear: '黒色火薬' }], ['薙刀兵', { w: '薙刀', ...yoroi }],
    ['大太刀兵', { w: '大太刀', ...yoroi }], ['騎馬武者', { w: '太刀', ...yoroi, ...horse }], ['弓騎馬武者', { w: '長弓', ...yoroi, ...horse }],
    ['忍者', { w: '短剣', head: 'hood', body: 'robe', speed: 1.5 }], ['僧兵', { w: '薙刀', head: 'hood', body: 'robe' }], ['旗本', { w: '太刀', head: 'kabuto', body: 'yoroi', gear: '軍旗', hp: 1.4 }]]);
  civ('ミシシッピ', [['森林弓兵', { w: '原始弓', head: 'feather', body: '毛皮鎧', gear: '矢筒' }], ['部族精鋭兵', { w: '石斧', head: 'feather', body: '骨製鎧', sh: '木盾', hp: 1.3 }],
    ['森林斥候', { w: '石刀', head: 'hair', body: '革の胸当て', speed: 1.4 }], ['精鋭投斧兵', { w: '投げ斧', head: 'feather', body: '革の胸当て', hp: 1.2 }]]);
})(globalThis.MSF.DATA);
