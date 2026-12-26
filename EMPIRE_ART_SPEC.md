# EMPIRE_ART_SPEC — 「国家と時代」モードの画像発注書

今は既存の絵を組み合わせた仮の絵で動いています。下の画像を置くと入れ替わります。**一部だけでも動きます。**

## 手順

1. `assets/empire/` の指定の場所に PNG を置く。
2. `assets/empire/list.js` の配列に、拡張子なしの名前を足す（例 `'units/cav2'`）。この1行がないと読み込まれません。
3. この表の「状態」を「済」にする。

書き込んでよいのは `assets/` とこの表の「状態」列だけです。`js/` `css/` `*.html` `tests/` は触らないでください。

## 画風

`ART_SPEC.md` の画風と共通ルールに従い、既存の `assets/units/soldier.png` と `assets/buildings/hq.png` に合わせます。既存の絵は `assets/source/render.py`（Blender）で作られているので、同じ部品を使うと揃います。

**国の色について（重要）**：ゲームが**青緑 #12818a の部分だけ**を各国の色に塗り替えます。服・旗・屋根など「国の色にしたい所」を青緑で塗ってください。肌・金属・木・馬・石には青、緑、青緑を使わないでください（一緒に塗り替わります）。国ごとの絵は不要です。

## 兵 — 96×96 px、背景透過、右向き、足元は下端から約12px上

石器・古代・中世の歩兵と射手は既存の絵で代用できますが、石器時代は優先して作ると時代の違いが伝わります。優先度は A から。

| ファイル | 名前 | 内容 | 優先 | 状態 |
|---|---|---|---|---|
| `assets/empire/units/inf0.png` | 戦士（石器） | 毛皮と青緑の腰布、石斧と木の盾 | A | 済 |
| `assets/empire/units/rng0.png` | 投石兵（石器） | 毛皮、青緑の帯、投石ひも | A | 済 |
| `assets/empire/units/cav1.png` | 騎兵（古代） | 茶色の馬、青緑のマント、短い槍 | A | 済 |
| `assets/empire/units/cav2.png` | 騎士（中世） | 鎧の馬に青緑の布、長い槍 | A | 済 |
| `assets/empire/units/cav3.png` | 竜騎兵（火薬） | 黒い馬、青緑の軍服、短銃 | A | 済 |
| `assets/empire/units/cav4.png` | 戦車（産業） | 初期の戦車。鉄色の車体、青緑の帯と紋章 | A | 済 |
| `assets/empire/units/sie1.png` | 破城槌（古代） | 青緑の屋根、車輪、丸太の先に金具 | A | 済 |
| `assets/empire/units/sie2.png` | 投石機（中世） | 木製、青緑の旗 | A | 済 |
| `assets/empire/units/inf4.png` | ライフル兵（産業） | 鉄帽、青緑の軍服、長銃 | A | 済 |
| `assets/empire/units/rng4.png` | 機関銃兵（産業） | 三脚の機関銃と兵士1人 | A | 済 |
| `assets/empire/units/sie4.png` | 野砲（産業） | 防盾と大きな車輪の近代砲 | A | 済 |
| `assets/empire/units/inf1.png` | 剣士（古代） | 青銅の胸当て、丸盾、羽根飾り | B | 済 |
| `assets/empire/units/rng1.png` | 弓兵（古代） | 青緑の短衣、短弓 | B | 済 |
| `assets/empire/units/inf2.png` | 重装歩兵（中世） | 鎖かたびら、青緑の盾、槍 | B | 済 |
| `assets/empire/units/rng2.png` | 弩兵（中世） | 青緑の上着、クロスボウ | B | 済 |
| `assets/empire/units/inf3.png` | 銃兵（火薬） | つば広帽、青緑の軍服、火縄銃 | B | 済 |
| `assets/empire/units/rng3.png` | 散兵（火薬） | 軽装、短い銃、かがんだ姿勢 | B | 済 |
| `assets/empire/units/sie3.png` | 大砲（火薬） | 木の砲架、青緑の帯 | B | 済 |

## 都市 — 128×128 px、背景透過

首都の絵。時代が進むと変わります。屋根と旗を青緑に。

| ファイル | 名前 | 内容 | 優先 | 状態 |
|---|---|---|---|---|
| `assets/empire/city/era0.png` | 石器の集落 | 毛皮のテントと焚き火 | A | 済 |
| `assets/empire/city/era1.png` | 古代の都市 | 日干しれんがの家と列柱の神殿 | A | 済 |
| `assets/empire/city/era2.png` | 中世の城 | 石の城と青緑の屋根 | B | 済 |
| `assets/empire/city/era3.png` | 火薬時代の宮殿 | 左右対称の宮殿と星形の塁壁 | A | 済 |
| `assets/empire/city/era4.png` | 産業の都市 | れんがの工場、煙突、ガラス屋根の駅 | A | 済 |

## 建物 — 128×128 px、背景透過

