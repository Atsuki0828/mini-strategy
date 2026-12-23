/* 「国家と時代」モードの数値。バランス調整はここだけで完結する。時間の単位は 1刻（1倍速で1秒） */
(function (G) {
  const E = G.E = {
    VERSION: 7,
    // 装具は兵1につき武器・防具を各1点。費用は経済1刻あたり。
    GEAR: {
      spear: { name:'石槍', role:'inf', slot:0, era:0, cost:{wood:7,stone:4}, time:4, fee:.025, atk:.18, guard:.06 },
      shield:{ name:'革張り盾', role:'inf', slot:1, era:0, cost:{wood:9,food:6}, time:5, fee:.035, hp:.24, speed:-.06 },
      pouch: { name:'投射弾袋', role:'rng', slot:0, era:0, cost:{stone:6,food:4}, time:4, fee:.025, ammo:8, atk:.1 },
      vest:  { name:'革の胸当て', role:'rng', slot:1, era:0, cost:{food:12,wood:4}, time:5, fee:.03, hp:.2 },
      bow:   { name:'複合弓', role:'rng', slot:0, era:1, cost:{wood:14,copper:4}, time:7, fee:.06, atk:.2, range:25 },
      lance: { name:'騎槍', role:'cav', slot:0, era:1, cost:{wood:12,copper:6}, time:7, fee:.06, atk:.14, shock:.45 },
      frame: { name:'補強架台', role:'sie', slot:1, era:1, cost:{wood:22,copper:8}, time:9, fee:.075, hp:.22, siege:.35 },
      plate: { name:'板金鎧', role:'inf', slot:1, era:2, cost:{iron:10,gold:7}, time:9, fee:.08, hp:.45, speed:-.14 },
      bard:  { name:'馬鎧', role:'cav', slot:1, era:2, cost:{iron:8,food:12}, time:8, fee:.07, hp:.3, speed:-.08 },
      gun:   { name:'精密銃身', role:'inf', slot:0, era:3, cost:{iron:14,gold:12}, time:10, fee:.09, range:28, atk:.24 },
      shell: { name:'榴弾箱', role:'sie', slot:0, era:3, cost:{iron:15,gold:15}, time:10, fee:.11, ammo:6, atk:.28, siege:.25 },
      belt:  { name:'給弾帯', role:'rng', slot:0, era:4, cost:{iron:12,coal:6}, time:10, fee:.1, ammo:24, atk:.3 },
    },
    SUPPLY: { queue:12, maxXP:5, veteran:.035, unpaid:.3, extraCamp:.25, speedCap:2,
      wage:.115, ration:.17, march:.4, excess:.25, wageEra:.3, rationEra:.12 },
    FIELD: { max:36, duration:200, group:8, front:32, prep:160, flank:.12, rear:-.55, sideHit:1.22, rearHit:1.5,
      brace:.68, braceCav:.45, rush:1.8, high:1.17, cover:.72, chargeTime:5, chargeCD:18,
      rallyCD:36, rally:32, regroup:7, fatigue:.29, exhaustion:.32, loss:14, support:84, panic:17,
      ammo:{inf:22,rng:18,cav:16,sie:10}, breakAt:15, close:32, volley:1.28, volleyCD:14,
      recover:5, runCost:5, stride:1.15, meleeCost:2, bowCost:1, rest:1.6, moraleDmg:78,
      aiThink:1.5, drillAdvance:3, chargeSpeed:1.6, highGround:1.12, flankShock:2, rearShock:5 },

    /* 暦：始まりと終わりの年、歴史が進むほど1年が短くなる度合い */
    CAL: [-4000, 1950], CAL_K: 5.2,
    /* 地図の大きさ。regions: 地域数  nations: 国の数  w,h: 地図の幅と高さ  pace: 時間の伸び（終わりの時期・勝利の時間にかかる）
       know: 必要な知識の伸び（省略時は pace。国あたりの地域が多い地図ほど大きくする）
       hours は目安のプレイ時間 */
    SIZE: {
      s:  { name: '小', regions: 32, nations: 5, w: 1440, h: 960, pace: 1.5, hours: 3 },
      m:  { name: '中', regions: 58, nations: 8, w: 1920, h: 1280, pace: 3, hours: 6 },
      l:  { name: '大', regions: 96, nations: 10, w: 2460, h: 1640, pace: 4.5, know: 5.4, hours: 9 },
      xl: { name: '超大', regions: 150, nations: 12, w: 3080, h: 2050, pace: 6, know: 8.4, hours: 12 },
    },
    SAVE_SLOTS: 3,
    FORMATION: {
      line: { name: '横陣', width: 2.2, gap: 25, hint: '前衛の後ろに射手と攻城兵を置く' },
      spread: { name: '散開', width: 3, gap: 46, hint: '間隔を広げて砲撃の巻き添えを減らす' },
      column: { name: '縦陣', width: .6, gap: 24, hint: '狭い道を少人数ずつ進む' },
    },
    GOODS: ['gold', 'food', 'wood', 'stone', 'ale', 'copper', 'horse', 'iron', 'spice', 'coal', 'sugar', 'tea'],
    /* 娯楽品。住民が人口に応じて毎刻消費する（時代ごとの1人あたり）。足りないと不満が増え、人口が伸びない */
    LUX: ['ale', 'spice', 'sugar', 'tea'], LUX_NEED: [.003, .006, .01, .014, .018],
    GOOD: {
      gold:   { name: '金', era: 0, price: 1, color: '#ecc45c' },
      food:   { name: '食料', era: 0, price: .5, color: '#c9c25a' },
      wood:   { name: '木', era: 0, price: .6, color: '#b5793f' },
      stone:  { name: '石', era: 0, price: .7, color: '#b6b6ac' },
      copper: { name: '銅', era: 1, price: 1.3, color: '#d98650' },
      horse:  { name: '馬', era: 1, price: 1.6, color: '#a9744d' },
      iron:   { name: '鉄', era: 2, price: 1.7, color: '#8fa3b5' },
      spice:  { name: '香辛料', era: 2, price: 2.6, color: '#d1583f', lux: 1 },
      coal:   { name: '石炭', era: 3, price: 1.9, color: '#5d6470' },
      ale:    { name: '酒', era: 0, price: .9, color: '#c8873a', lux: 1 },
      sugar:  { name: '砂糖', era: 3, price: 1.8, color: '#efe6d6', lux: 1 },
      tea:    { name: '茶', era: 3, price: 2, color: '#6f9a4a', lux: 1 },
    },
    // food: 食料の採れやすさ  cap: 養える人口  def: 守りやすさ  move: 行軍の重さ  sub: 副産物
    LAND: {
      plain:    { name: '平原', food: 1.5, cap: 16, def: 1.0, move: 1.0, sub: 'wood' },
      forest:   { name: '森林', food: 1.08, cap: 12, def: 1.15, move: 1.25, sub: 'wood' },
      hill:     { name: '丘陵', food: .95, cap: 11, def: 1.2, move: 1.3, sub: 'stone' },
      mountain: { name: '山岳', food: .5, cap: 7, def: 1.4, move: 1.7, sub: 'stone' },
      desert:   { name: '砂漠', food: .55, cap: 7, def: 1.0, move: 1.2, sub: 'stone' },
      marsh:    { name: '湿地', food: 1.05, cap: 9, def: 1.1, move: 1.5, sub: 'wood' },
    },
    /* ランダム地図の特産品の割合 */
    GOOD_SHARE: { food: .14, wood: .12, stone: .1, gold: .09, copper: .11, horse: .08, iron: .12, spice: .06, coal: .09, sugar: .045, tea: .045 },
    GOOD_LAND: { food: ['plain', 'marsh'], wood: ['forest', 'marsh'], stone: ['hill', 'mountain'], gold: ['mountain', 'hill', 'desert'], copper: ['hill', 'desert', 'mountain'], horse: ['plain', 'desert'], iron: ['mountain', 'hill', 'forest'], spice: ['desert', 'marsh', 'plain'], coal: ['hill', 'forest', 'mountain'], sugar: ['marsh', 'plain', 'forest'], tea: ['hill', 'forest', 'mountain'] },

    ERA: [
      { name: '石器時代', suffix: '族', know: 0, cost: {}, pow: 1, icon: 'house' },
      { name: '古代', suffix: '都市国家', know: 1400, cost: { food: 180, wood: 160 }, pow: 1.5, icon: 'barracks', culture: 0 },
      { name: '中世', suffix: '王国', know: 22000, cost: { food: 380, stone: 260, copper: 130 }, pow: 2.2, icon: 'hq' },
      { name: '火薬時代', suffix: '帝国', know: 92000, cost: { gold: 420, iron: 260, spice: 60 }, pow: 3.2, icon: 'cannon', culture: 1 },
      { name: '産業時代', suffix: '連邦', know: 205000, cost: { gold: 800, iron: 420, coal: 260 }, pow: 4.8, icon: 'mine' },
    ],
    ERA_TIME: 40, TECH_NEED: 2,
    END: 10000,

    /* 各時代に二択が2組。片方を学ぶと、もう片方は学べなくなる。tag はCPUが好みで選ぶための目印。
       eff: [項目, 倍率]。項目の一覧は README を参照 */
    TECH: {
      fire:     { era: 0, pair: 0, tag: 'grow', name: '火の利用', know: 120, eff: [['food', 1.2]], desc: '食料 +20%' },
      hunt:     { era: 0, pair: 0, tag: 'war', name: '狩猟の技', know: 120, eff: [['inf', 1.12], ['rng', 1.12], ['recruit', .85]], desc: '歩兵と射手 +12%・徴兵費 -15%' },
      tools:    { era: 0, pair: 1, tag: 'gold', name: '磨製石器', know: 120, eff: [['wood', 1.3], ['stone', 1.3]], desc: '木と石 +30%' },
      shaman:   { era: 0, pair: 1, tag: 'know', name: '祖霊信仰', know: 120, eff: [['know', 1.22], ['calm', .9]], desc: '知識 +22%・不満 -10%' },
      irrig:    { era: 1, pair: 0, tag: 'grow', name: '灌漑', know: 1400, eff: [['food', 1.2], ['cap', 1.12]], desc: '食料 +20%・人口上限 +12%' },
      writing:  { era: 1, pair: 0, tag: 'know', name: '文字', know: 1400, eff: [['know', 1.22]], desc: '知識 +22%' },
      phalanx:  { era: 1, pair: 1, tag: 'war', name: '密集陣形', know: 1400, eff: [['inf', 1.22]], desc: '歩兵の戦力 +22%' },
      coin:     { era: 1, pair: 1, tag: 'gold', name: '貨幣', know: 1400, eff: [['gold', 1.2], ['trade', 1.15]], desc: '金 +20%・交易 +15%' },
      feudal:   { era: 2, pair: 0, tag: 'war', name: '封建制', know: 8100, eff: [['army', 1.2], ['adm', 1.15]], desc: '兵力上限 +20%・統治力 +15%' },
      guild:    { era: 2, pair: 0, tag: 'gold', name: '商人組合', know: 8100, eff: [['gold', 1.2], ['trade', 1.3]], desc: '金 +20%・交易 +30%' },
      castle:   { era: 2, pair: 1, tag: 'know', name: '石造城郭', know: 8100, eff: [['fort', 1.5], ['calm', .75]], desc: '砦の守り +50%・不満 -25%' },
      mill:     { era: 2, pair: 1, tag: 'grow', name: '水車', know: 8100, eff: [['good', 1.25]], desc: '特産品 +25%' },
      drill:    { era: 3, pair: 0, tag: 'war', name: '常備軍', know: 19000, eff: [['inf', 1.15], ['rng', 1.15], ['upkeep', .75]], desc: '歩兵と射手 +15%・維持費 -25%' },
      print:    { era: 3, pair: 0, tag: 'know', name: '活版印刷', know: 19000, eff: [['know', 1.3]], desc: '知識 +30%' },
      bank:     { era: 3, pair: 1, tag: 'gold', name: '銀行', know: 19000, eff: [['gold', 1.3]], desc: '金 +30%' },
      code:     { era: 3, pair: 1, tag: 'grow', name: '法典', know: 19000, eff: [['adm', 1.25], ['calm', .75]], desc: '統治力 +25%・不満 -25%' },
      rail:     { era: 4, pair: 0, tag: 'war', name: '鉄道', know: 36000, eff: [['move', 1.8], ['adm', 1.1]], desc: '行軍 +80%・統治力 +10%' },
      steam:    { era: 4, pair: 0, tag: 'grow', name: '蒸気機関', know: 36000, eff: [['good', 1.35]], desc: '特産品 +35%' },
      medicine: { era: 4, pair: 1, tag: 'know', name: '近代医学', know: 36000, eff: [['cap', 1.3]], desc: '人口上限 +30%' },
      press:    { era: 4, pair: 1, tag: 'gold', name: '新聞', know: 36000, eff: [['dip', 2], ['calm', .8]], desc: '各国との友好が深まる・不満 -20%' },
    },
    CULTURE: [[
      { k: 'river', name: '大河の民', eff: [['food', 1.2], ['cap', 1.15]], desc: '食料 +20%・人口上限 +15%' },
      { k: 'sea', name: '海の商人', eff: [['gold', 1.25], ['trade', 1.4], ['dip', 1.5]], desc: '金 +25%・交易 +40%・友好が深まる' },
      { k: 'steppe', name: '草原の騎手', eff: [['cav', 1.35], ['move', 1.2]], desc: '騎兵 +35%・行軍 +20%' },
      { k: 'legion', name: '城塞の軍団', eff: [['inf', 1.2], ['fort', 1.3], ['adm', 1.15]], desc: '歩兵 +20%・砦 +30%・統治力 +15%' },
    ], [
      { k: 'crown', name: '絶対王政', eff: [['army', 1.2], ['adm', 1.2]], desc: '兵力上限 +20%・統治力 +20%' },
      { k: 'parl', name: '議会政治', eff: [['know', 1.2], ['dip', 1.5]], desc: '知識 +20%・友好が深まる' },
      { k: 'craft', name: '工房国家', eff: [['good', 1.25], ['build', .8]], desc: '特産品 +25%・建設費 -20%' },
      { k: 'levee', name: '国民皆兵', eff: [['recruit', .7], ['inf', 1.15]], desc: '徴兵費 -30%・歩兵 +15%' },
    ]],

    /* 地域の中の施設。すべて2×2マス。rate は働き手1人あたりの毎刻の産出、slots は働き手の上限、use は働き手1人あたりの原料。
       aff はマスの種類ごとの向き不向き（4マスの平均。書いていないマスは0）。dep は特産品の鉱脈・農園のマス */
    FAC: {
      farm:    { icon: 'lumber', name: '畑', out: 'food', rate: .32, slots: 4, cost: { wood: 26 }, time: 18, aff: { plain: 1, mud: .85, dep: .6, hill: .5, forest: .4, sand: .3 }, desc: '食料。平地ほどよく採れる' },
      lumber:  { icon: 'lumber', name: '伐採所', out: 'wood', rate: .2, slots: 3, cost: { wood: 18, food: 12 }, time: 16, aff: { forest: 1, mud: .45, hill: .25, plain: .2, dep: .2 }, desc: '木。森の上に建てる' },
      quarry:  { icon: 'quarry', name: '採石場', out: 'stone', rate: .17, slots: 3, cost: { wood: 26 }, time: 18, aff: { hill: 1, sand: .55, dep: .5, forest: .1, plain: .1 }, desc: '石。丘の上に建てる' },
      spec:    { icon: 'mine', name: '採掘場', out: '@', rate: .15, slots: 4, cost: { wood: 36, stone: 22 }, time: 24, aff: { dep: 1 }, desc: '地域の特産品。鉱脈や農園のマス（光るマス）に建てる' },
      brewery: { icon: 'house', name: '醸造所', out: 'ale', rate: .11, use: { food: .12 }, slots: 3, cost: { wood: 30, stone: 8 }, time: 20, desc: '食料から酒（娯楽品）を作る' },
      market:  { icon: 'house', name: '市場', out: 'gold', rate: .085, slots: 3, cost: { wood: 34, stone: 18 }, time: 22, desc: '金を稼ぐ' },
      school:  { icon: 'frost', name: '学舎', out: 'know', rate: .055, slots: 3, max: 2, cost: { wood: 30, stone: 26, gold: 18 }, time: 26, desc: '知識を生む（1地域に2つまで）。通商相手が多いほど伸びる' },
      camp:    { icon: 'barracks', name: '兵営', slots: 2, max: 2, cost: { wood: 46, stone: 28, food: 28 }, time: 26, desc: '徴兵できる・兵力上限 +3。働き手がいると訓練が速い' },
      fort:    { icon: 'tower', name: '砦', slots: 0, max: 3, cost: { stone: 64, wood: 28 }, time: 34, desc: '包囲に強くなり、戦場に塔が建つ。不満 -4' },
      store:   { icon: 'wall', name: '倉庫', slots: 0, max: 3, staff: 1, cost: { wood: 36, stone: 14 }, time: 16, desc: '人口を1使う。まわりの施設が町の近くと同じ効率で働く' },
    },
    FAC_ORDER: ['farm', 'lumber', 'quarry', 'spec', 'brewery', 'market', 'school', 'camp', 'fort', 'store'],
    SPEC_NAME: { gold: '金山', copper: '銅山', iron: '鉄山', coal: '炭鉱', horse: '牧場', spice: '香料園', sugar: '砂糖農園', tea: '茶園', food: '豊かな畑', wood: '良い森', stone: '石切り場' },
    TILE: { plain: '平地', forest: '森', hill: '丘', mud: '湿地', water: '水辺', sand: '砂地', dep: '特産', town: '町' },
    /* 町か倉庫から REACH マス以内は100%。それより遠いと1マスごとに FALL ずつ下がり、最低 FLOOR。
       地域の効率は 統治 × 首都からの隔たり（1地域ごとに CAP_HOP、最低 CAP_MIN）× 代官（GOV_EFF）。合わせて最低 MIN_EFF */
    REACH: 3, FALL: .08, FLOOR: .2, MIN_EFF: .1, CAP_HOP: .045, CAP_MIN: .62, GOV_EFF: .9,
    /* 市場で学者を招いて知識を買う。1回 KNOW_LOT、値段は時代とともに上がり、買われるほど高くなる */
    /* 住民1人あたりと首都の町が生む知識（毎刻、時代で伸びる） */
    KNOW_POP: .02, KNOW_TOWN: .25,
    KNOW_LOT: 60, KNOW_PRICE: 24, KNOW_UP: 1.05,
    FAC_ERA: [.5, .75, 1.1, 1.6, 2.1], FAC_MORE: .07, FAC_UPKEEP: .012, FAC_ERA_OUT: .14,
    /* 代官の重点 */
    GOV: { bal: '均衡', food: '食料', prod: '物資', gold: '金', know: '知識' },
    ROLE: {
      inf: { name: '歩兵', beats: 'cav', names: ['戦士', '剣士', '重装歩兵', '銃兵', 'ライフル兵'], cost: [{ food: 24, stone: 6 }, { food: 28, copper: 9 }, { food: 34, iron: 10 }, { food: 40, iron: 12, gold: 16 }, { food: 46, iron: 16, coal: 8, gold: 24 }], atk: 1, hp: 1.15, desc: '騎兵に強い' },
      rng: { name: '射手', beats: 'inf', names: ['投石兵', '弓兵', '弩兵', '散兵', '機関銃兵'], cost: [{ food: 20, wood: 14 }, { food: 24, wood: 22 }, { food: 28, wood: 26, iron: 4 }, { food: 34, wood: 14, iron: 10, gold: 14 }, { food: 40, iron: 18, coal: 8, gold: 26 }], atk: 1.15, hp: .8, desc: '歩兵に強い' },
      cav: { name: '騎兵', beats: 'rng', era: 1, names: ['', '騎兵', '騎士', '竜騎兵', '戦車'], cost: [{}, { food: 36, horse: 10 }, { food: 44, horse: 12, iron: 8 }, { food: 50, horse: 14, gold: 18 }, { iron: 36, coal: 22, gold: 34 }], atk: 1.4, hp: 1.1, desc: '射手に強く、足が速い' },
      sie: { name: '攻城', beats: '', era: 1, names: ['', '破城槌', '投石機', '大砲', '野砲'], cost: [{}, { wood: 50, copper: 8 }, { wood: 60, stone: 25, iron: 6 }, { iron: 24, wood: 24, gold: 24 }, { iron: 34, coal: 16, gold: 34 }], atk: 1.2, hp: .7, desc: '砦を速く落とす' },
    },
    ROLES: ['inf', 'rng', 'cav', 'sie'], TRAIN: 9,

    /* 国の気質。war: 好戦性 gold: 商売 know: 学問 grow: 内政。cult: 好む文化 */
    TYPE: {
      settle: { name: '開拓の国', trait: '人口上限 +4%', eff: [['cap', 1.04]], war: .8, gold: 1, know: 1, grow: 1.4, cult: [['river'], ['craft', 'crown']] },
      war:    { name: '征服の国', trait: '兵の強さ +35%・維持費 -20%', eff: [['inf', 1.35], ['rng', 1.35], ['cav', 1.35], ['sie', 1.35], ['upkeep', .8]], war: 1.8, gold: 1.1, know: 1.15, grow: 1.1, cult: [['steppe', 'legion'], ['crown', 'levee']] },
      trade:  { name: '交易の国', trait: '交易 +40%・知識 +15%・統治力 +10%', eff: [['trade', 1.4], ['know', 1.15], ['adm', 1.1]], war: .7, gold: 1.5, know: 1, grow: 1, cult: [['sea'], ['parl', 'craft']] },
      sage:   { name: '学問の国', trait: '不満 -10%', eff: [['calm', .9]], war: .65, gold: 1, know: 1.4, grow: 1.05, cult: [['river', 'sea'], ['parl']] },
    },
    /* 戦争。SIEGE: 兵種ごとの包囲する力  GAR: 守備隊（基本・人口1あたり・砦1つあたり・時代ごとの伸び・首都の倍率・1刻の回復・占領地の倍率）
       DMG: 包囲の力1あたり1刻に削る守備兵  SLOW: どんな大軍でも落とすのに最低かかる刻  MIN: 守備の何倍の力がないと包囲が進まないか  FORT: 砦1つで包囲が遅くなる割合  SIE_FORT: 攻城兵器1台で速まる割合
       BITE: 守備兵1人が1刻に包囲側を倒す数  OCC_OUT: 占領地の産出のうち占領国に入る割合  OCC_UN: 占領中に1刻で増える不満
       LOOT: 占領したときの略奪の上限  REIN: 補充（何刻ごと・費用の割合）  ATTR: 敵地で1刻に兵が倒れる割合（兵数の平方根あたり） */
    WAR: { SIEGE: { inf: 1, rng: .8, cav: .7, sie: 3 }, GAR: { base: 3, pop: .35, fort: 3.5, era: .25, cap: 1.5, regen: .03, occ: .4 }, DMG: .022, SLOW: 14, MIN: .35, FORT: .4, SIE_FORT: .25, BITE: .0024, OCC_OUT: .3, OCC_UN: .04,
      LOOT: { gold: 60, food: 80 }, REIN: { every: 4, cost: .7 }, ATTR: .0013 },
    /* 統治力。地域の数がこれを超えると、全土の統治が下がり不満が増える */
    ADM: { base: 5, era: 3.2, fresh: .6, vassal: 1.2, ctl: .04, unrest: 8 },
    REBEL: { at: 40, max: 2, time: 110, rest: 500 },

    /* ランダム地図の国。地図の大きさに応じて前から使う */
    NATION: [
      { name: 'アルデン', color: '#1d8f98', type: 'settle' },
      { name: 'ヴォルガス', color: '#b8392c', type: 'war' },
      { name: 'セリーヌ', color: '#8a55a8', type: 'sage' },
      { name: 'カルナート', color: '#d88a26', type: 'trade' },
      { name: 'ノルドハイム', color: '#3f66b5', type: 'war' },
      { name: 'ミラーシュ', color: '#c9537e', type: 'trade' },
      { name: 'ザイハーン', color: '#b5a332', type: 'settle' },
      { name: 'エルムンド', color: '#5d9440', type: 'sage' },
      { name: 'オストリカ', color: '#3c8f6e', type: 'war' },
      { name: 'ヴァレリア', color: '#a3672f', type: 'trade' },
      { name: 'シンダール', color: '#6f6bbd', type: 'sage' },
      { name: 'トルメア', color: '#8f3f63', type: 'settle' },
    ],
    PLACES: 'アシュタル,ベルネ,カイロス,ダルエン,エスフェル,フィオラ,ガルディア,ハルモン,イシュカ,ヨルダス,キルシュ,ラヴェンナ,モルガ,ネフティス,オルサ,ペルガモ,クァンタ,リュゼン,サルディス,タルシス,ウルム,ヴェスパ,ウィンダム,クシナ,ユルグ,ゼノア,アンブロ,ブリガン,コルティナ,ドラーヴァ,エルベス,フォルサ,グリンデ,ヘスペリ,イルミナ,ジェルマ,カスティオ,ロドス,マルカ,ノヴァラ,オステル,パルミア,ルクソル,シラクーザ,トレヴィ,ウンブリア,ヴァレンツ,ワルダ,ヤーフェ,ザクセル,アマルナ,ボスラ,シドン,デルフィナ,エフェス,フランベル,ゴルディ,ヒッタ,イオニス,ユーディ'.split(','),

    DIFF: { easy: { name: 'やさしい', ai: .82, war: .35, calm: 2000 }, normal: { name: 'ふつう', ai: 1, war: .58, calm: 1300 }, hard: { name: 'むずかしい', ai: 1.2, war: 1, calm: 700 } },
    WIN_SHARE: .5, WIN_ERA: 3, HOLD: 300,
    PROJECT: { name: '万国博覧会', stage: 4, names: ['招致', '会場の建設', '各国の招待', '開催'], cost: { gold: 600, iron: 170, coal: 170, spice: 50, know: 16000 }, time: 220, calm: 45 },
    COUNCIL: { name: '世界会議', need: .68, time: 950, friends: 3, rel: 55 },


    EVENT: [
      { k: 'harvest', name: '記録的な豊作', text: '倉に入りきらないほどの麦が実りました。', opt: [['備蓄する', { food: 160 }, '食料 +160'], ['祭りを開く', { ctl: .12 }, '全地域の統治 +12%']] },
      { k: 'wander', name: '流浪の民', text: '故郷を失った人々が門の前に集まっています。', opt: [['受け入れる', { pop: 3, food: -60 }, '首都の人口 +3・食料 -60'], ['食料を渡して見送る', { food: -20, trust: 5 }, '食料 -20・信用 +5']] },
      { k: 'sage', name: '旅の賢者', text: '名高い学者が滞在を申し出ています。', opt: [['厚くもてなす', { gold: -60, knowPct: .12 }, '金 -60・次の時代に必要な知識の12%'], ['断る', { gold: 20 }, '金 +20']] },
      { k: 'plague', name: '疫病の兆し', text: '港の町で熱病が広がり始めました。', opt: [['町を封鎖する', { gold: -80 }, '金 -80'], ['様子を見る', { popPct: -.1 }, '全地域の人口 -10%']] },
      { k: 'vein', name: '新しい鉱脈', text: '山師が有望な岩肌を見つけました。', opt: [['掘らせる', { stone: 90, gold: 60 }, '石 +90・金 +60'], ['武具に回す', { units: 2 }, '首都に歩兵 +2']] },
      { k: 'envoy', name: '隣国の使節団', text: '各国の使節が都を訪れています。', opt: [['盛大に迎える', { gold: -70, rel: 12 }, '金 -70・全ての国との友好 +12'], ['質素に迎える', { rel: 3 }, '全ての国との友好 +3']] },
    ],
  };
  E.land = k => E.LAND[k];
})(globalThis.MS = globalThis.MS || {});
