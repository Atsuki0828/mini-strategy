/* 「国家と時代」モードの数値。バランス調整はここだけで完結する。時間の単位は 1刻（1倍速で1秒） */
(function (G) {
  const E = G.E = {
    VERSION: 2, REGIONS: 58, NATIONS: 8, MAPW: 1920, MAPH: 1280,
    FORMATION: {
      line: { name: '横陣', width: 2.2, gap: 25, hint: '前衛の後ろに射手と攻城兵を置く' },
      spread: { name: '散開', width: 3, gap: 46, hint: '間隔を広げて砲撃の巻き添えを減らす' },
      column: { name: '縦陣', width: .6, gap: 24, hint: '狭い道を少人数ずつ進む' },
    },
    GOODS: ['gold', 'food', 'wood', 'stone', 'copper', 'horse', 'iron', 'spice', 'coal'],
    GOOD: {
      gold:   { name: '金', era: 0, price: 1, color: '#ecc45c' },
      food:   { name: '食料', era: 0, price: .5, color: '#c9c25a' },
      wood:   { name: '木', era: 0, price: .6, color: '#b5793f' },
      stone:  { name: '石', era: 0, price: .7, color: '#b6b6ac' },
      copper: { name: '銅', era: 1, price: 1.3, color: '#d98650' },
      horse:  { name: '馬', era: 1, price: 1.6, color: '#a9744d' },
      iron:   { name: '鉄', era: 2, price: 1.7, color: '#8fa3b5' },
      spice:  { name: '香辛料', era: 2, price: 2.6, color: '#d1583f' },
      coal:   { name: '石炭', era: 3, price: 1.9, color: '#5d6470' },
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
    GOOD_COUNT: { food: 10, wood: 8, stone: 6, gold: 6, copper: 7, horse: 5, iron: 7, spice: 4, coal: 5 },
    GOOD_LAND: { food: ['plain', 'marsh'], wood: ['forest', 'marsh'], stone: ['hill', 'mountain'], gold: ['mountain', 'hill', 'desert'], copper: ['hill', 'desert', 'mountain'], horse: ['plain', 'desert'], iron: ['mountain', 'hill', 'forest'], spice: ['desert', 'marsh', 'plain'], coal: ['hill', 'forest', 'mountain'] },

    ERA: [
      { name: '石器時代', suffix: '族', know: 0, cost: {}, pow: 1, icon: 'house' },
      { name: '古代', suffix: '都市国家', know: 420, cost: { food: 180, wood: 160 }, pow: 1.5, icon: 'barracks', culture: 0 },
      { name: '中世', suffix: '王国', know: 7600, cost: { food: 380, stone: 260, copper: 130 }, pow: 2.2, icon: 'hq' },
      { name: '火薬時代', suffix: '帝国', know: 32000, cost: { gold: 420, iron: 260, spice: 60 }, pow: 3.2, icon: 'cannon', culture: 1 },
      { name: '産業時代', suffix: '連邦', know: 70000, cost: { gold: 800, iron: 420, coal: 260 }, pow: 4.8, icon: 'mine' },
    ],
    ERA_TIME: 40, TECH_NEED: 2,
    YEARS: [[0, -4000], [1500, -800], [3200, 500], [5200, 1400], [7400, 1780], [10000, 1950]], END: 10000,

    /* 各時代に二択が2組。片方を学ぶと、もう片方は学べなくなる。tag はCPUが好みで選ぶための目印。
       eff: [項目, 倍率]。項目の一覧は README を参照 */
    TECH: {
      fire:     { era: 0, pair: 0, tag: 'grow', name: '火の利用', know: 80, eff: [['food', 1.2]], desc: '食料 +20%' },
      hunt:     { era: 0, pair: 0, tag: 'war', name: '狩猟の技', know: 80, eff: [['inf', 1.12], ['rng', 1.12], ['recruit', .85]], desc: '歩兵と射手 +12%・徴兵費 -15%' },
      tools:    { era: 0, pair: 1, tag: 'gold', name: '磨製石器', know: 80, eff: [['wood', 1.3], ['stone', 1.3]], desc: '木と石 +30%' },
      shaman:   { era: 0, pair: 1, tag: 'know', name: '祖霊信仰', know: 80, eff: [['know', 1.22], ['calm', .9]], desc: '知識 +22%・不満 -10%' },
      irrig:    { era: 1, pair: 0, tag: 'grow', name: '灌漑', know: 950, eff: [['food', 1.2], ['cap', 1.12]], desc: '食料 +20%・人口上限 +12%' },
      writing:  { era: 1, pair: 0, tag: 'know', name: '文字', know: 950, eff: [['know', 1.22]], desc: '知識 +22%' },
      phalanx:  { era: 1, pair: 1, tag: 'war', name: '密集陣形', know: 950, eff: [['inf', 1.22]], desc: '歩兵の戦力 +22%' },
      coin:     { era: 1, pair: 1, tag: 'gold', name: '貨幣', know: 950, eff: [['gold', 1.2], ['trade', 1.15]], desc: '金 +20%・交易 +15%' },
      feudal:   { era: 2, pair: 0, tag: 'war', name: '封建制', know: 3800, eff: [['army', 1.2], ['adm', 1.15]], desc: '兵力上限 +20%・統治力 +15%' },
      guild:    { era: 2, pair: 0, tag: 'gold', name: '商人組合', know: 3800, eff: [['gold', 1.2], ['trade', 1.3]], desc: '金 +20%・交易 +30%' },
      castle:   { era: 2, pair: 1, tag: 'know', name: '石造城郭', know: 3800, eff: [['fort', 1.5], ['calm', .75]], desc: '砦の守り +50%・不満 -25%' },
      mill:     { era: 2, pair: 1, tag: 'grow', name: '水車', know: 3800, eff: [['good', 1.25]], desc: '特産品 +25%' },
      drill:    { era: 3, pair: 0, tag: 'war', name: '常備軍', know: 9000, eff: [['inf', 1.15], ['rng', 1.15], ['upkeep', .75]], desc: '歩兵と射手 +15%・維持費 -25%' },
      print:    { era: 3, pair: 0, tag: 'know', name: '活版印刷', know: 9000, eff: [['know', 1.3]], desc: '知識 +30%' },
      bank:     { era: 3, pair: 1, tag: 'gold', name: '銀行', know: 9000, eff: [['gold', 1.3]], desc: '金 +30%' },
      code:     { era: 3, pair: 1, tag: 'grow', name: '法典', know: 9000, eff: [['adm', 1.25], ['calm', .75]], desc: '統治力 +25%・不満 -25%' },
      rail:     { era: 4, pair: 0, tag: 'war', name: '鉄道', know: 17000, eff: [['move', 1.8], ['adm', 1.1]], desc: '行軍 +80%・統治力 +10%' },
      steam:    { era: 4, pair: 0, tag: 'grow', name: '蒸気機関', know: 17000, eff: [['good', 1.35]], desc: '特産品 +35%' },
      medicine: { era: 4, pair: 1, tag: 'know', name: '近代医学', know: 17000, eff: [['cap', 1.3]], desc: '人口上限 +30%' },
      press:    { era: 4, pair: 1, tag: 'gold', name: '新聞', know: 17000, eff: [['dip', 2], ['calm', .8]], desc: '各国との友好が深まる・不満 -20%' },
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

    BLD: {
      farm:   { name: '農場', cost: { wood: 45, gold: 15 }, time: 24, desc: '食料 +35%・養える人口 +15%', icon: 'lumber' },
      work:   { name: '採取場', cost: { wood: 64, stone: 38 }, time: 26, desc: '特産品 +45%', icon: 'quarry' },
      market: { name: '市場', cost: { wood: 40, stone: 20, gold: 16 }, time: 26, desc: '金 +100%', icon: 'house' },
      school: { name: '学び舎', cost: { wood: 38, stone: 32, gold: 21 }, time: 32, desc: '知識を生む', icon: 'frost' },
      camp:   { name: '兵営', cost: { wood: 60, stone: 40, food: 40 }, time: 28, desc: '徴兵できる・兵力上限 +3', icon: 'barracks' },
      fort:   { name: '砦', cost: { stone: 80, wood: 40 }, time: 36, desc: '包囲に耐え、守備側を強くする', icon: 'tower' },
    },
    BLD_MAX: [1, 2, 3, 4, 5], BLD_SCALE: 1.06, BLD_ERA: [.5, .75, 1.1, 1.6, 2.1],

    ROLE: {
      inf: { name: '歩兵', beats: 'cav', names: ['戦士', '剣士', '重装歩兵', '銃兵', 'ライフル兵'], cost: [{ food: 24, stone: 6 }, { food: 28, copper: 9 }, { food: 34, iron: 10 }, { food: 40, iron: 12, gold: 16 }, { food: 46, iron: 16, coal: 8, gold: 24 }], atk: 1, hp: 1.15, desc: '騎兵に強い' },
      rng: { name: '射手', beats: 'inf', names: ['投石兵', '弓兵', '弩兵', '散兵', '機関銃兵'], cost: [{ food: 20, wood: 14 }, { food: 24, wood: 22 }, { food: 28, wood: 26, iron: 4 }, { food: 34, wood: 14, iron: 10, gold: 14 }, { food: 40, iron: 18, coal: 8, gold: 26 }], atk: 1.15, hp: .8, desc: '歩兵に強い' },
      cav: { name: '騎兵', beats: 'rng', era: 1, names: ['', '騎兵', '騎士', '竜騎兵', '戦車'], cost: [{}, { food: 36, horse: 10 }, { food: 44, horse: 12, iron: 8 }, { food: 50, horse: 14, gold: 18 }, { iron: 36, coal: 22, gold: 34 }], atk: 1.4, hp: 1.1, desc: '射手に強く、足が速い' },
      sie: { name: '攻城', beats: '', era: 1, names: ['', '破城槌', '投石機', '大砲', '野砲'], cost: [{}, { wood: 50, copper: 8 }, { wood: 60, stone: 25, iron: 6 }, { iron: 24, wood: 24, gold: 24 }, { iron: 34, coal: 16, gold: 34 }], atk: 1.2, hp: .7, desc: '砦を速く落とす' },
    },
    ROLES: ['inf', 'rng', 'cav', 'sie'], TRAIN: 9,

    /* 国の気質。war: 好戦性 gold: 商売 know: 学問 grow: 内政。cult: 好む文化 */
    TYPE: {
      settle: { name: '開拓の国', war: .8, gold: 1, know: 1, grow: 1.4, cult: [['river'], ['craft', 'crown']] },
      war:    { name: '征服の国', war: 1.8, gold: 1.1, know: 1.15, grow: 1.1, cult: [['steppe', 'legion'], ['crown', 'levee']] },
      trade:  { name: '交易の国', war: .7, gold: 1.5, know: 1, grow: 1, cult: [['sea'], ['parl', 'craft']] },
      sage:   { name: '学問の国', war: .65, gold: 1, know: 1.4, grow: 1.05, cult: [['river', 'sea'], ['parl']] },
    },
    /* 地域の方針。得意な産出が伸び、それ以外は少し下がる */
    POLICY: {
      agri: { name: '農業', desc: '食料 +35%・人口上限 +12%', food: 1.35, icon: 'farm' },
      ind:  { name: '産業', desc: '特産品 +35%', good: 1.35, icon: 'work' },
      mil:  { name: '軍事', desc: '訓練が速い・兵力上限 +3・不満が大きく下がる', icon: 'camp' },
      edu:  { name: '学問', desc: '知識 +60%・金 +10%', know: 1.6, gold: 1.1, icon: 'school' },
    },
    POLICY_OTHER: .92, POLICY_WAIT: 120,
    /* 統治力。地域の数がこれを超えると、全土の統治が下がり不満が増える */
    ADM: { base: 5, era: 3.2, fresh: .6, vassal: 1.2, ctl: .04, unrest: 8 },
    REBEL: { at: 40, max: 2, time: 110 },

    NATION: [
      { name: 'アルデン', color: '#1d8f98', type: 'settle' },
      { name: 'ヴォルガス', color: '#b8392c', type: 'war' },
      { name: 'セリーヌ', color: '#8a55a8', type: 'sage' },
      { name: 'カルナート', color: '#d88a26', type: 'trade' },
      { name: 'ノルドハイム', color: '#3f66b5', type: 'war' },
      { name: 'ミラーシュ', color: '#c9537e', type: 'trade' },
      { name: 'ザイハーン', color: '#b5a332', type: 'settle' },
      { name: 'エルムンド', color: '#5d9440', type: 'sage' },
    ],
    PLACES: 'アシュタル,ベルネ,カイロス,ダルエン,エスフェル,フィオラ,ガルディア,ハルモン,イシュカ,ヨルダス,キルシュ,ラヴェンナ,モルガ,ネフティス,オルサ,ペルガモ,クァンタ,リュゼン,サルディス,タルシス,ウルム,ヴェスパ,ウィンダム,クシナ,ユルグ,ゼノア,アンブロ,ブリガン,コルティナ,ドラーヴァ,エルベス,フォルサ,グリンデ,ヘスペリ,イルミナ,ジェルマ,カスティオ,ロドス,マルカ,ノヴァラ,オステル,パルミア,ルクソル,シラクーザ,トレヴィ,ウンブリア,ヴァレンツ,ワルダ,ヤーフェ,ザクセル,アマルナ,ボスラ,シドン,デルフィナ,エフェス,フランベル,ゴルディ,ヒッタ,イオニス,ユーディ'.split(','),

    DIFF: { easy: { name: 'やさしい', ai: .82, war: .35, calm: 2000 }, normal: { name: 'ふつう', ai: 1, war: .58, calm: 1300 }, hard: { name: 'むずかしい', ai: 1.2, war: 1, calm: 700 } },
    WIN_SHARE: .5, WIN_ERA: 3, HOLD: 300,
    PROJECT: { name: '万国博覧会', stage: 4, names: ['招致', '会場の建設', '各国の招待', '開催'], cost: { gold: 600, iron: 170, coal: 170, spice: 50, know: 11000 }, time: 90, calm: 45 },
    COUNCIL: { name: '世界会議', need: .68, time: 900, friends: 3, rel: 55 },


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