| ファイル | 名前 | 内容 | 優先 | 状態 |
|---|---|---|---|---|
| `assets/empire/bld/farm.png` | 農場 | 麦畑と納屋 | A | 済 |
| `assets/empire/bld/school.png` | 学び舎 | 円柱の小さな学堂、石板と巻物 | A | 済 |
| `assets/empire/bld/market.png` | 市場 | 布屋根の露店、木箱と樽 | B | 済 |
| `assets/empire/bld/work.png` | 採取場 | 荷車、つるはし、資材の山 | B | 済 |

## 資源アイコン — 64×64 px、背景透過

`assets/ui/gold.png` と同じ見え方に。15px まで縮むので、1つの物を大きく。

| ファイル | 内容 | 優先 | 状態 |
|---|---|---|---|
| `assets/empire/goods/food.png` | 麦の束 | B | 済 |
| `assets/empire/goods/copper.png` | 赤茶の銅の延べ棒 | B | 済 |
| `assets/empire/goods/horse.png` | 茶色の馬の頭 | A | 済 |
| `assets/empire/goods/iron.png` | 青灰色の鉄の延べ棒 | B | 済 |
| `assets/empire/goods/spice.png` | 赤い粉の入った壺 | A | 済 |
| `assets/empire/goods/coal.png` | 黒い石炭の塊 | B | 済 |

## 地域の施設 — 128×128 px、背景透過（新規）

区画のマス目（2×2マス）の上に、真上から少し斜めに見下ろした形で描きます。マス目は暗い枠の中に描かれるので、絵は四角の中に収まる大きさにしてください。国の色の部分（屋根の旗など）は青緑で塗ります。`bld/` に同じ施設の絵があればそちらを使うので、`fac/farm` などは任意です。

| ファイル | 名前 | 内容 | 優先 | 状態 |
|---|---|---|---|---|
| `assets/empire/fac/lumber.png` | 伐採所 | 切り株と丸太の山、のこぎり小屋 | A | 済 |
| `assets/empire/fac/quarry.png` | 採石場 | 切り出した石と木のクレーン | A | 済 |
| `assets/empire/fac/brewery.png` | 醸造所 | 樽と大きな釜のある小屋 | A | 済 |
| `assets/empire/fac/store.png` | 倉庫 | 大きな扉の木造倉庫、積まれた袋と木箱 | A | 済 |
| `assets/empire/fac/camp.png` | 兵営 | 柵に囲まれた練兵場と青緑の旗 | B | 済 |
| `assets/empire/fac/fort.png` | 砦 | 石の塔と短い城壁 | B | 済 |
| `assets/empire/fac/spec.png` | 採掘場 | 坑道の入口とトロッコ（鉱山・農園どちらにも見える程度に） | B | 済 |

## 区画のマス — 64×64 px、背景あり（新規・任意）

なくても色分けで動きます。置くと区画が絵になります。隣り合っても継ぎ目が目立たないように、四辺を塗りつぶしてください。

| ファイル | 内容 | 優先 | 状態 |
|---|---|---|---|
| `assets/empire/tile/plain.png` | 草地 | B | 済 |
| `assets/empire/tile/forest.png` | 木が2〜3本生えた森 | B | 済 |
| `assets/empire/tile/hill.png` | なだらかな丘と岩肌 | B | 済 |
| `assets/empire/tile/mud.png` | 水たまりと葦の湿地 | C | 済 |
| `assets/empire/tile/sand.png` | 砂地と小石 | C | 済 |
| `assets/empire/tile/water.png` | 浅い水辺 | C | 済 |
| `assets/empire/tile/rock.png` | 建てられない岩山 | C | 済 |
| `assets/empire/tile/dep.png` | 光る鉱脈・豊かな農地（特産品のマス。上に特産品のアイコンが重なる） | B | 済 |

## 娯楽品のアイコン — 64×64 px、背景透過（新規）

| ファイル | 内容 | 優先 | 状態 |
|---|---|---|---|
| `assets/empire/goods/ale.png` | 泡の立つ木のジョッキ | A | 済 |
| `assets/empire/goods/sugar.png` | 白い砂糖の山と麻袋 | A | 済 |
| `assets/empire/goods/tea.png` | 茶葉と小さな茶壺 | A | 済 |

## 産業品と新しい資源のアイコン — 64×64 px、背景透過（新規）

| ファイル | 内容 | 優先 | 状態 |
|---|---|---|---|
| `assets/empire/goods/cloth.png` | 巻いた布の反物 | A | 済 |
| `assets/empire/goods/powder.png` | 黒い火薬の入った小樽 | A | 済 |
| `assets/empire/goods/steel.png` | 明るい銀色の鋼材（鉄の延べ棒と見分けがつく形） | A | 済 |
| `assets/empire/goods/machine.png` | 歯車と小さな機械 | A | 済 |
| `assets/empire/goods/oil.png` | 黒い石油のドラム缶 | A | 済 |
| `assets/empire/goods/rubber.png` | 生ゴムの塊とタイヤ | B | 済 |
| `assets/empire/goods/fert.png` | 白い粒の入った肥料の袋 | B | 済 |

## 装備の絵 — 128×128 px、背景透過（新規）

軍事の「装備」画面に出ます。今は12種類の絵を使い回しています。置いたものから1つずつ入れ替わります。

