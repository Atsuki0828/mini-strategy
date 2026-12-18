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
| `assets/empire/fac/lumber.png` | 伐採所 | 切り株と丸太の山、のこぎり小屋 | A | 未 |
| `assets/empire/fac/quarry.png` | 採石場 | 切り出した石と木のクレーン | A | 未 |
| `assets/empire/fac/brewery.png` | 醸造所 | 樽と大きな釜のある小屋 | A | 未 |
| `assets/empire/fac/store.png` | 倉庫 | 大きな扉の木造倉庫、積まれた袋と木箱 | A | 未 |
| `assets/empire/fac/camp.png` | 兵営 | 柵に囲まれた練兵場と青緑の旗 | B | 未 |
| `assets/empire/fac/fort.png` | 砦 | 石の塔と短い城壁 | B | 未 |
| `assets/empire/fac/spec.png` | 採掘場 | 坑道の入口とトロッコ（鉱山・農園どちらにも見える程度に） | B | 未 |

## 区画のマス — 64×64 px、背景あり（新規・任意）

なくても色分けで動きます。置くと区画が絵になります。隣り合っても継ぎ目が目立たないように、四辺を塗りつぶしてください。

| ファイル | 内容 | 優先 | 状態 |
|---|---|---|---|
| `assets/empire/tile/plain.png` | 草地 | B | 未 |
| `assets/empire/tile/forest.png` | 木が2〜3本生えた森 | B | 未 |
| `assets/empire/tile/hill.png` | なだらかな丘と岩肌 | B | 未 |
| `assets/empire/tile/mud.png` | 水たまりと葦の湿地 | C | 未 |
| `assets/empire/tile/sand.png` | 砂地と小石 | C | 未 |
| `assets/empire/tile/water.png` | 浅い水辺 | C | 未 |
| `assets/empire/tile/rock.png` | 建てられない岩山 | C | 未 |
| `assets/empire/tile/dep.png` | 光る鉱脈・豊かな農地（特産品のマス。上に特産品のアイコンが重なる） | B | 未 |

## 娯楽品のアイコン — 64×64 px、背景透過（新規）

| ファイル | 内容 | 優先 | 状態 |
|---|---|---|---|
| `assets/empire/goods/ale.png` | 泡の立つ木のジョッキ | A | 未 |
| `assets/empire/goods/sugar.png` | 白い砂糖の山と麻袋 | A | 未 |
| `assets/empire/goods/tea.png` | 茶葉と小さな茶壺 | A | 未 |

## そのまま使える依頼文

> EMPIRE_ART_SPEC.md を読み、「地域の施設」「娯楽品のアイコン」の優先Aで「未」のものを作ってください。まず fac/lumber.png と goods/ale.png の2枚だけ作って見せ、OKが出たら残り（区画のマスを含む）を進めてください。画像を置いたら assets/empire/list.js に名前を足し、状態を「済」にしてください。assets/ と EMPIRE_ART_SPEC.md 以外は変更しないでください。
