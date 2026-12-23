/* ゲームの数値はすべてここ。バランス調整はこのファイルだけで完結する。 */
(function (G) {
  const T = 32;
  const D = {
    TILE: T, W: 64, H: 48, DT: 1 / 30,
    HQ: { x: 12, y: 23 },
    LANES: [{ x: 63, y: 24, name: '東' }, { x: 46, y: 0, name: '北' }, { x: 46, y: 47, name: '南' }],
    WIN_WAVE: 20, FIRST_WAVE: 45, WAVE_GAP: 25, POP_BASE: 4, POP_MAX: 30,
    START: { gold: 320, wood: 320, stone: 130 }, HQ_INCOME: 4, SAVE_VERSION: 2,
    RES: ['gold', 'wood', 'stone'], RES_NAME: { gold: '金', wood: '木', stone: '石' },

    // 地形。density は 1 を超えてよい（1 に丸めないこと）
    TERRAIN: {
      plain:  { name: '平地', cost: 1.0, pass: true,  d: { gold: .15, wood: .15, stone: .15 }, color: '#7f9a56' },
      forest: { name: '森',   cost: 1.2, pass: true,  d: { gold: 0, wood: 1.0, stone: 0 },     color: '#4c7340' },
      hill:   { name: '丘',   cost: 1.3, pass: true,  d: { gold: .2, wood: 0, stone: 1.0 },    color: '#a1936c' },
      ore:    { name: '鉱脈', cost: 1.1, pass: true,  d: { gold: 1.2, wood: 0, stone: .3 },    color: '#8d7b62' },
      mud:    { name: '泥',   cost: 2.0, pass: true,  d: { gold: 0, wood: .2, stone: 0 },      color: '#766247' },
      water:  { name: '水',   cost: 1,   pass: false, d: { gold: 0, wood: 0, stone: 0 },       color: '#3f7185' },
    },

    // cost は [金, 木, 石]。scale は同じ種類を建てるごとの値上がり率
    BUILD: {
      hq:       { name: '本拠地', size: 2, hp: 1600, cost: [0, 0, 0], desc: '落とされると敗北' },
      mine:     { name: '鉱山', size: 2, hp: 320, cost: [100, 50, 0], time: 3, scale: 1.42, prod: 'gold', base: 8, desc: '金を産出。鉱脈に重ねるほど多い' },
      lumber:   { name: '伐採所', size: 2, hp: 300, cost: [60, 80, 0], time: 3, scale: 1.42, prod: 'wood', base: 8, desc: '木を産出。森に重ねるほど多い' },
      quarry:   { name: '採石場', size: 2, hp: 360, cost: [80, 40, 0], time: 3, scale: 1.42, prod: 'stone', base: 5, desc: '石を産出。丘に重ねるほど多い' },
      house:    { name: '家', size: 2, hp: 260, cost: [90, 60, 20], time: 3, scale: 1.06, pop: [2, 4, 6], desc: '人口上限を増やす' },
      barracks: { name: '兵舎', size: 2, hp: 520, cost: [150, 120, 50], time: 5, scale: 1.2, desc: '兵を訓練する' },
      tower:    { name: '矢の塔', size: 2, hp: 460, cost: [120, 120, 80], time: 4, scale: 1.08, range: 175, dmg: 13, rate: .75, shot: 420, desc: '速射。単体に強い' },
      cannon:   { name: '砲の塔', size: 2, hp: 560, cost: [200, 120, 160], time: 5, scale: 1.08, range: 195, dmg: 34, rate: 2.1, shot: 260, aoe: 56, need: 'cannon', desc: '範囲攻撃。群れに強い' },
      frost:    { name: '氷の塔', size: 2, hp: 420, cost: [160, 80, 140], time: 4, scale: 1.08, range: 150, dmg: 6, rate: 1.1, shot: 340, aoe: 44, slow: .5, slowT: 2, need: 'frost', desc: '減速中の敵に砲撃が効く' },
      wall:     { name: '壁', size: 1, hp: 420, cost: [0, 0, 14], time: 1, scale: 1, desc: '敵の道をふさぎ、遠回りさせる' },
    },
    BUILD_ORDER: ['mine', 'lumber', 'quarry', 'tower', 'barracks', 'house', 'wall', 'cannon', 'frost'],
    LV_PROD: [1, 1.35, 1.65], LV_DMG: [1, 1.6, 2.5], LV_HP: [1, 1.4, 1.9], LV_RANGE: [1, 1.08, 1.16], LV_TRAIN: [1, 1.5, 2.1],
    UPGRADE_COST: [0, 1.1, 2.0], REFUND: .6, HILL_RANGE: 1.1,

    UNIT: {
      soldier: { name: '剣士', hp: 60, speed: 80, range: 28, dmg: 10, rate: .8, cost: [50, 0, 0], time: 5, pop: 1, r: 9, desc: '安くて早い前衛' },
      archer:  { name: '弓兵', hp: 40, speed: 85, range: 120, dmg: 8, rate: .9, shot: 280, cost: [45, 45, 0], time: 6, pop: 1, r: 8, desc: '後ろから射る' },
      knight:  { name: '騎士', hp: 120, speed: 65, range: 32, dmg: 16, rate: 1.0, cost: [110, 0, 40], time: 9, pop: 1, r: 11, desc: '硬い前衛' },
      gunner:  { name: '銃兵', hp: 55, speed: 90, range: 140, dmg: 14, rate: 1.3, shot: 380, pierce: 1.6, cost: [100, 40, 30], time: 9, pop: 1, r: 8, need: 'gunner', desc: '重装と破城槌に1.6倍' },
      cannon:  { name: '砲兵', hp: 100, speed: 45, range: 220, dmg: 35, rate: 1.8, shot: 180, aoe: 60, cost: [170, 90, 90], time: 14, pop: 2, r: 12, need: 'cannon', desc: '長射程の範囲攻撃' },
    },
    UNIT_ORDER: ['soldier', 'archer', 'knight', 'gunner', 'cannon'],

    ENEMY: {
      grunt:  { name: '歩兵',   hp: 42,  speed: 46, range: 24, dmg: 7,  rate: 1.0, r: 9,  pt: 1,   from: 1,  gold: 3 },
      runner: { name: '走狗',   hp: 28,  speed: 88, range: 22, dmg: 5,  rate: .7,  r: 7,  pt: 1.2, from: 3,  gold: 4 },
      shaman: { name: '射手',   hp: 38,  speed: 44, range: 115, dmg: 8, rate: 1.4, r: 8,  pt: 1.8, from: 5,  gold: 5, shot: 240 },
      brute:  { name: '重装',   hp: 190, speed: 34, range: 28, dmg: 18, rate: 1.3, r: 13, pt: 4,   from: 7,  gold: 10, heavy: true },
      ram:    { name: '破城槌', hp: 260, speed: 30, range: 26, dmg: 46, rate: 2.0, r: 14, pt: 5.5, from: 9,  gold: 14, heavy: true, siege: true },
      boss:   { name: '将軍',   hp: 1800, speed: 27, range: 40, dmg: 60, rate: 1.6, r: 22, pt: 0,  from: 99, gold: 150, heavy: true },
    },
    // late: 8波より後に少しずつ増える敵の割合（最後の波で最大）
    DIFF: {
      easy:   { name: 'やさしい', pt: .7,  hp: .85 },
      normal: { name: 'ふつう',   pt: 1.0, hp: 1.15, late: .5 },
      hard:   { name: 'むずかしい', pt: 1.32, hp: 1.32 },
    },
    wavePoints: n => 3 + n * 2.5 + Math.pow(n, 1.6) * .45,
    waveHp: n => 1 + (n - 1) * .1 + Math.max(0, n - 10) * .045 + Math.max(0, n - 20) * .12,

    PRIORITY: { front: '先頭', heavy: '重装', fast: '走狗' },
    SHATTER: 1.3, EARLY_GOLD: 5,
    COMMAND_CD: 35,
    COMMAND: {
      assault: { name: '総攻撃', cost: [160, 80, 0], duration: 12, power: 1.5 },
      snare: { name: '足止め', cost: [0, 100, 120], duration: 10, speed: .5 },
      repair: { name: '緊急修復', cost: [80, 0, 180], heal: .3 },
    },
    // 特殊な襲撃でも波全体の予算は同じ。主力は一方向へ集中する
    RAIDS: {
      4: { name: '疾走隊', unit: 'runner', share: .55 },
      8: { name: '弓兵の伏撃', unit: 'shaman', share: .5 },
      12: { name: '城門破り', unit: 'ram', share: .45 },
      16: { name: '鉄の行軍', unit: 'brute', share: .55 },
      19: { name: '最後の急襲', unit: 'runner', share: .4 },
    },

    // eff: [対象, 項目, 倍率]。unlock は建物・兵の解放
    TECH: {
      lumber:  { name: '伐採術',   branch: 0, col: 0, cost: [60, 120, 0],    time: 18, eff: [['prod', 'wood', 1.25]], desc: '木の産出 +25%' },
      mine:    { name: '深掘り',   branch: 0, col: 1, cost: [120, 120, 60],  time: 24, pre: ['lumber'], eff: [['prod', 'gold', 1.25]], desc: '金の産出 +25%' },
      quarry:  { name: '石工',     branch: 0, col: 2, cost: [160, 120, 60],  time: 24, pre: ['mine'], eff: [['prod', 'stone', 1.25]], desc: '石の産出 +25%' },
      fort:    { name: '築城術',   branch: 0, col: 3, cost: [240, 200, 240], time: 34, pre: ['quarry'], eff: [['build', 'hp', 1.4]], desc: '建物の耐久 +40%' },
      forge:   { name: '鍛冶',     branch: 1, col: 0, cost: [120, 60, 60],   time: 20, eff: [['unit', 'dmg', 1.2]], desc: '兵の攻撃 +20%' },
      gunner:  { name: '銃兵',     branch: 1, col: 1, cost: [180, 120, 80],  time: 28, pre: ['forge'], unlock: '銃兵', desc: '兵舎で銃兵を訓練できる' },
      cannon:  { name: '大砲',     branch: 1, col: 2, cost: [220, 160, 140], time: 36, pre: ['gunner'], unlock: '砲兵・砲の塔', desc: '砲兵と砲の塔を解放' },
      armor:   { name: '鋼の鎧',   branch: 1, col: 3, cost: [260, 80, 220],  time: 34, pre: ['cannon'], eff: [['unit', 'hp', 1.35]], desc: '兵の体力 +35%' },
      fletch:  { name: '矢羽',     branch: 2, col: 0, cost: [100, 140, 40],  time: 20, eff: [['tower', 'dmg', 1.2]], desc: '塔の攻撃 +20%' },
      frost:   { name: '氷の術',   branch: 2, col: 1, cost: [160, 100, 140], time: 28, pre: ['fletch'], unlock: '氷の塔', desc: '氷の塔を解放' },
      sight:   { name: '遠見',     branch: 2, col: 2, cost: [200, 160, 140], time: 32, pre: ['frost'], eff: [['tower', 'range', 1.15]], desc: '塔の射程 +15%' },
      arcane:  { name: '魔弾',     branch: 2, col: 3, cost: [300, 240, 240], time: 40, pre: ['sight'], eff: [['tower', 'dmg', 1.35]], desc: '塔の攻撃 +35%' },
    },
    // 5波ごとに3つ提示し、1つ選ぶ恩恵。eff の書式は研究と同じ
    BOON: {
      vein:   { name: '豊かな鉱脈', eff: [['prod', 'gold', 1.25]], desc: '金の産出 +25%' },
      grove:  { name: '森の加護', eff: [['prod', 'wood', 1.3]], desc: '木の産出 +30%' },
      granite:{ name: '良質な石', eff: [['prod', 'stone', 1.3]], desc: '石の産出 +30%' },
      blade:  { name: '名匠の刃', eff: [['unit', 'dmg', 1.25]], desc: '兵の攻撃 +25%' },
      vigor:  { name: '不屈の兵', eff: [['unit', 'hp', 1.3]], desc: '兵の体力 +30%' },
      volley: { name: '塔の連射', eff: [['tower', 'speed', 1.2]], desc: '塔の攻撃速度 +20%' },
      eagle:  { name: '鷹の目', eff: [['tower', 'range', 1.12]], desc: '塔の射程 +12%' },
      drill:  { name: '猛訓練', eff: [['train', 'speed', 1.6]], desc: '訓練速度 +60%' },
      mason:  { name: '熟練の大工', eff: [['build', 'cost', .85]], desc: '建設費 -15%' },
      bounty: { name: '賞金首', eff: [['kill', 'gold', 2]], desc: '敵を倒して得る金が2倍' },
      mend:   { name: '夜なべ仕事', eff: [['build', 'regen', 3]], desc: '建物の自動修復が3倍' },
      cache:  { name: '隠し倉庫', gain: [350, 350, 250], desc: '金350・木350・石250をすぐ得る' },
    },
    BOON_EVERY: 5, TRADE: [100, 70],
    BRANCH: ['工学', '軍制', '塔'],
  };
  G.D = D;
})(globalThis.MS = globalThis.MS || {});