- 装備だけを1つ、右上向きの斜めに大きく描く。人・文字・枠・地面は入れない。54pxに縮めても形で見分けられるように。
- 色の塗り替えはしないので、青緑の決まりはこの表には当てはまりません。
- 1枚40KB以下。`list.js` には `'gear/g013'` のように書く。
- 番号は装備の並び順です。番号と名前の組を変えないでください。

| ファイル | 名前 | 時代 | 兵種・部位 | 状態 |
|---|---|---|---|---|
| `assets/empire/gear/g001.png` | 石槍 | 石器時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g002.png` | 革張り盾 | 石器時代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g003.png` | 投射弾袋 | 石器時代 | 射手・武器 | 済 |
| `assets/empire/gear/g004.png` | 革の胸当て | 石器時代 | 射手・防具 | 済 |
| `assets/empire/gear/g005.png` | 複合弓 | 古代 | 射手・武器 | 済 |
| `assets/empire/gear/g006.png` | 騎槍 | 古代 | 騎兵・武器 | 済 |
| `assets/empire/gear/g007.png` | 補強架台 | 古代 | 攻城・防具 | 済 |
| `assets/empire/gear/g008.png` | 板金鎧 | 中世 | 歩兵・防具 | 済 |
| `assets/empire/gear/g009.png` | 馬鎧 | 中世 | 騎兵・防具 | 済 |
| `assets/empire/gear/g010.png` | 精密銃身 | 火薬時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g011.png` | 榴弾箱 | 火薬時代 | 攻城・武器 | 済 |
| `assets/empire/gear/g012.png` | 給弾帯 | 産業時代 | 射手・武器 | 済 |
| `assets/empire/gear/g013.png` | 木槍 | 石器時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g014.png` | 投槍 | 石器時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g015.png` | 石斧 | 石器時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g016.png` | 棍棒 | 石器時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g017.png` | 石刀 | 石器時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g018.png` | 骨製短剣 | 石器時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g019.png` | 黒曜石の刃 | 石器時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g020.png` | 投石紐 | 石器時代 | 射手・武器 | 済 |
| `assets/empire/gear/g021.png` | 原始弓 | 石器時代 | 射手・武器 | 済 |
| `assets/empire/gear/g022.png` | 木盾 | 石器時代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g023.png` | 毛皮鎧 | 石器時代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g024.png` | 骨製鎧 | 石器時代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g025.png` | 革兜 | 石器時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g026.png` | 石矢 | 石器時代 | 射手・携行品 | 済 |
| `assets/empire/gear/g027.png` | 矢筒 | 石器時代 | 射手・携行品 | 済 |
| `assets/empire/gear/g028.png` | 狩猟用具 | 石器時代 | 射手・携行品 | 済 |
| `assets/empire/gear/g029.png` | 携帯食料 | 石器時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g030.png` | 部族旗 | 石器時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g031.png` | 青銅剣 | 古代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g032.png` | 鉄剣 | 古代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g033.png` | 短剣 | 古代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g034.png` | 曲刀 | 古代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g035.png` | 青銅槍 | 古代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g036.png` | 鉄槍 | 古代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g037.png` | 長槍 | 古代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g038.png` | 鉄製投槍 | 古代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g039.png` | 青銅斧 | 古代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g040.png` | 戦鎚 | 古代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g041.png` | 戦斧 | 古代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g042.png` | 短弓 | 古代 | 射手・武器 | 済 |
| `assets/empire/gear/g043.png` | 長弓 | 古代 | 射手・武器 | 済 |
| `assets/empire/gear/g044.png` | 初期型弩 | 古代 | 射手・武器 | 済 |
| `assets/empire/gear/g045.png` | 青銅鎧 | 古代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g046.png` | 鱗状鎧 | 古代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g047.png` | 鎖帷子 | 古代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g048.png` | 鉄製胸甲 | 古代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g049.png` | 青銅兜 | 古代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g050.png` | 脛当て | 古代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g051.png` | 腕当て | 古代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g052.png` | 青銅盾 | 古代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g053.png` | 円盾 | 古代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g054.png` | 大盾 | 古代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g055.png` | 長方形盾 | 古代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g056.png` | 馬用革鎧 | 古代 | 騎兵・防具 | 済 |
| `assets/empire/gear/g057.png` | 軍馬 | 古代 | 騎兵・携行品 | 済 |
| `assets/empire/gear/g058.png` | 馬具 | 古代 | 騎兵・携行品 | 済 |
| `assets/empire/gear/g059.png` | 鞍 | 古代 | 騎兵・携行品 | 済 |
| `assets/empire/gear/g060.png` | 青銅矢 | 古代 | 射手・携行品 | 済 |
| `assets/empire/gear/g061.png` | 鉄矢 | 古代 | 射手・携行品 | 済 |
| `assets/empire/gear/g062.png` | 投石弾 | 古代 | 攻城・携行品 | 済 |
| `assets/empire/gear/g063.png` | 軍団旗 | 古代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g064.png` | 医療道具 | 古代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g065.png` | 補給馬車 | 古代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g066.png` | 攻城用工具 | 古代 | 攻城・携行品 | 済 |
| `assets/empire/gear/g067.png` | 鋼鉄剣 | 中世 | 歩兵・武器 | 済 |
| `assets/empire/gear/g068.png` | ロングソード | 中世 | 歩兵・武器 | 済 |
| `assets/empire/gear/g069.png` | ショートソード | 中世 | 歩兵・武器 | 済 |
| `assets/empire/gear/g070.png` | 両手剣 | 中世 | 歩兵・武器 | 済 |
| `assets/empire/gear/g071.png` | 大剣 | 中世 | 歩兵・武器 | 済 |
| `assets/empire/gear/g072.png` | 両手斧 | 中世 | 歩兵・武器 | 済 |
| `assets/empire/gear/g073.png` | メイス | 中世 | 歩兵・武器 | 済 |
| `assets/empire/gear/g074.png` | フレイル | 中世 | 歩兵・武器 | 済 |
| `assets/empire/gear/g075.png` | ハルバード | 中世 | 歩兵・武器 | 済 |
| `assets/empire/gear/g076.png` | パイク | 中世 | 歩兵・武器 | 済 |
| `assets/empire/gear/g077.png` | 重騎槍 | 中世 | 騎兵・武器 | 済 |
| `assets/empire/gear/g078.png` | 強化複合弓 | 中世 | 射手・武器 | 済 |
| `assets/empire/gear/g079.png` | 弩 | 中世 | 射手・武器 | 済 |
| `assets/empire/gear/g080.png` | 重弩 | 中世 | 射手・武器 | 済 |
| `assets/empire/gear/g081.png` | 連弩 | 中世 | 射手・武器 | 済 |
| `assets/empire/gear/g082.png` | 火槍 | 中世 | 歩兵・武器 | 済 |
| `assets/empire/gear/g083.png` | 初期型手銃 | 中世 | 歩兵・武器 | 済 |
| `assets/empire/gear/g084.png` | 強化革鎧 | 中世 | 歩兵・防具 | 済 |
| `assets/empire/gear/g085.png` | 布製防具 | 中世 | 歩兵・防具 | 済 |
| `assets/empire/gear/g086.png` | 鱗甲 | 中世 | 歩兵・防具 | 済 |
| `assets/empire/gear/g087.png` | 胸甲 | 中世 | 歩兵・防具 | 済 |
| `assets/empire/gear/g088.png` | 全身板金鎧 | 中世 | 歩兵・防具 | 済 |
| `assets/empire/gear/g089.png` | 鉄兜 | 中世 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g090.png` | グレートヘルム | 中世 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g091.png` | バシネット | 中世 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g092.png` | 鋼鉄製腕当て | 中世 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g093.png` | 鋼鉄製脛当て | 中世 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g094.png` | 木製盾 | 中世 | 歩兵・防具 | 済 |
| `assets/empire/gear/g095.png` | 鉄製盾 | 中世 | 歩兵・防具 | 済 |
| `assets/empire/gear/g096.png` | カイトシールド | 中世 | 歩兵・防具 | 済 |
| `assets/empire/gear/g097.png` | ヒーターシールド | 中世 | 歩兵・防具 | 済 |
| `assets/empire/gear/g098.png` | パヴィース | 中世 | 歩兵・防具 | 済 |
| `assets/empire/gear/g099.png` | 軽軍馬 | 中世 | 騎兵・携行品 | 済 |
| `assets/empire/gear/g100.png` | 重軍馬 | 中世 | 騎兵・携行品 | 済 |
| `assets/empire/gear/g101.png` | 精鋭軍馬 | 中世 | 騎兵・携行品 | 済 |
| `assets/empire/gear/g102.png` | 鐙 | 中世 | 騎兵・携行品 | 済 |
| `assets/empire/gear/g103.png` | 強化鞍 | 中世 | 騎兵・携行品 | 済 |
| `assets/empire/gear/g104.png` | 鉄製馬蹄 | 中世 | 騎兵・携行品 | 済 |
| `assets/empire/gear/g105.png` | 鋼鉄矢 | 中世 | 射手・携行品 | 済 |
| `assets/empire/gear/g106.png` | 火矢 | 中世 | 射手・携行品 | 済 |
| `assets/empire/gear/g107.png` | 弩矢 | 中世 | 射手・携行品 | 済 |
| `assets/empire/gear/g108.png` | 徹甲矢 | 中世 | 射手・携行品 | 済 |
| `assets/empire/gear/g109.png` | 攻城用石弾 | 中世 | 攻城・携行品 | 済 |
| `assets/empire/gear/g110.png` | 軍旗 | 中世 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g111.png` | 角笛 | 中世 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g112.png` | 野戦医療具 | 中世 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g113.png` | 火縄銃 | 火薬時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g114.png` | 車輪式銃 | 火薬時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g115.png` | フリントロック銃 | 火薬時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g116.png` | マスケット銃 | 火薬時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g117.png` | 前装ライフル | 火薬時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g118.png` | カービン銃 | 火薬時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g119.png` | 拳銃 | 火薬時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g120.png` | 手榴弾 | 火薬時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g121.png` | 騎兵銃 | 火薬時代 | 騎兵・武器 | 済 |
| `assets/empire/gear/g122.png` | サーベル | 火薬時代 | 騎兵・武器 | 済 |
| `assets/empire/gear/g123.png` | 騎兵槍 | 火薬時代 | 騎兵・武器 | 済 |
| `assets/empire/gear/g124.png` | レイピア | 火薬時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g125.png` | 銃剣 | 火薬時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g126.png` | 軽量大砲 | 火薬時代 | 攻城・武器 | 済 |
| `assets/empire/gear/g127.png` | 重量大砲 | 火薬時代 | 攻城・武器 | 済 |
| `assets/empire/gear/g128.png` | 榴弾砲 | 火薬時代 | 攻城・武器 | 済 |
| `assets/empire/gear/g129.png` | 臼砲 | 火薬時代 | 攻城・武器 | 済 |
| `assets/empire/gear/g130.png` | 軍服 | 火薬時代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g131.png` | 強化軍服 | 火薬時代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g132.png` | 革製胸当て | 火薬時代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g133.png` | 鋼鉄製胸甲 | 火薬時代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g134.png` | 胸甲騎兵用鎧 | 火薬時代 | 騎兵・防具 | 済 |
| `assets/empire/gear/g135.png` | 軽量馬鎧 | 火薬時代 | 騎兵・防具 | 済 |
| `assets/empire/gear/g136.png` | 軍帽 | 火薬時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g137.png` | 鉄製軍帽 | 火薬時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g138.png` | 防護手袋 | 火薬時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g139.png` | 黒色火薬 | 火薬時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g140.png` | 鉛弾 | 火薬時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g141.png` | 紙製薬莢 | 火薬時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g142.png` | 弾薬箱 | 火薬時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g143.png` | 砲弾 | 火薬時代 | 攻城・携行品 | 済 |
| `assets/empire/gear/g144.png` | 榴弾 | 火薬時代 | 攻城・携行品 | 済 |
| `assets/empire/gear/g145.png` | 散弾 | 火薬時代 | 攻城・携行品 | 済 |
| `assets/empire/gear/g146.png` | 軍用望遠鏡 | 火薬時代 | 射手・携行品 | 済 |
| `assets/empire/gear/g147.png` | 測距器 | 火薬時代 | 射手・携行品 | 済 |
| `assets/empire/gear/g148.png` | 軍楽器 | 火薬時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g149.png` | 野戦医療箱 | 火薬時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g150.png` | 軍用馬車 | 火薬時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g151.png` | 補給物資 | 火薬時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g152.png` | 砲車 | 火薬時代 | 攻城・携行品 | 済 |
| `assets/empire/gear/g153.png` | 塹壕構築用具 | 火薬時代 | 攻城・携行品 | 済 |
| `assets/empire/gear/g154.png` | ボルトアクションライフル | 産業時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g155.png` | 半自動小銃 | 産業時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g156.png` | 自動小銃 | 産業時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g157.png` | 短機関銃 | 産業時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g158.png` | 対戦車手榴弾 | 産業時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g159.png` | 対戦車ライフル | 産業時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g160.png` | 対戦車ロケット | 産業時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g161.png` | 火炎放射器 | 産業時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g162.png` | 軍用散弾銃 | 産業時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g163.png` | 軽機関銃 | 産業時代 | 射手・武器 | 済 |
| `assets/empire/gear/g164.png` | 重機関銃 | 産業時代 | 射手・武器 | 済 |
| `assets/empire/gear/g165.png` | 狙撃銃 | 産業時代 | 射手・武器 | 済 |
| `assets/empire/gear/g166.png` | 軍刀 | 産業時代 | 歩兵・武器 | 済 |
| `assets/empire/gear/g167.png` | 迫撃砲 | 産業時代 | 攻城・武器 | 済 |
| `assets/empire/gear/g168.png` | 対戦車砲 | 産業時代 | 攻城・武器 | 済 |
| `assets/empire/gear/g169.png` | 高射砲 | 産業時代 | 攻城・武器 | 済 |
| `assets/empire/gear/g170.png` | 戦車砲 | 産業時代 | 騎兵・武器 | 済 |
| `assets/empire/gear/g171.png` | 防寒軍服 | 産業時代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g172.png` | 迷彩服 | 産業時代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g173.png` | 鋼鉄製ヘルメット | 産業時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g174.png` | ガスマスク | 産業時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g175.png` | 軍用ブーツ | 産業時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g176.png` | 防弾胸甲 | 産業時代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g177.png` | 防弾ベスト | 産業時代 | 歩兵・防具 | 済 |
| `assets/empire/gear/g178.png` | 戦車用軽装甲 | 産業時代 | 騎兵・防具 | 済 |
| `assets/empire/gear/g179.png` | 戦車用標準装甲 | 産業時代 | 騎兵・防具 | 済 |
| `assets/empire/gear/g180.png` | 戦車用重装甲 | 産業時代 | 騎兵・防具 | 済 |
| `assets/empire/gear/g181.png` | 増加装甲 | 産業時代 | 騎兵・防具 | 済 |
| `assets/empire/gear/g182.png` | 小銃弾 | 産業時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g183.png` | 発煙弾 | 産業時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g184.png` | 機関銃弾 | 産業時代 | 射手・携行品 | 済 |
| `assets/empire/gear/g185.png` | 徹甲弾 | 産業時代 | 攻城・携行品 | 済 |
| `assets/empire/gear/g186.png` | 迫撃砲弾 | 産業時代 | 攻城・携行品 | 済 |
| `assets/empire/gear/g187.png` | 戦車砲弾 | 産業時代 | 騎兵・携行品 | 済 |
| `assets/empire/gear/g188.png` | 軍用燃料 | 産業時代 | 騎兵・携行品 | 済 |
| `assets/empire/gear/g189.png` | 予備部品 | 産業時代 | 騎兵・携行品 | 済 |
| `assets/empire/gear/g190.png` | 修理工具 | 産業時代 | 騎兵・携行品 | 済 |
| `assets/empire/gear/g191.png` | 無線機 | 産業時代 | 射手・携行品 | 済 |
| `assets/empire/gear/g192.png` | 双眼鏡 | 産業時代 | 射手・携行品 | 済 |
| `assets/empire/gear/g193.png` | 照準器 | 産業時代 | 射手・携行品 | 済 |
| `assets/empire/gear/g194.png` | 測距儀 | 産業時代 | 射手・携行品 | 済 |
| `assets/empire/gear/g195.png` | 携帯医療箱 | 産業時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g196.png` | 野戦調理器具 | 産業時代 | 歩兵・携行品 | 済 |
| `assets/empire/gear/g197.png` | 軍用テント | 産業時代 | 歩兵・携行品 | 済 |

