/* 「国家と時代」モードの数値。バランス調整はここだけで完結する。時間の単位は 1刻（1倍速で1秒） */
(function (G) {
  const E = G.E = {
    VERSION: 16, OLDEST: 11, // OLDEST 以降のセーブは、足りない項目を補って読み込む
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
    SUPPLY: { queue:12, maxXP:6, veteran:.083, unpaid:.3, extraCamp:.25, speedCap:2,
      wage:.135, ration:.17, march:.4, excess:.25, wageEra:.3, rationEra:.12 },
    /* 戦略の兵1は兵士10名。経済の数値は兵1単位のまま、画面と戦場は名数で扱う */
    MEN: 10, SCALE: 10, // 兵1単位は戦場で10人。戦場の1人は、実際の10人を表す
    /* 兵器1つを動かす人数（3Dの戦場で兵1体が表す人数） */
    CREW: { gun: 4, tank: 6, cannon: 4 },
    /* 指揮する戦闘で同時に動かす兵の上限（片側）。超える分は兵1体が数名分になる */
    FIELD_CAP: { auto: 200, small: 100, large: 300 },
    /* 暦：始まりと終わりの年、歴史が進むほど1年が短くなる度合い */
    CAL: [-4000, 1950], CAL_K: 5.2,
    /* 地図の大きさ。regions: 地域数  nations: 国の数  w,h: 地図の幅と高さ  pace: 時間の伸び（終わりの時期・勝利の時間にかかる）
       know: 必要な知識の伸び（省略時は pace。国あたりの地域が多い地図ほど大きくする）
       hours は目安のプレイ時間 */
    SIZE: {
      s:  { name: '小', regions: 32, nations: 5, w: 1440, h: 960, pace: 1.5, know: 1.2, hours: 3 },
      m:  { name: '中', regions: 58, nations: 8, w: 1920, h: 1280, pace: 3, hours: 6 },
      l:  { name: '大', regions: 96, nations: 10, w: 2460, h: 1640, pace: 4.5, know: 5.4, hours: 9 },
      xl: { name: '超大', regions: 150, nations: 12, w: 3080, h: 2050, pace: 6, know: 8.4, hours: 12 },
    },
    SAVE_SLOTS: 3,
    GOODS: ['gold', 'food', 'wood', 'stone', 'copper', 'horse', 'iron', 'coal', 'oil', 'rubber', 'cloth', 'powder', 'machine', 'steel', 'fert', 'ale', 'spice', 'sugar', 'tea'],
    /* 画面でまとめる区分。関税もこの区分ごとに決める */
    GROUP: { food: '食品', mat: '素材', ind: '産業品', lux: '娯楽品' },
    /* 市場。LOW/HIGH: 国内の物価の幅（基準の何倍）  CARGO: 商人が1回に運ぶ量の基本  FLOOR: 商人が手をつけない国庫の金
       USE: 毎刻の消費（住民・働き手・兵1あたり、war は戦時の倍率）  MACHINE/FERT: 機械と肥料が行き渡ったときの産出の伸び
       STOCK: 手元に置いておく量  BASKET: 暮らしの物価の重み  OLD: 新大陸の国が接触まで輸入できない品  TARIFF: 国の型ごとの初めの関税 */
    MARKET: { LOW: .4, HIGH: 4, CARGO: 6, FLOOR: 40, IMPACT: .029, MACHINE: .2, FERT: .2,
      USE: { cloth: .0035, machine: .0011, fert: .003, powder: .004, tank: .02, oil: .0006, rubber: .0004, war: 3, wood: .012, stone: .007 }, ROT: .012, DRIFT: .012, DUMP: .55,
      STOCK: { food: 70, wood: 60, stone: 50, ale: 12, copper: 25, horse: 20, iron: 40, coal: 25, oil: 15, rubber: 8, cloth: 12, powder: 25, machine: 14, steel: 40, fert: 5 },
      BASKET: { food: .5, wood: .1, cloth: .15, coal: .05, ale: .1, spice: .03, sugar: .04, tea: .03 }, OLD: ['horse', 'iron', 'steel', 'powder', 'machine'],
      TARIFF: { settle: .1, war: .1, trade: .05, sage: .1 }, RATES: [0, .05, .1, .2, .3, .4],
      POLICY: { auto: 'おまかせ', noex: '輸出しない', noim: '輸入しない', off: '取引しない' } },
    /* 貿易の道と相手（trade.js）。COAST: 沿岸の海の広さ（地域の幅の何倍）  OCEAN: 外洋で結ぶ対岸の数  SEA: 海路の運賃（陸を1として）  WILD: 無主の土地の通りにくさ  DETOUR: 他国を通るときの割増
       SPEED: 時代ごとに運賃が下がる割合  Q: 道の良さ（基本・距離で下がる分・最低・最高）  TOLL: 通る国ごとの通行料  EXPORT: 輸出国とみなす毎刻の余り
       TIGHT: 売り手が全員売らないときの値上がり  EMB_REL: 禁輸で下がる友好度
       CON: 契約（Q: 1回の量 小・中・大  RATE: 相場に対する値段  TIME: 続く刻  MISS: 違約になる回数）  POST: 商館（COST: 時代1つぶんの費用  BASE/POP: 利益の基本と人口ぶん  HOST: 町のある国の取り分） */
    TRADE: { COAST: .3, OCEAN: 4, SEA: .45, WILD: 1.5, DETOUR: 1.25, SPEED: .1, Q: [1.5, .13, .4, 1.35], TOLL: .08, TOLL_MAX: 3, EXPORT: .12, TIGHT: 1.5, EMB_REL: 6,
      CON: { Q: [4, 12, 25], RATE: [.8, .9, 1, 1.1, 1.25], TIME: 900, MAX: 3, MISS: 12, TRUST: 12, REL: 15 },
      POST: { COST: 160, BASE: .12, POP: .012, HOST: .3 } },
    /* 戦争の目的。IN: 目的に合う要求の重さ  OUT: 目的を超える要求の重さ  DONE: 目的だけを求めたときの受け入れやすさ  THREAT/REL: 目的を超えた要求1つごとの警戒と友好の低下 */
    GOAL: { IN: .75, OUT: 1.1, DONE: 8, THREAT: 6, REL: 4, OPEN: 1200,
      K: { land: { name: '領土', desc: '占領した土地の割譲が通りやすくなります。' }, gold: { name: '賠償金', desc: '賠償金の要求が通りやすくなります。' }, open: { name: '通商の強制', desc: '相手に通商条約を結ばせます。自国の利益は1.5倍、相手は3割減り、しばらく破棄できません。' }, vassal: { name: '属国化', desc: '属国にする要求が通りやすくなります。' } } },
    /* 財政。LIMIT: 借りられる額（毎刻の収入の何倍か。0は借りられない時代）  RATE: 毎刻の利率  PRINT: 通貨を増やしたときの値下がり  CALM: 物価が落ち着く速さ
       ADMIN: 人口1あたりの行政費（基本・時代ごとの伸び）  HOARD: 金庫がこれ（×時代）を超えると、超えた分のうち毎刻この割合が汚職で漏れる
       MAX: 通貨の値下がりの限度  ARREARS: 未払いがこれだけ積もると破産  TIME: 破産の影響が続く刻 */
    FINANCE: { LIMIT: [0, 0, 50, 130, 220], RATE: [0, 0, .0042, .002, .0011], PRINT: .3, CALM: .003, MAX: 4, ADMIN: [.012, .022], HOARD: [350, .014], ARREARS: 18, TIME: 260 },
    /* 人口とGDP。数字は史実の推計に寄せた目安。
       PER: 働き手1単位が表す人（万人・時代ごと）  WORK: 働く世代の標準の割合  GROW: 土地が空いているときの自然増（1年）  STEP: 技術の進歩で増える人口の上限（1年）
       DEATH: 死亡率（千人あたり。衛生のない時代と、近代医学の時代）  HEAL: 衛生に効く研究と技術  MOVE: 国内で移り住む割合（1年）
       RICH: 1人あたりGDP（1990年国際ドル）  PACE: 豊かさが動く速さ（1年）  UNIT: 働き手1単位の付加価値の標準（金・毎刻）  VALUE: 産出から付加価値への換算  URBAN / READ: 都市化と識字の係数 */
    PEOPLE: { PER: [.15, 1, 2, 4, 7], WORK: .585, GROW: .02, STEP: .009, DEATH: [38, 12], HEAL: { soc31: .2, soc40: .3, medicine: .3, prod13: .06 }, MOVE: .008,
      RICH: [400, 560, 720, 1150, 3000], PACE: .02, UNIT: [.7, 1.1, 1.4, 1.75, 2.1], VALUE: { make: 3, com: 10, home: .3 }, URBAN: [.1, .35, .35, .5, .95], READ: [.005, .06, .1, .35, .92] },
    /* 税と予算。どれも倍率1が、その時代の史実の目安（GDP比で税はおよそ4〜13%）。
       rate: 標準の税率（0はその時代にない）  hurt: 不満への響き方（貧しい人に重い税ほど大きい）  chill: 税が重いと産業が縮む割合
       share: 民政費のうちの割合  gain: 積み重ねの効果  calm: 不満への効果（倍率+1あたり）
       LOAD: 税収に占めるおよその重み  COLLECT: 国庫まで届く割合  OFFICE: 人口1万人あたりの役人  SLOW: 効果が動く速さ（毎刻の下限・1年あたり） */
    FISCAL: {
      STEP: [0, .5, 1, 1.5, 2, 2.5], LEVEL: [0, .5, 1, 1.5, 2], DODGE: .16, STOCK: ['edu', 'works', 'health'], SLOW: [.0005, .04], COLLECT: [.5, .5, .5, .62, .82], OFFICE: [1, 22, 18, 35, 130],
      TAX: {
        land:   { name: '地税', old: '貢ぎ物', rate: [.14, .1, .09, .07, .025], hurt: 1, chill: .06, on: '畑・森・鉱山の実り', desc: '収穫の約1割をとる税。どの文明でも国庫の柱でした' },
        head:   { name: '人頭税', rate: [0, .012, .01, .006, 0], hurt: 1.7, chill: 0, on: 'すべての人の稼ぎ', desc: '1人いくらでとる税。貧しい人ほど重く、反乱のもとになりました' },
        trade:  { name: '商税', rate: [.1, .1, .09, .075, .06], hurt: .5, chill: .1, on: '市場の商い', desc: '市場や道でとる税。重いと商いが細ります' },
        excise: { name: '物品税・専売', rate: [0, .025, .05, .07, .035], hurt: 1.3, chill: 0, on: '塩・酒・布などの買い物', desc: '塩や鉄の専売、酒やたばこの税。火薬時代には税収の中心になりました' },
        income: { name: '所得税', rate: [0, 0, 0, 0, .035], hurt: .4, chill: .06, on: '豊かな人と会社の稼ぎ', desc: '産業時代に戦費のため始まり、やがて主な税になりました' },
      },
      LOAD: { land: [.85, .33, .24, .2, .12], head: [0, .09, .05, .04, 0], trade: [.15, .5, .6, .57, .6], excise: [0, .08, .11, .19, .18], income: [0, 0, 0, 0, .1] },
      BUDGET: {
        army:    { name: '軍の俸給', share: [0, 0, 0, 0, 0], desc: '兵の給料と待遇。士気の戻りと戦う力、訓練の速さに効きます' },
        admin:   { name: '行政と裁判', share: [0, .45, .45, .45, .36], gain: [0, .35, .35, .35, .35], calm: 0, desc: '役人・裁判・警備。行政力と、税が国庫に届く割合に効きます' },
        court:   { name: '宮廷と祭り', share: [0, .25, .25, .13, 0], gain: [0, 0, 0, 0, 0], calm: -7, desc: '儀式や祭り、神殿と宮殿。人々の不満を和らげます' },
        works:   { name: '公共事業', share: [0, .2, .15, .22, .32], gain: [0, .05, .05, .06, .07], calm: 0, desc: '道・水路・港・鉄道。すべての産出と、養える人口が増えます' },
        edu:     { name: '教育と学問', share: [0, .02, .08, .08, .33], gain: [0, .03, .09, .1, .22], calm: 0, desc: '神殿の学校から義務教育まで。知識・識字率・税の集まりに効きます' },
        health:  { name: '医療と衛生', share: [0, 0, 0, .05, .13], gain: [0, 0, 0, .05, .1], calm: 0, desc: '病院・下水・種痘。死亡率が下がり、養える人口が増えます' },
        welfare: { name: '救貧と福祉', share: [0, .08, .07, .15, .22], gain: [0, 0, 0, 0, 0], calm: -8, desc: '穀物の配給から救貧法、社会保険まで。不満を抑えます' },
      },
      AUTO: { TAX: .5, OUT: .85, LOAD: .45, CALM: 14, BACK: 12, WAIT: 150 },
    },
    /* 娯楽品。住民が人口に応じて毎刻消費する（時代ごとの1人あたり）。足りないと不満が増え、人口が伸びない */
    LUX: ['ale', 'spice', 'sugar', 'tea'], LUX_NEED: [.003, .006, .01, .014, .018],
    GOOD: {
      gold:   { name: '金', era: 0, price: 1, color: '#ecc45c', group: 'mat' },
      food:   { name: '食料', era: 0, price: .5, color: '#c9c25a', group: 'food' },
      wood:   { name: '木', era: 0, price: .6, color: '#b5793f', group: 'mat' },
      stone:  { name: '石', era: 0, price: .7, color: '#b6b6ac', group: 'mat' },
      copper: { name: '銅', era: 1, price: 1.3, color: '#d98650', group: 'mat' },
      horse:  { name: '馬', era: 1, price: 1.6, color: '#a9744d', group: 'mat' },
      iron:   { name: '鉄', era: 2, price: 1.7, color: '#8fa3b5', group: 'mat' },
      spice:  { name: '香辛料', era: 2, price: 2.6, color: '#d1583f', group: 'lux', lux: 1 },
      coal:   { name: '石炭', era: 3, price: 1.9, color: '#5d6470', group: 'mat' },
      ale:    { name: '酒', era: 0, price: .9, color: '#c8873a', group: 'lux', lux: 1 },
      sugar:  { name: '砂糖', era: 3, price: 1.8, color: '#efe6d6', group: 'lux', lux: 1 },
      tea:    { name: '茶', era: 3, price: 2, color: '#6f9a4a', group: 'lux', lux: 1 },
      cloth: { name: '布', era: 2, price: 1.6, color: '#b9a7d6', group: 'ind', node: ['prod22'], sub: { food: 1.2 } },
      powder: { name: '火薬', era: 3, price: 2, color: '#8d8577', group: 'ind', node: ['inf30', 'sie30'], sub: { wood: .8, stone: .8 } },
      machine: { name: '機械', era: 3, price: 4.5, color: '#c0a878', group: 'ind', node: ['prod33'], sub: { iron: 1.5, wood: 1 } },
      steel: { name: '鋼', era: 4, price: 3, color: '#b8c8d8', group: 'ind', node: ['prod40'], sub: { iron: 1.4 } },
      fert: { name: '肥料', era: 4, price: 1.8, color: '#cfd8a8', group: 'ind', node: ['prod41'], sub: { food: 1 } },
      oil: { name: '石油', era: 4, price: 2.4, color: '#4a5560', group: 'mat', node: ['cav41', 'prod42'], sub: { coal: 1.2 } },
      rubber: { name: 'ゴム', era: 4, price: 2.6, color: '#6d5f55', group: 'mat', node: ['cav41', 'prod43'], sub: { wood: 1.5 } },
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

    /* pow は攻城と守備隊の世代差。野戦の世代差は study.js の E.FIELD */
    ERA: [
      { name: '石器時代', suffix: '族', pow: 1, icon: 'house' },
      { name: '古代', suffix: '都市国家', pow: 1.5, icon: 'barracks', culture: 0 },
      { name: '中世', suffix: '王国', pow: 2.2, icon: 'hq' },
      { name: '火薬時代', suffix: '帝国', pow: 3.2, icon: 'cannon', culture: 1 },
      { name: '産業時代', suffix: '連邦', pow: 4.8, icon: 'mine' },
    ],
    END: 10000,

    /* 各時代に二択が2組。片方を学ぶと、もう片方は学べなくなる。tag はCPUが好みで選ぶための目印。
       eff: [項目, 倍率]。項目の一覧は README を参照 */
    TECH: {
      fire:     { era: 0, pair: 0, tag: 'grow', name: '火の利用', eff: [['food', 1.2]], desc: '食料 +20%' },
      hunt:     { era: 0, pair: 0, tag: 'war', name: '狩猟の技', eff: [['inf', 1.12], ['rng', 1.12], ['recruit', .85]], desc: '歩兵と射手 +12%・徴兵費 -15%' },
      tools:    { era: 0, pair: 1, tag: 'gold', name: '磨製石器', eff: [['wood', 1.3], ['stone', 1.3]], desc: '木と石 +30%' },
      shaman:   { era: 0, pair: 1, tag: 'know', name: '祖霊信仰', eff: [['know', 1.22], ['calm', .9]], desc: '知識 +22%・不満 -10%' },
      irrig:    { era: 1, pair: 0, tag: 'grow', name: '灌漑', eff: [['food', 1.2], ['cap', 1.12]], desc: '食料 +20%・人口上限 +12%' },
      writing:  { era: 1, pair: 0, tag: 'know', name: '文字', eff: [['know', 1.22]], desc: '知識 +22%' },
      phalanx:  { era: 1, pair: 1, tag: 'war', name: '密集陣形', eff: [['inf', 1.22]], desc: '歩兵の戦力 +22%' },
      coin:     { era: 1, pair: 1, tag: 'gold', name: '貨幣', eff: [['gold', 1.2], ['trade', 1.15]], desc: '金 +20%・交易 +15%' },
      feudal:   { era: 2, pair: 0, tag: 'war', name: '封建制', eff: [['army', 1.2], ['adm', 1.15]], desc: '兵力上限 +20%・行政力 +15%' },
      guild:    { era: 2, pair: 0, tag: 'gold', name: '商人組合', eff: [['gold', 1.2], ['trade', 1.3]], desc: '金 +20%・交易 +30%' },
      castle:   { era: 2, pair: 1, tag: 'know', name: '石造城郭', eff: [['fort', 1.5], ['calm', .75]], desc: '砦の守り +50%・不満 -25%' },
      mill:     { era: 2, pair: 1, tag: 'grow', name: '水車', eff: [['good', 1.25]], desc: '特産品 +25%' },
      drill:    { era: 3, pair: 0, tag: 'war', name: '常備軍', eff: [['inf', 1.15], ['rng', 1.15], ['upkeep', .75]], desc: '歩兵と射手 +15%・維持費 -25%' },
      print:    { era: 3, pair: 0, tag: 'know', name: '活版印刷', eff: [['know', 1.3]], desc: '知識 +30%' },
      bank:     { era: 3, pair: 1, tag: 'gold', name: '銀行', eff: [['gold', 1.3]], desc: '金 +30%' },
      code:     { era: 3, pair: 1, tag: 'grow', name: '法典', eff: [['adm', 1.25], ['calm', .75]], desc: '行政力 +25%・不満 -25%' },
      rail:     { era: 4, pair: 0, tag: 'war', name: '鉄道', eff: [['move', 1.8], ['adm', 1.1]], desc: '行軍 +80%・行政力 +10%' },
      steam:    { era: 4, pair: 0, tag: 'grow', name: '蒸気機関', eff: [['good', 1.35]], desc: '特産品 +35%' },
      medicine: { era: 4, pair: 1, tag: 'know', name: '近代医学', eff: [['cap', 1.3]], desc: '人口上限 +30%' },
      press:    { era: 4, pair: 1, tag: 'gold', name: '新聞', eff: [['dip', 2], ['calm', .8]], desc: '各国との友好が深まる・不満 -20%' },
    },
    CULTURE: [[
      { k: 'river', name: '大河の民', eff: [['food', 1.2], ['cap', 1.15]], desc: '食料 +20%・人口上限 +15%' },
      { k: 'sea', name: '海の商人', eff: [['gold', 1.25], ['trade', 1.4], ['dip', 1.5]], desc: '金 +25%・交易 +40%・友好が深まる' },
      { k: 'steppe', name: '草原の騎手', eff: [['cav', 1.35], ['move', 1.2]], desc: '騎兵 +35%・行軍 +20%' },
      { k: 'legion', name: '城塞の軍団', eff: [['inf', 1.2], ['fort', 1.3], ['adm', 1.15]], desc: '歩兵 +20%・砦 +30%・行政力 +15%' },
    ], [
      { k: 'crown', name: '絶対王政', eff: [['army', 1.2], ['adm', 1.2], ['tax', 1.06]], desc: '兵力上限 +20%・行政力 +20%・税の取りこぼしが減る' },
      { k: 'parl', name: '議会政治', eff: [['know', 1.2], ['dip', 1.5], ['taxcalm', .6]], desc: '知識 +20%・友好が深まる・重い税への不満 -40%' },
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
      well:    { icon: 'mine', name: '油井・ゴム農園', out: '#', rate: .15, slots: 4, max: 2, cost: { wood: 30, iron: 14 }, time: 26, desc: '石油やゴムの採れる地域に建てる' },
      mcloth:  { icon: 'house', name: '織物工場', out: 'cloth', rate: .13, use: { food: .1 }, slots: 3, max: 2, mill: 1, cost: { wood: 34, stone: 12 }, time: 22, desc: '畑の亜麻や羊毛（食料）から布を作る。布が足りないと不満が増える' },
      mpowder: { icon: 'house', name: '火薬工場', out: 'powder', rate: .12, use: { wood: .05, stone: .05 }, slots: 3, max: 2, mill: 1, cost: { wood: 30, stone: 30 }, time: 24, desc: '木炭と鉱石から火薬を作る。銃と大砲が使う' },
      mmachine:{ icon: 'mine', name: '機械工場', out: 'machine', rate: .11, use: { iron: .1, coal: .06 }, slots: 3, max: 2, mill: 1, cost: { wood: 40, stone: 24, iron: 24 }, time: 28, desc: '鉄と石炭から機械を作る。行き渡ると国全体の産出が最大20%増える' },
      msteel:  { icon: 'mine', name: '製鉄所', out: 'steel', rate: .16, use: { iron: .11, coal: .06 }, slots: 3, max: 2, mill: 1, cost: { wood: 36, stone: 36, iron: 20 }, time: 28, desc: '鉄と石炭から鋼を作る。産業時代の兵と装備が使う' },
      mfert:   { icon: 'mine', name: '肥料工場', out: 'fert', rate: .15, use: { coal: .07 }, slots: 3, max: 2, mill: 1, cost: { wood: 34, stone: 26, iron: 14 }, time: 24, desc: '石炭から肥料を作る。行き渡ると畑の産出が最大20%増える' },
      market:  { icon: 'house', name: '市場', out: 'gold', rate: .085, slots: 3, cost: { wood: 34, stone: 18 }, time: 22, desc: '金を稼ぐ。商人が運べる量も増える' },
      school:  { icon: 'frost', name: '学舎', out: 'know', rate: .055, slots: 3, max: 2, cost: { wood: 30, stone: 26, gold: 18 }, time: 26, desc: '知識を生む（1地域に2つまで）。通商相手が多いほど伸びる' },
      camp:    { icon: 'barracks', name: '兵営', slots: 2, max: 2, cost: { wood: 46, stone: 28, food: 28 }, time: 26, desc: '徴兵できる・兵力上限 +3。働き手がいると訓練が速い' },
      fort:    { icon: 'tower', name: '砦', slots: 0, max: 3, cost: { stone: 64, wood: 28 }, time: 34, desc: '包囲に強くなり、戦場に塔が建つ。不満 -4' },
      store:   { icon: 'wall', name: '倉庫', slots: 0, max: 3, staff: 1, cost: { wood: 36, stone: 14 }, time: 16, desc: '人口を1使う。まわりの施設が町の近くと同じ効率で働く' },
    },
    FAC_ORDER: ['farm', 'lumber', 'quarry', 'spec', 'well', 'brewery', 'mcloth', 'mpowder', 'mmachine', 'msteel', 'mfert', 'market', 'school', 'camp', 'fort', 'store'],
    SPEC_NAME: { oil: '油井', rubber: 'ゴム農園', gold: '金山', copper: '銅山', iron: '鉄山', coal: '炭鉱', horse: '牧場', spice: '香料園', sugar: '砂糖農園', tea: '茶園', food: '豊かな畑', wood: '良い森', stone: '石切り場' },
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
      inf: { name: '歩兵', beats: 'cav', names: ['戦士', '剣士', '重装歩兵', '銃兵', 'ライフル兵'], cost: [{ food: 24, stone: 6 }, { food: 28, copper: 9 }, { food: 34, iron: 10 }, { food: 40, iron: 10, powder: 3, gold: 16 }, { food: 46, steel: 10, powder: 5, gold: 24 }], atk: 1, hp: 1.15, desc: '騎兵に強い' },
      rng: { name: '射手', beats: 'inf', names: ['投石兵', '弓兵', '弩兵', '散兵', '機関銃兵'], cost: [{ food: 20, wood: 14 }, { food: 24, wood: 22 }, { food: 28, wood: 26, iron: 4 }, { food: 34, wood: 14, iron: 8, powder: 3, gold: 14 }, { food: 40, steel: 12, powder: 7, gold: 26 }], atk: 1.15, hp: .8, desc: '歩兵に強い' },
      cav: { name: '騎兵', beats: 'rng', era: 1, names: ['', '騎兵', '騎士', '竜騎兵', '戦車'], cost: [{}, { food: 36, horse: 10 }, { food: 44, horse: 12, iron: 8 }, { food: 50, horse: 14, gold: 18 }, { steel: 24, machine: 5, oil: 6, rubber: 2, gold: 34 }], atk: 1.4, hp: 1.1, desc: '射手に強く、足が速い' },
      sie: { name: '攻城', beats: '', era: 1, names: ['', '破城槌', '投石機', '大砲', '野砲'], cost: [{}, { wood: 50, copper: 8 }, { wood: 60, stone: 25, iron: 6 }, { iron: 22, wood: 20, powder: 5, gold: 24 }, { steel: 22, machine: 2, powder: 8, gold: 34 }], atk: 1.2, hp: .7, desc: '砦を速く落とす' },
    },
    ROLES: ['inf', 'rng', 'cav', 'sie'], TRAIN: 9,
    /* 編制（muster.js）。TRAIN: 民兵・正規兵・精鋭（費用・時間・強さ・足・維持費の倍率、xp: 始まりの熟練度−1）  ELITE: 精鋭を解禁する研究  MAX: 保存できる数
       REFIT: 編制を変える費用（最低の割合・元の兵の値打ち）と時間（別の兵へ・同じ系統へ） */
    MUSTER: { MAX: 24, ELITE: 'inf01', REFIT: [.12, .85, .8, .4],
      TRAIN: [{ name: '民兵', tag: '民兵の', desc: '安くて早いが弱い', cost: .6, time: .5, grade: .85, speed: 1, fee: .75, xp: 0 }, { name: '正規兵', tag: '', desc: 'ふつうの訓練', cost: 1, time: 1, grade: 1, speed: 1, fee: 1, xp: 1 }, { name: '精鋭', tag: '精鋭', desc: '高くて遅いが、初めから腕が立つ', cost: 1.65, time: 2.2, grade: 1.12, speed: 1.03, fee: 1.4, xp: 2 }],
      KIND: { foot: { name: '徒歩' }, horse: { name: '騎乗', body: '乗り物' }, car: { name: '車両', body: '車体' }, gun: { name: '砲', body: '砲' }, aid: { name: '支援', body: '役目' } } },
    /* 技術の要る飛び道具。train: 訓練時間の倍率  acc: 3D戦闘の命中（熟練度1と7。間は直線）  auto: 自動計算の強さ（同じ）。弩と銃は扱いが易しく、弩だけ差を小さく持つ */
    SKILL: { sling: { train: 1.8, acc: [.4, 1.5], auto: [.8, 1.25] }, longbow: { train: 2, acc: [.45, 1.6], auto: [.8, 1.3] }, bow: { train: 1.6, acc: [.5, 1.5], auto: [.83, 1.25] }, axe: { train: 1.3, acc: [.6, 1.4], auto: [.9, 1.15] }, javelin: { train: 1.25, acc: [.65, 1.35], auto: [.92, 1.12] }, crossbow: { train: 1, acc: [.85, 1.25], auto: [1, 1] } },

    /* 国の気質。war: 好戦性 gold: 商売 know: 学問 grow: 内政。cult: 好む文化 */
    TYPE: {
      settle: { name: '開拓の国', trait: '人口上限 +3%', eff: [['cap', 1.03]], war: .8, gold: 1, know: 1, grow: 1.4, cult: [['river'], ['craft', 'crown']] },
      war:    { name: '征服の国', trait: '兵の強さ +50%・維持費 -45%・軍事研究が3割安い・知識 +20%・金 +25%・行政力 +10%', eff: [['mil', .7], ['know', 1.2], ['gold', 1.25], ['adm', 1.1], ['inf', 1.5], ['rng', 1.5], ['cav', 1.5], ['sie', 1.5], ['upkeep', .55]], war: 1.8, gold: 1.1, know: 1.15, grow: 1.1, cult: [['steppe', 'legion'], ['crown', 'levee']] },
      trade:  { name: '交易の国', trait: '交易 +35%・知識 +15%・行政力 +10%', eff: [['trade', 1.35], ['know', 1.15], ['adm', 1.1]], war: .7, gold: 1.5, know: 1, grow: 1, cult: [['sea'], ['parl', 'craft']] },
      sage:   { name: '学問の国', trait: '知識 +4%・不満 -10%', eff: [['know', 1.04], ['calm', .9]], war: .65, gold: 1, know: 1.4, grow: 1.05, cult: [['river', 'sea'], ['parl']] },
    },
    /* 地形と兵種。森や沼では馬と車両が、山では大砲が動けない。[馬, 戦車, 射手, 攻城, 歩兵] */
    FOOTING: { plain: [1.1, 1.15, 1, 1.05, 1], desert: [1.05, 1.05, 1.05, 1, 1], hill: [.88, .8, 1.1, 1, 1.03], forest: [.7, .55, .9, .75, 1.08], mountain: [.6, .4, 1.1, .65, 1.08], marsh: [.62, .4, .95, .6, 1] },
    /* 塹壕。TIME: 同じ場所に留まって掘り終わるまでの刻  LV: 段階ごとの、徒歩の守り手の打たれ強さ（1: 塹壕 2: 鉄条網つき 3: 対戦車壕つき）
       TANK: 敵の戦車の割合ぶんだけ効き目が失われる度合い（段階ごと） */
    DIG: { TIME: 24, LV: [1, 1.5, 2.6, 3], TANK: [0, .9, .75, .35], NODE: ['log31', 'inf41', 'inf43'] },
    /* 戦争。SIEGE: 兵種ごとの包囲する力  GAR: 守備隊（基本・人口1あたり・砦1つあたり・時代ごとの伸び・首都の倍率・1刻の回復・占領地の倍率）
       DMG: 包囲の力1あたり1刻に削る守備兵  SLOW: どんな大軍でも落とすのに最低かかる刻  MIN: 守備の何倍の力がないと包囲が進まないか  FORT: 砦1つで包囲が遅くなる割合  SIE_FORT: 攻城兵器1台で速まる割合
       BITE: 守備兵1人が1刻に包囲側を倒す数  OCC_OUT: 占領地の産出のうち占領国に入る割合  OCC_UN: 占領中に1刻で増える不満
       LOOT: 占領したときの略奪の上限（know は進んだ敵から学ぶ研究1項目ぶんの割合）  REIN: 補充（何刻ごと・費用の割合）  ATTR: 敵地で1刻に兵が倒れる割合（兵数の平方根あたり） */
    WAR: { SIEGE: { inf: 1, rng: .8, cav: .7, sie: 3 }, GAR: { base: 3, pop: .35, fort: 3.5, era: .25, cap: 1.5, regen: .03, occ: .4 }, DMG: .022, SLOW: 14, MIN: .35, FORT: .4, SIE_FORT: .25, BITE: .0024, OCC_OUT: .3, OCC_UN: .04,
      LOOT: { gold: 110, food: 120, know: .05 }, REIN: { every: 4, cost: .7 }, ATTR: .0013 },
    /* 行政力。地域を治める手間の合計がこれを超えると、全土の統治が下がり不満が増える。
       手間は 1地域につき fix＋人口（avg がその時代の平均）＋首都からの隔たり。平均的な地域でおよそ1 */
    ADM: { fix: .45, pop: .37, hop: .075, avg: [9, 17, 22, 29, 34], base: 5, era: 3.2, fresh: .6, vassal: 1.2, ctl: .04, unrest: 8 },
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
    WIN_SHARE: .5, WIN_ERA: 4, HOLD: 300,
    PROJECT: { name: '万国博覧会', stage: 4, names: ['招致', '会場の建設', '各国の招待', '開催'], cost: { gold: 600, iron: 120, coal: 170, spice: 50, machine: 30 }, time: 220, calm: 45 },
    COUNCIL: { name: '世界会議', need: .68, time: 950, friends: 3, rel: 55 },


  };
  E.land = k => E.LAND[k];
})(globalThis.MS = globalThis.MS || {});

/* 兵科の原型。兵種、得意な相手、攻撃・耐久・移動の倍率、基礎射程、特性。 */
(function (E) {
  const patterns = E.PATTERN = {
    spear:['inf','cav',.98,1.08,.93,40,'槍衾'],
    line:['inf','cav',1,1.08,.96,27,'戦列'],
    shock:['inf','inf',1.26,.89,1.08,28,'突破'],
    shield:['inf','rng',.84,1.4,.8,25,'盾壁'],
    recruit:['inf','rng',.79,.82,1,25,'速成'],
    elite:['inf','inf',1.18,1.26,.92,30,'精鋭'],
    forest:['inf','rng',1.04,.97,1.2,30,'森林戦'],
    hill:['inf','rng',1.02,1,1.15,35,'山岳戦'],
    skirmish:['rng','inf',1.16,.96,1.18,96,'遊撃'],
    bow:['rng','inf',1,1,1,158,'曲射'],
    long:['rng','inf',1.16,.89,.92,196,'長射程'],
    cross:['rng','cav',1.3,1.1,.85,148,'貫通'],
    rapid:['rng','inf',.8,.92,.96,139,'連射'],
    sniper:['rng','rng',1.6,.78,.9,235,'狙撃'],
    shot:['inf','cav',1,1,.94,110,'斉射'],
    assault:['inf','rng',1.25,.98,1.1,76,'突入'],
    flame:['inf','inf',1.3,.93,.9,57,'焼夷'],
    anti:['inf','cav',1.3,.92,.86,128,'対装甲'],
    horse:['cav','rng',.95,.84,1.3,28,'追撃'],
    lancer:['cav','rng',1.13,1.13,1,34,'衝撃'],
    mounted:['cav','inf',.75,.8,1.15,120,'騎射'],
    beast:['cav','inf',1.28,1.55,.66,32,'威圧'],
    armor:['cav','inf',1.15,1.45,.78,132,'装甲'],
    tankhunter:['cav','cav',1.26,.98,1,170,'対装甲'],
    scout:['cav','sie',.74,.77,1.43,40,'偵察'],
    ram:['sie','sie',1.2,1.65,1,34,'破城'],
    bolt:['sie','cav',1.12,.91,1.06,211,'直射'],
    heavy:['sie','sie',1.26,.92,.7,282,'重砲撃'],
    shell:['sie','inf',1.05,1,1,205,'範囲攻撃'],
    mobile:['sie','rng',.9,.85,1.55,192,'機動砲撃'],
    morale:['inf','cav',.8,1.15,1,27,'鼓舞'],
    medic:['inf','inf',.5,.86,1.1,23,'救護'],
    supply:['inf','sie',.55,1.1,.89,23,'弾薬補給'],
    engineer:['inf','sie',.91,1.07,1,30,'工兵'],
    recon:['rng','sie',.9,.84,1.25,124,'偵察'],
  };
  // 各欄は「原型 兵名…」。同じ名前の通常兵は最初の解禁時代から継続して使える。
  const ages = [
    'spear 槍兵|shock 斧戦士 棍棒兵|shield 盾持ち戦士|elite 部族長親衛隊|recon 狩人 斥候|skirmish 投槍兵|bow 原始弓兵|morale 呪術師 部族長|supply 荷運び兵',
    'forest 軽装歩兵|shield 重装歩兵 盾兵|spear 重装槍兵|elite 精鋭剣士 親衛隊|shock 斧兵|skirmish 投槍歩兵 精鋭投石兵|recruit 徴集民兵|long 長弓兵|bow 複合弓兵|horse 軽騎兵|lancer 重騎兵 槍騎兵 戦車兵（チャリオット）|mounted 弓騎兵 戦車弓兵 象上弓兵|beast 戦象|bolt バリスタ|shell 小型投石機|ram 攻城塔 攻城梯子部隊|morale 軍旗兵 軍団指揮官 伝令兵|medic 軍医|engineer 工兵|scout 偵察騎兵|supply 補給隊',
    'shield 盾剣兵 城塞守備兵|spear 長槍兵 パイク兵 ハルバード兵|shock 両手剣兵 戦斧兵 戦鎚兵 傭兵|elite 下馬騎士 王国親衛隊 精鋭近衛兵|recruit 農民徴集兵|skirmish 短弓兵|cross 重弩兵 パヴィース弩兵|rapid 連弩兵|long 精鋭弓兵|bow 火矢兵|lancer 重装騎兵 重装騎士 王国近衛騎兵 騎士団|mounted 騎馬弓兵 騎馬弩兵|scout 斥候騎兵|heavy 大型投石機 トレビュシェット|bolt 重バリスタ|ram 大型破城槌|shell 火炎投石機 初期型大砲|morale 将軍 騎士団長 鼓手 従軍聖職者|engineer 攻城工兵 野戦工兵|supply 輸送馬車|recon 密偵',
    'shot 火縄銃兵 マスケット銃兵 戦列歩兵 銃剣兵 精鋭戦列歩兵 傭兵銃兵|assault 擲弾兵 海兵隊|elite 近衛歩兵|recruit 民兵|recon 軽歩兵 猟兵 精鋭散兵|sniper 狙撃兵 ライフル射手|skirmish 擲弾筒兵|lancer 胸甲騎兵 近衛騎兵|horse ユサール騎兵|mounted 騎馬銃兵|mobile 軽砲兵 騎馬砲兵|heavy 重砲兵 攻城砲|shell 野戦砲兵 榴弾砲 臼砲 ロケット砲兵 多砲身砲|morale 参謀 鼓笛兵 軍楽隊|medic 衛生兵|engineer 架橋工兵 塹壕工兵|supply 弾薬輸送隊 補給部隊|scout 伝令騎兵',
    'recruit 徴集歩兵|shot 正規歩兵 精鋭歩兵 塹壕歩兵|assault 突撃歩兵 空挺兵 自動小銃兵|hill 山岳兵|anti 対戦車兵|flame 火炎放射兵|rapid 軽機関銃兵 重機関銃兵|sniper 精鋭狙撃兵|skirmish 迫撃砲兵|cross 対戦車ライフル兵|scout 軍用自動車 軍用オートバイ 偵察装甲車|supply 軍用トラック 弾薬補給車 燃料補給車 戦車回収車|armor 装甲兵員輸送車 豆戦車 軽戦車 中戦車 重戦車 超重戦車 装甲列車|tankhunter 駆逐戦車 自走対空砲|mobile 突撃砲 自走砲 軽野砲|heavy 重野砲 重榴弾砲 重迫撃砲 列車砲 要塞砲|shell 迫撃砲 ロケット砲|bolt 対戦車砲 高射砲|morale 通信兵|recon 偵察兵 観測兵|medic 野戦病院|engineer 戦闘工兵 地雷処理兵 修理部隊',
  ];
  const nations = {
    エジプト:'1mounted 戦車弓兵|1elite 王家親衛隊|0spear ナイル槍兵|1shock カマ剣兵',
    華夏:'1rapid 連弩兵|2cross 重装弩兵|2shot 火槍兵|2elite 皇帝親衛隊|3shell 火箭兵',
    インダス:'1beast 戦象 象上槍兵|1mounted 象上弓兵|1shock 曲刀兵',
    ギリシア:'1shield ホプリタイ|1spear ファランクス槍兵|1elite 精鋭重装歩兵|1lancer ヘタイロイ騎兵',
    ケルト:'0shock 氏族戦士|2shock 大剣兵|1shock 戦斧兵|0forest 森林奇襲兵',
    アンデス:'0skirmish 山岳投石兵|0recon 山岳斥候|0shock 精鋭棍棒兵|1supply 山岳補給隊',
    オルメカ:'0shock 黒曜石戦士|0recon 密林狩人 密林斥候|0skirmish 精鋭投槍兵',
    シュメール:'1lancer 戦闘車|1spear 重装槍兵|1shield 都市守備兵|1elite 神殿親衛隊',
    スキタイ:'1mounted 草原弓騎兵 騎馬投槍兵|1lancer 重装遊牧騎兵|0recon 遊牧民斥候',
    ヤマト:'2elite 武士 旗本|2recruit 足軽|2spear 槍足軽 薙刀兵|2bow 弓足軽|3shot 鉄砲足軽|2shock 大太刀兵 僧兵|2lancer 騎馬武者|2mounted 弓騎馬武者|2forest 忍者',
    ミシシッピ:'0bow 森林弓兵|0elite 部族精鋭兵|0recon 森林斥候|0skirmish 精鋭投斧兵',
  };
  // 固有兵の訓練方針。長所に合わせて能力・費用を計算する。
  const traditions={
    エジプト:{name:'河畔の守り',hp:1.12,speed:.96},
    華夏:{name:'連続射撃',reload:.84,atk:.97},
    インダス:{name:'重装突撃',hp:1.16,speed:.92},
    ギリシア:{name:'密集防御',hp:1.19,speed:.88},
    ケルト:{name:'強襲',atk:1.18,hp:.91},
    アンデス:{name:'高地戦',terrain:'hill'},
    オルメカ:{name:'密林戦',terrain:'forest'},
    シュメール:{name:'城壁戦',siege:1.35},
    スキタイ:{name:'遊牧機動',speed:1.22,hp:.92},
    ヤマト:{name:'武芸',atk:1.1,reload:.95},
    ミシシッピ:{name:'森林戦',terrain:'forest',speed:1.06,hp:.96}
  };
  const corps=E.CORPS={};
  function muster(row,age,civ='') {
    for (const group of row.split('|')) {
      const [token,...names]=group.split(' '), era=civ?+token[0]:age, type=civ?token.slice(1):token;
      const [role,beats,power,health,pace,range,trait]=patterns[type];
      for (const [index,name] of names.entries()) {
        const heavy=/超重/.test(name)?3:/重|近衛|精鋭|大型|王家|将軍|軍団|騎士団|列車|要塞|病院/.test(name)?1:/軽|豆|小型/.test(name)?-1:0;
        const grade=1+heavy*.13+(civ?.09:0), focus=(index%3-1)*.035;
        const doctrine=traditions[civ]||{};
        const atk=power*(grade+focus)*(doctrine.atk||1), hp=health*(grade-focus)*(doctrine.hp||1);
        const speed=pace*(1-heavy*.1)*(doctrine.speed||1);
        const rate=(type==='recruit'?.55:(.42*atk+.37*hp+.21*speed+(range>160?.08:0)+(civ?.06:0)+(['medic','supply','morale'].includes(type)?.25:0))) / Math.sqrt(doctrine.reload||1);
        const cost=Object.fromEntries(Object.entries(E.ROLE[role].cost[era]).map(([k,v])=>[k,Math.ceil(v*rate)]));
        if(type!=='recruit') cost.gold=(cost.gold||0)+Math.ceil(rate*(2+era*2));
        if(role==='sie' || type==='engineer') cost.wood=(cost.wood||0)+8;
        const key=(civ?civ+'・':'')+name;
        corps[key]={key,name,civ,role,era,type,trait,beats,atk,hp,speed,range,cost,doctrine,
          fee:+(.115*(1+era*.3)*rate*(role==='sie'||role==='cav'?1.35:1)).toFixed(3),
          train:Math.ceil(E.TRAIN*rate), reload:(type==='rapid'?.58:type==='sniper'?1.65:type==='cross'?1.3:1)*(doctrine.reload||1)};
      }
    }
  }
  ages.forEach((r,i)=>muster(r,i));
  for (const [name,row] of Object.entries(nations)) muster(row,0,name);

  // 工房の製作系統。対象兵種・部位・性能・材料の構成比を共有する。
  const recipes={
    blade:['inf',0,{atk:.22,speed:.04},'metal'],
    pole:['inf',0,{atk:.16,guard:.11},'shaft'],
    axe:['inf',0,{atk:.31,speed:-.09},'metal'],
    bow:['rng',0,{range:22,atk:.13},'shaft'],
    cross:['rng',0,{range:12,atk:.27,speed:-.05},'metal'],
    rifle:['inf',0,{range:24,atk:.17},'metal'],
    horse:['cav',0,{shock:.34,atk:.14},'shaft'],
    cannon:['sie',0,{siege:.32,atk:.2},'metal'],
    mail:['inf',1,{hp:.32,speed:-.08},'metal'],
    leather:['inf',1,{hp:.17,speed:.03},'hide'],
    wall:['inf',1,{guard:.13,hp:.17},'shaft'],
    armor:['cav',1,{hp:.32,speed:-.08},'metal'],
    helm:['inf',2,{hp:.13},'metal'],
    horsekit:['cav',2,{speed:.14,shock:.1},'hide'],
    vehicle:['cav',2,{speed:.14,hp:.1},'metal'],
    arrow:['rng',2,{ammo:7,atk:.07},'shaft'],
    shell:['sie',2,{ammo:5,siege:.15},'metal'],
    tools:['sie',2,{siege:.22,speed:.08},'shaft'],
    pack:['inf',2,{hp:.09,speed:.06},'hide'],
    mag:['inf',2,{ammo:9,atk:.07},'metal'],
    optic:['rng',2,{range:26},'metal']
  };
  const products=[
    'pole 木槍 投槍|axe 石斧 棍棒|blade 石刀 骨製短剣 黒曜石の刃|bow 投石紐 原始弓|wall 木盾|leather 毛皮鎧 骨製鎧|helm 革兜|arrow 石矢 矢筒|optic 狩猟用具|pack 携帯食料 部族旗',
    'blade 青銅剣 鉄剣 短剣 曲刀|pole 青銅槍 鉄槍 長槍 鉄製投槍|axe 青銅斧 戦鎚 戦斧|bow 短弓 長弓|cross 初期型弩|mail 青銅鎧 鱗状鎧 鎖帷子 鉄製胸甲|helm 青銅兜 脛当て 腕当て|wall 青銅盾 円盾 大盾 長方形盾|armor 馬用革鎧|horsekit 軍馬 馬具 鞍|arrow 青銅矢 鉄矢|shell 投石弾|pack 軍団旗 医療道具 補給馬車|tools 攻城用工具',
    'blade 鋼鉄剣 ロングソード ショートソード|axe 両手剣 大剣 両手斧 メイス フレイル|pole ハルバード パイク|horse 重騎槍|bow 強化複合弓|cross 弩 重弩 連弩|rifle 火槍 初期型手銃|leather 強化革鎧 布製防具|mail 鱗甲 胸甲 全身板金鎧|helm 鉄兜 グレートヘルム バシネット 鋼鉄製腕当て 鋼鉄製脛当て|wall 木製盾 鉄製盾 カイトシールド ヒーターシールド パヴィース|horsekit 軽軍馬 重軍馬 精鋭軍馬 鐙 強化鞍 鉄製馬蹄|arrow 鋼鉄矢 火矢 弩矢 徹甲矢|shell 攻城用石弾|pack 軍旗 角笛 野戦医療具',
    'rifle 火縄銃 車輪式銃 フリントロック銃 マスケット銃 前装ライフル カービン銃 拳銃 手榴弾|horse 騎兵銃 サーベル 騎兵槍|blade レイピア 銃剣|cannon 軽量大砲 重量大砲 榴弾砲 臼砲|leather 軍服 強化軍服 革製胸当て|mail 鋼鉄製胸甲|armor 胸甲騎兵用鎧 軽量馬鎧|helm 軍帽 鉄製軍帽 防護手袋|mag 黒色火薬 鉛弾 紙製薬莢 弾薬箱|shell 砲弾 榴弾 散弾|optic 軍用望遠鏡 測距器|pack 軍楽器 野戦医療箱 軍用馬車 補給物資|tools 砲車 塹壕構築用具',
    'rifle ボルトアクションライフル 半自動小銃 自動小銃 短機関銃 対戦車手榴弾 対戦車ライフル 対戦車ロケット 火炎放射器 軍用散弾銃|cross 軽機関銃 重機関銃 狙撃銃|blade 軍刀|cannon 迫撃砲 対戦車砲 高射砲|horse 戦車砲|leather 防寒軍服 迷彩服|helm 鋼鉄製ヘルメット ガスマスク 軍用ブーツ|mail 防弾胸甲 防弾ベスト|armor 戦車用軽装甲 戦車用標準装甲 戦車用重装甲 増加装甲|mag 小銃弾 発煙弾|arrow 機関銃弾|shell 徹甲弾 迫撃砲弾|vehicle 戦車砲弾 軍用燃料 予備部品 修理工具|optic 無線機 双眼鏡 照準器 測距儀|pack 携帯医療箱 野戦調理器具 軍用テント'
  ];
  E.SLOTS=['武器','防具','携行品'];
  E.GEAR_ART=Object.keys(E.GEAR);
  products.forEach((row,era)=>{
    for(const group of row.split('|')){
      const [category,...names]=group.split(' '), [role,slot,effects,material]=recipes[category];
      names.forEach((name,index)=>{
        const grade=/重|全身|精鋭|徹甲|強化/.test(name)?1.23:/軽|短|木製/.test(name)?.86:1;
        const value=(1+era*.08+index*.035)*grade, scale=value*(slot===2?.68:1);
        const cost={gold:Math.ceil((era+1)*scale)};
        const resource=material==='hide'?'food':material==='shaft'?'wood':['stone','copper','iron','iron','iron'][era];
        cost[resource]=Math.ceil((7+era)*scale);
        if(era===4) cost.coal=Math.ceil(5*scale);
        if(category==='horsekit') cost.horse=Math.ceil(3*scale);
        const out={name,role,slot,era,cat:category,cost,time:Math.ceil((4+era)*scale),fee:+(.036*scale*(1+.25*era)).toFixed(3)};
        for(const [k,v] of Object.entries(effects)) out[k]=+(v*value).toFixed(k==='ammo'||k==='range'?0:3);
        if(grade>1 && slot===1) out.speed=-.14;
        if(category==='rifle') out.firearm=true;
        E.GEAR[name]=out;
      });
    }
  });
  /* 兵の絵の名前。武器か、固有の体つきで決まる。絵がまだ無い物は、これまでどおり兵種と時代の絵を使う */
  E.LOOK = {
    GEAR: {
      foot: { 石槍: 'spear0', 木槍: 'spear0', 青銅槍: 'spear1', 鉄槍: 'spear1', 長槍: 'spear1', パイク: 'pike2', ハルバード: 'pike2', 青銅斧: 'axe1', 戦斧: 'axe1', 両手斧: 'axe1', 両手剣: 'great2', 大剣: 'great2', 戦鎚: 'mace2', メイス: 'mace2', フレイル: 'mace2', 投槍: 'jav0', 鉄製投槍: 'jav0', 長弓: 'lbow2', 初期型弩: 'xbow1', 連弩: 'xbow1', 手榴弾: 'gren3', 短機関銃: 'smg4', 自動小銃: 'smg4', 狙撃銃: 'snipe4', 対戦車ロケット: 'rocket4', 対戦車ライフル: 'rocket4', 対戦車手榴弾: 'rocket4', 火炎放射器: 'flame4' },
      horse: { 原始弓: 'hbow1', 短弓: 'hbow1', 複合弓: 'hbow1', 強化複合弓: 'hbow2', サーベル: 'sabre3' },
    },
    BODY: [
      ['aatank4', /自走対空砲/],
      ['sp4', /自走砲|突撃砲|駆逐戦車/],
      ['rail4', /列車砲/],
      ['aa4', /高射砲/],
      ['elebow1', /象上弓兵/],
      ['charbow1', /戦車弓兵/],
      ['chariot1', /チャリオット|戦闘車/],
      ['hbow2', /弓騎馬武者/],
      ['hbow1', /弓騎兵/],
      ['jav0', /精鋭投槍兵/],
      ['xbow1', /弩兵/],
      ['tankl4', /豆戦車|軽戦車/],
      ['armcar4', /装甲車|兵員輸送車/],
      ['gat3', /多砲身砲/],
      ['mortar4', /迫撃砲/],
      ['mortar3', /臼砲/],
      ['treb2', /トレビュシェット/],
      ['spear1', /ナイル槍兵|重装槍兵|ホプリタイ/],
      ['pike2', /ファランクス|皇帝親衛隊/],
      ['axe1', /斧兵|氏族戦士/],
      ['great2', /大剣兵/],
      ['mace2', /棍棒兵/],
      ['eleph1', /戦象|象上槍兵/],
      ['car4', /軍用自動車/],
      ['moto4', /オートバイ/],
      ['tankh4', /重戦車/],
      ['train4', /装甲列車/],
      ['ballista1', /バリスタ/],
      ['tower1', /攻城塔|攻城梯子/],
      ['rocket3', /ロケット砲|火箭兵/],
      ['how4', /榴弾砲|重野砲|要塞砲/],
      ['healer1', /呪術師|軍医|聖職者/],
      ['medic4', /衛生兵|野戦病院/],
      ['eng1', /攻城工兵|野戦工兵|架橋工兵|塹壕工兵|^工兵/],
      ['eng4', /戦闘工兵|地雷処理|修理部隊/],
      ['flag1', /軍旗兵|伝令兵/],
      ['general2', /部族長|指揮官|将軍|騎士団長|参謀/],
      ['drum2', /鼓手|鼓笛|軍楽/],
      ['wagon1', /荷運び|補給隊|輸送馬車|弾薬輸送隊|補給部隊/],
      ['truck4', /トラック|補給車|回収車/],
      ['signal4', /通信兵|観測兵/],
    ],
  };
})(globalThis.MS.E);
