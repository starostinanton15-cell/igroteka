/* Усі звуки синтезуються на місці, файлів і прав на музику не потрібно */
(function () {
  let ac, out;
  const S = IG.sfx = {
    get ac() { return ac; },
    init() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .7; const k = ac.createDynamicsCompressor(); out.connect(k); k.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); return ac; },
    get out() { S.init(); return out; },
    mute: false,
    tone(f, d, o = {}) { if (!ac || S.mute) return; const t = ac.currentTime + (o.at || 0), g = ac.createGain(), v = ac.createOscillator(); v.type = o.type || 'sine'; v.frequency.setValueAtTime(f, t); if (o.to) v.frequency.exponentialRampToValueAtTime(o.to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v || .25, t + .008); g.gain.exponentialRampToValueAtTime(.0005, t + d); v.connect(g); g.connect(out); v.start(t); v.stop(t + d + .02); },
    noise(d, o = {}) { if (!ac || S.mute) return; const t = ac.currentTime + (o.at || 0), n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 1000, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + d); f.Q.value = o.q || 1; g.gain.setValueAtTime(o.v || .3, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(f); f.connect(g); g.connect(out); s.start(t); },
    tick() { S.tone(1300, .05, { type: 'square', v: .06 }); }, tock() { S.tone(700, .12, { type: 'triangle', v: .3 }); },
    pop() { S.tone(320, .12, { to: 900, v: .22 }); }, click() { S.tone(520, .06, { to: 300, type: 'triangle', v: .2 }); },
    ok() { [523, 659, 784].forEach((f, i) => S.tone(f, .3, { at: i * .07, type: 'triangle' })); }, bad() { S.tone(190, .35, { to: 90, type: 'sawtooth', v: .2 }); S.tone(140, .4, { at: .12, to: 70, type: 'sawtooth', v: .2 }); },
    whoosh() { S.noise(.5, { f: 300, to: 3500, v: .35 }); }, boom() { S.tone(120, .8, { to: 32, v: .7 }); S.noise(.4, { f: 180, v: .4, type: 'lowpass' }); },
    go() { S.tone(880, .5, { type: 'square', v: .15 }); S.tone(1760, .5, { v: .12 }); }, snap() { S.noise(.06, { f: 4000, v: .4 }); S.noise(.08, { f: 2200, v: .35, at: .08 }); },
    bell() { [880, 2210, 3520].forEach((f, i) => S.tone(f, 1.6, { v: .25 / (i + 1) })); },
    drum(d = 2) { for (let t = 0, i = 0; t < d; i++) { S.noise(.07, { f: 220, v: .12 + .3 * t / d, at: t, type: 'lowpass' }); S.noise(.04, { f: 1800, v: .04 + .08 * t / d, at: t }); t += .055; } },
    fan() { [[392, 0], [523, .14], [659, .28], [784, .42], [659, .62], [1047, .76]].forEach(([f, t]) => { S.tone(f, t > .7 ? 1.3 : .22, { at: t, type: 'sawtooth', v: .13 }); S.tone(f / 2, t > .7 ? 1.3 : .22, { at: t, type: 'triangle', v: .22 }); }); }
  };
})();