## そのまま使える依頼文

> 作業の前に最新の main を取得し、AGENTS.md と EMPIRE_ART_SPEC.md を読んでください。表の状態が「未」の画像を、途中で確認を求めずに最後まで全部作ってください。見本を見せて承認を待つ必要はありません。画像を置いたら `assets/empire/list.js` に名前を足し、表の状態を「済」にして main に push してください。変更してよいのは `assets/` と「状態」列だけです。push の前に main を取り直して merge し、force push はしないでください。

## 3D戦場の地面と木（新規）

指揮する戦闘の地形です。置いて `list.js` に `'battle/ground_plain'` のように足すと反映されます。1枚ずつでも動きます。木だけは、その地形で使う木がそろってから絵に切り替わります（平原・森・湿地は広葉樹と針葉樹の2枚、丘・山は針葉樹、砂漠は枯れ木）。

地面の絵（**JPG**、512×512、1枚150KB以下）の決まり：

- 真上から見た絵。**上下左右の端がつながること**。
- 手描き風で、模様は細かく、明暗の差は小さく。上に立つ小さな兵（画面で10〜20px）が見分けられることを最優先する。
- 影、光の向き、大きな岩や木など目立つ物は描かない（くり返しが目立つため）。
- 1枚がゲーム内の約24m（`ground_*`）、約14m（`zone_*`）、約5m（`trench` `ditch`）になる。

