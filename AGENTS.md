# 作業分担

- **画像担当（ChatGPT / Codex）**：`assets/` と `ART_SPEC.md` の「状態」列だけを変更する。まず `ART_SPEC.md` を読むこと。
- **ゲーム担当（Claude）**：`js/` `css/` `index.html` `tests/` を変更する。`assets/` の画像は描き替えない。
- 作業前に必ず最新を取得し、二人同時に作業しない。

## ゲーム側の決まり

- 数値は `js/data.js` に集める。
- `js/sim.js` から画面（DOM・canvas）に触らない。
- 研究や恩恵の効果は `mod()` で毎回計算する。値を直接書き換えると、ロード後に二重にかかる。
- 変更後は `node --test tests/sim.test.js` を通す。
- セーブの形を変えたら `D.SAVE_VERSION` を上げる。
