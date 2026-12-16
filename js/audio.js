/* 効果音は WebAudio でその場合成。音声ファイルは使わない */
(function (G) {
  let ac = null, out = null; const last = {};
  const S = G.sfx = { on: true, init() { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return; ac = new C(); out = ac.createGain(); out.gain.value = .22; out.connect(ac.destination); } };
  const tone = (f0, f1, t, type, v, d = 0) => { const n = ac.currentTime + d, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(g); g.connect(out); o.start(n); o.stop(n + t); };
  const noise = (t, v, f) => { const b = ac.createBuffer(1, ac.sampleRate * t, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 2; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v; s.buffer = b; s.connect(q); q.connect(g); g.connect(out); s.start(); };
  const L = {
    shot: [.07, () => tone(620, 260, .07, 'triangle', .22)], boom: [.12, () => noise(.35, .9, 700)], melee: [.09, () => noise(.06, .35, 2600)], die: [.08, () => tone(240, 70, .16, 'square', .12)],
    build: [0, () => { noise(.12, .6, 900); tone(180, 120, .12, 'square', .15); }], done: [.1, () => { tone(520, 520, .09, 'triangle', .3); tone(780, 780, .16, 'triangle', .3, .09); }], up: [0, () => [523, 659, 784].forEach((f, i) => tone(f, f, .14, 'triangle', .3, i * .07))],
    tech: [0, () => [440, 554, 659, 880].forEach((f, i) => tone(f, f, .2, 'triangle', .3, i * .09))], wave: [0, () => { tone(196, 190, .5, 'sawtooth', .22); tone(147, 143, .6, 'sawtooth', .22, .15); }], bad: [.1, () => tone(160, 110, .14, 'square', .2)], tap: [.03, () => tone(700, 900, .04, 'sine', .2)], alarm: [4, () => { tone(880, 660, .16, 'square', .16); tone(880, 660, .16, 'square', .16, .22); }],
    win: [0, () => [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .4, 'triangle', .4, i * .14))], lose: [0, () => [330, 277, 220, 165].forEach((f, i) => tone(f, f, .45, 'triangle', .4, i * .2))],
  };
  S.play = k => { if (!S.on || !ac || !L[k]) return; const n = ac.currentTime; if (n - (last[k] || -9) < L[k][0]) return; last[k] = n; try { L[k][1](); } catch (e) { /* 音が出なくてもゲームは続ける */ } };
})(globalThis.MS);