| ファイル | 内容 | 状態 |
|---|---|---|
| `assets/empire/battle/ground_plain.jpg` | 平原の草地（黄緑寄り） | 済 |
| `assets/empire/battle/ground_forest.jpg` | 森の地方の下草（深めの緑） | 済 |
| `assets/empire/battle/ground_hill.jpg` | 丘の地方の乾いた草と小石 | 済 |
| `assets/empire/battle/ground_mountain.jpg` | 山の地方の岩がちな地面（灰茶） | 済 |
| `assets/empire/battle/ground_desert.jpg` | 砂漠の砂と風紋 | 済 |
| `assets/empire/battle/ground_marsh.jpg` | 湿地の湿った草と泥（暗い緑茶） | 済 |
| `assets/empire/battle/zone_forest.jpg` | 林の下の落ち葉と土（平原より暗い） | 済 |
| `assets/empire/battle/zone_hill.jpg` | 小高い丘の上の、明るい草と土（平原と見分けがつく色） | 済 |
| `assets/empire/battle/zone_mud.jpg` | ぬかるみと浅い水たまり | 済 |
| `assets/empire/battle/trench.jpg` | 掘り返した土の塹壕の底と踏み板 | 済 |
| `assets/empire/battle/ditch.jpg` | 対戦車壕の深い土（塹壕より暗い） | 済 |

