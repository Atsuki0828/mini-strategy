# 作業分担

- **画像担当（ChatGPT / Codex）**：`assets/` と `ART_SPEC.md`・`EMPIRE_ART_SPEC.md` の「状態」列だけを変更する。防衛モードの絵は `ART_SPEC.md`、国家モードの絵は `EMPIRE_ART_SPEC.md` を先に読むこと。
- **ゲーム担当（Claude）**：`js/` `css/` `index.html` `empire.html` `tests/` を変更する。`assets/` の画像は描き替えない。
- 作業前と push の前に必ず最新を取得して merge する。force push はしない。
- 自分の担当の場所だけを変更するなら、同時に作業してよい。相手の担当に変更が要るときは、直さずに依頼者へ伝える。

## ゲーム側の決まり

- 数値は `js/data.js`（国家モードは `js/empire/data.js`）に集める。
- `js/sim.js`、`js/empire/world.js`、`js/empire/field/` の `sim.js`・`battle.js` から画面（DOM・canvas）に触らない。
- 指揮する戦闘の兵の3Dモデル（`js/empire/field/models.js`）はプログラムで組み立てる形状で、ゲーム担当が変更する。
- 国家モードの経済の処理（`tickNation` `tickRegion` `tickGoals` など）の周期は `s.e`、軍とCPUの周期は `s.t` で数える。戦争中は `s.t` が4進む間に `s.e` が1しか進まない。
- 国家モードの研究・兵・装備の解禁は `js/empire/study.js` に集める。兵の強さは国の時代ではなく、兵種ごとの世代（`gen` `unitEra`）で決まる。
- 研究や恩恵の効果は `mod()` で毎回計算する。値を直接書き換えると、ロード後に二重にかかる。
- 変更後は `node --test tests/*.test.js` を通す。
- セーブの形を変えたら `D.SAVE_VERSION`（国家モードは `E.VERSION`）を上げる。国家モードは、足りない項目を読み込み時に補えるなら `E.OLDEST` を据え置いて古いセーブも使えるようにする。
- 交易路（`js/empire/trade.js` の `this.rt`）はセーブに入れず、毎刻の初めに領土・戦争・条約から作り直す。
- 装備の枠と組み合わせの決まりは `js/empire/slots.js`（`E.slotsFor` `E.slotError`）に集める。品がどの枠に入っているかは `w.sl(部隊, 品)`、誰が持つかは `w.gr(部隊, 品)` で調べる。
- 指揮する戦闘の弾は `sim.js` の `fly` で実際に飛ばし、体に触れたときだけ当てる。くじで当たりを決めない。
- 資源を払うときは `pay(国, 費用, 区分)` に区分（`E.LEDGER`）を渡す。収支の内訳と実績は `js/empire/ledger.js`。
- 3Dの兵の表面の絵は `assets/empire/model/`（画像担当）。無い絵は無地のまま動く。
- 国家モードの兵は「編制」（`js/empire/muster.js`）で決まる。能力は `E.CORPS` を直接引かず、必ず `w.C(部隊の corps)` で引く。編制は一度登録した版を書き換えず、直すたびに新しい版を作る（部隊は更新するまで古い版のまま）。画面は `js/empire/ui-muster.js`。
- 国家モードの人口は `js/empire/people.js`。`g.pop` は働き手の単位（施設・上限の計算用）、`g.hd` が住んでいる人（万人）。直接 `g.pop` を増減してよく、差は `syncPeople` が人の数に移す。画面には `G.pplText(w.peopleAt(r))` を出す。
- 税・予算・行政力・自治は `js/empire/fiscal.js`、数値は `E.PEOPLE` と `E.FISCAL`、画面は `js/empire/ui-gov.js`。倍率1がその時代の史実の目安で、標準のときの効果はちょうど1になるようにする。
- 兵の人数は、戦略の兵1 = `E.MEN`（100）名。戦場でも1名を1体で描く（大砲・戦車・機関銃だけ `E.CREW` 名で1台）。表示と体数を食い違わせない。
- 戦場は数千体になる。`sim.js`・`ai.js` で全員が全員を調べる処理を書かず、`near` か `masses`（隊ごとのまとめ）を使う。兵の項目は `Fighter` に最初から並べる（後から足すと読み書きが遅くなる）。
- 戦場の描画（`models.js` の `createArmy`）は、近い兵だけ1体ずつ動かし、残りは姿と姿勢ごとに焼いた形をまとめて描く。