木の絵（**PNG、背景透過**、256×320、1枚80KB以下）は、真横から見た1本の木。根元が下端の中央に接し、枝葉は枠の中に収める。地面や影は描かない。縁に白や黒のにじみを残さない。

| ファイル | 内容 | 状態 |
|---|---|---|
| `assets/empire/battle/tree_broad.png` | 広葉樹 | 済 |
| `assets/empire/battle/tree_pine.png` | 針葉樹 | 済 |
| `assets/empire/battle/tree_dry.png` | 砂漠の低い枯れ木や灌木 | 済 |

## 仮の絵で出ている施設（新規）

128×128 px、背景透過。画風と向きは「地域の施設」と同じ。今は採取場や流用の絵を出しています。`list.js` には `'fac/well'` のように足します。

| ファイル | 名前 | 内容 | 状態 |
|---|---|---|---|
| `assets/empire/fac/well.png` | 油井・ゴム農園 | 木組みの油井やぐらと、隣に樹液を採るゴムの木 | 済 |
| `assets/empire/fac/mcloth.png` | 織物工場 | 織り機と色布を干した小屋 | 済 |
| `assets/empire/fac/mpowder.png` | 火薬工場 | 石壁の離れ小屋と火薬の樽 | 済 |
| `assets/empire/fac/mmachine.png` | 機械工場 | れんがの工場、大きな歯車と煙突 | 済 |
| `assets/empire/fac/msteel.png` | 製鉄所 | 高炉と赤く光る湯、鋼材の山 | 済 |
| `assets/empire/fac/mfert.png` | 肥料工場 | タンクと配管、積んだ肥料の袋 | 済 |

## 編制ごとの兵の絵（新規・49枚）

今は武器が違っても、兵種と時代が同じなら同じ絵を流用しています（弓騎兵が槍騎兵の姿で出る、など）。大きさと決まりは「兵」と同じ：**96×96 px、背景透過、右向き、足元は下端から約12px上**。既存の `units/` の18枚と並べて違和感のない頭身・線・明るさにします。`list.js` には `'units/spear0'` のように足します。画面では48px前後でも出るので、武器の形がひと目で分かることを優先してください。

### 徒歩

| ファイル | 名前 | 時代 | 内容 | 状態 |
|---|---|---|---|---|
| `assets/empire/units/spear0.png` | 石槍の戦士 | 石器 | 毛皮と青緑の腰布、両手で石の穂先の槍 | 済 |
| `assets/empire/units/spear1.png` | 槍兵 | 古代 | 青銅の兜と胸当て、青緑の腰布、円盾と長めの槍 | 済 |
| `assets/empire/units/pike2.png` | 長柄兵 | 中世 | 鉄兜と青緑の胴着、両手で身長より長いパイク（盾なし） | 済 |
| `assets/empire/units/axe1.png` | 斧兵 | 古代 | 青緑の胴着、両手で幅広の戦斧（盾なし） | 済 |
| `assets/empire/units/great2.png` | 大剣兵 | 中世 | 鎖かたびら、両手で身長ほどの大剣を肩に担ぐ | 済 |
| `assets/empire/units/mace2.png` | 鎚矛兵 | 中世 | 鉄兜と鎖かたびら、とげのある鎚矛と青緑の小盾 | 済 |
| `assets/empire/units/jav0.png` | 投槍兵 | 石器・古代 | 軽装に青緑の帯、投槍を振りかぶり、背に予備の槍 | 済 |
| `assets/empire/units/lbow2.png` | 長弓兵 | 中世 | 革の胴着と青緑の頭巾、身長ほどの長弓を引く | 済 |
| `assets/empire/units/xbow1.png` | 弩兵（古代） | 古代 | 青緑の短衣、横長の弩を両手で構える | 済 |
| `assets/empire/units/gren3.png` | 擲弾兵 | 火薬 | 高い帽子と青緑の軍服、火のついた丸い手榴弾を振りかぶる | 済 |
| `assets/empire/units/smg4.png` | 短機関銃兵 | 産業 | 鉄帽と青緑の軍服、短い銃を腰だめに構える | 済 |
| `assets/empire/units/snipe4.png` | 狙撃兵 | 産業 | 青緑の外套、照準器付きの長銃を膝立ちで構える | 済 |
| `assets/empire/units/rocket4.png` | 対戦車兵 | 産業 | 鉄帽と青緑の軍服、肩に太い筒 | 済 |
| `assets/empire/units/flame4.png` | 火炎放射兵 | 産業 | 背中に2本のタンク、太いノズル（炎は出さない） | 済 |

### 騎乗

| ファイル | 名前 | 時代 | 内容 | 状態 |
|---|---|---|---|---|
| `assets/empire/units/hbow1.png` | 弓騎兵 | 古代 | 茶色の馬、鎧のない軽装の騎手が短い弓を引く | 済 |
| `assets/empire/units/hbow2.png` | 弓騎兵 | 中世 | 革鎧と兜の騎手が反りの強い弓を引く。馬に青緑の布 | 済 |
| `assets/empire/units/sabre3.png` | サーベル騎兵 | 火薬 | 黒い馬、青緑の軍服と高い帽子、反った剣を振り上げる | 済 |
| `assets/empire/units/eleph1.png` | 戦象 | 古代 | 牙に金具をつけた象、青緑の背布、背に槍の兵1人 | 済 |
| `assets/empire/units/elebow1.png` | 象上弓兵 | 古代 | 象の背の木のやぐらから弓を引く兵1人。やぐらに青緑の布 | 済 |

### 車両

| ファイル | 名前 | 時代 | 内容 | 状態 |
|---|---|---|---|---|
| `assets/empire/units/chariot1.png` | チャリオット | 古代 | 馬1頭が引く二輪の車、槍の兵1人。車体に青緑 | 済 |
| `assets/empire/units/charbow1.png` | 戦車弓兵 | 古代 | 同じ二輪の車で、弓を引く兵1人 | 済 |
| `assets/empire/units/car4.png` | 軍用自動車 | 産業 | 屋根のない小型四輪車、青緑のドア | 済 |
| `assets/empire/units/moto4.png` | 軍用オートバイ | 産業 | 側車付きの二輪車と青緑の軍服の兵1人 | 済 |
| `assets/empire/units/armcar4.png` | 装甲車 | 産業 | 角ばった装甲の四輪車、青緑の帯 | 済 |
| `assets/empire/units/tankl4.png` | 軽戦車 | 産業 | 小さな車体と短い砲、青緑の帯 | 済 |
| `assets/empire/units/tankh4.png` | 重戦車 | 産業 | cav4 より大きく分厚い車体、太く長い砲、青緑の紋章 | 済 |
| `assets/empire/units/train4.png` | 装甲列車 | 産業 | 装甲板の機関車と砲塔、青緑の帯。線路は描かない | 済 |
| `assets/empire/units/aatank4.png` | 自走対空砲 | 産業 | 履帯の車体に、上を向いた細い2連の砲 | 済 |

### 砲

| ファイル | 名前 | 時代 | 内容 | 状態 |
|---|---|---|---|---|
| `assets/empire/units/ballista1.png` | バリスタ | 古代 | 木の台に載った巨大な弩、青緑の布 | 済 |
| `assets/empire/units/tower1.png` | 攻城塔 | 古代 | 車輪付きの高い木の塔、青緑の旗、はね橋 | 済 |
| `assets/empire/units/treb2.png` | トレビュシェット | 中世 | 長い腕と重りの箱がある大型投石機 | 済 |
| `assets/empire/units/mortar3.png` | 臼砲 | 火薬 | 太く短い砲身が上を向く。木の台座に青緑の帯 | 済 |
| `assets/empire/units/rocket3.png` | ロケット砲 | 火薬・産業 | 車輪付きの台に筒が並ぶ | 済 |
| `assets/empire/units/gat3.png` | 多砲身砲 | 火薬 | 車輪付きの砲架に細い砲身の束 | 済 |
| `assets/empire/units/mortar4.png` | 迫撃砲 | 産業 | 二脚に立てた細い筒と丸い底板、横に砲弾 | 済 |
| `assets/empire/units/how4.png` | 榴弾砲 | 産業 | 太い砲身を高く上げた大型砲、大きな車輪、青緑の防盾 | 済 |
| `assets/empire/units/sp4.png` | 自走砲 | 産業 | 履帯の車体に固定の大きな砲（回る砲塔なし）、青緑の帯 | 済 |
| `assets/empire/units/rail4.png` | 列車砲 | 産業 | 鉄道の台車に載った巨大な砲。線路は描かない | 済 |
| `assets/empire/units/aa4.png` | 高射砲 | 産業 | 十字の台座から長い砲身を斜め上へ向ける | 済 |

### 支援

| ファイル | 名前 | 時代 | 内容 | 状態 |
|---|---|---|---|---|
| `assets/empire/units/healer1.png` | 軍医・聖職者 | 石器〜中世 | 青緑の長衣、薬草と巻いた布の入った籠 | 済 |
| `assets/empire/units/medic4.png` | 衛生兵 | 火薬・産業 | 鉄帽と青緑の軍服、肩に白い救急かばん（赤十字の印は使わず、白い丸だけ） | 済 |
| `assets/empire/units/eng1.png` | 工兵 | 古代〜火薬 | 青緑の上着に革の前掛け、つるはしと木槌 | 済 |
| `assets/empire/units/eng4.png` | 工兵（産業） | 産業 | 鉄帽と青緑の軍服、スコップと工具箱 | 済 |
| `assets/empire/units/flag1.png` | 軍旗兵 | 古代〜 | 兜と青緑の胴着、大きな青緑の旗（模様なし） | 済 |
| `assets/empire/units/general2.png` | 指揮官 | 古代〜火薬 | 青緑の長いマント、羽根飾りの兜、剣で前を指す | 済 |
| `assets/empire/units/drum2.png` | 鼓手 | 中世・火薬 | 青緑の上着、腰の太鼓とばち | 済 |
| `assets/empire/units/wagon1.png` | 補給の荷馬車 | 石器〜火薬 | 馬1頭が引く荷馬車、青緑の幌、袋と木箱 | 済 |
| `assets/empire/units/truck4.png` | 輸送トラック | 産業 | 青緑の幌をかけた軍用トラック | 済 |
| `assets/empire/units/signal4.png` | 通信兵 | 産業 | 青緑の軍服、背に無線機と長いアンテナ、受話器を持つ | 済 |

## 3Dの兵の表面の絵

`assets/empire/model/` に置くと、近くの兵に貼られる（`list.js` への追加は不要）。材質は512×512のJPGで、端がつながる明るい白黒（`camo` だけ色つき）。顔は256×256の透過PNGで、目・眉・鼻・口・ひげだけを描く。

| ファイル | 状態 |
|---|---|
| `steel` `iron` `bronze` `mail` `scale` `leather` `fur` `cloth` `canvas` `wood` `camo` `horse` `elephant`（.jpg） | 済 |
| `face1`〜`face4`（.png） | 済 |
