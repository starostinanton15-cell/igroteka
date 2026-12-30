/* «Як звуть Діда?»: сцени вже намальовані й записані у відео, ноутбук їх лише показує.
   did/<крок>.mp4 = вступ + спокійна частина, яка повторюється; did/<крок>.jpg = останній кадр, якщо відео не пішло. */
(() => {
  const Q = [{"n": "Йоулупуккі", "o": ["Фінляндія", "Японія", "Угорщина"], "a": 0, "f": "<b>Фінляндія.</b> Дослівно «різдвяний козел»: колись подарунки носив чоловік у козлячій шкурі.", "i": "🐐", "au": "01"}, {"n": "Баббо Натале", "o": ["Бразилія", "Італія", "Португалія"], "a": 1, "f": "<b>Італія.</b> А 6 січня ще прилітає Бефана, відьма на мітлі: слухняним цукерки, решті вугілля.", "i": "🧹", "au": "02"}, {"n": "Пер Ноель", "o": ["Бельгія", "Канада", "Франція"], "a": 2, "f": "<b>Франція.</b> Поруч ходить Пер Фуетар з батогом, для неслухняних. Бельгію й Канаду теж зараховуємо.", "i": "🥖", "au": "03"}, {"n": "Сінтерклаас", "o": ["Нідерланди", "Данія", "Німеччина"], "a": 0, "f": "<b>Нідерланди.</b> Приїжджає не на санях, а на пароплаві з Іспанії.", "i": "🚢", "au": "04"}, {"n": "Юльтомтен", "o": ["Норвегія", "Швеція", "Естонія"], "a": 1, "f": "<b>Швеція.</b> Це не дід, а гном, що живе в коморі. Йому лишають кашу, інакше шкодить.", "i": "🥣", "au": "05"}, {"n": "Аяз Ата", "o": ["Туреччина", "Казахстан", "Азербайджан"], "a": 1, "f": "<b>Казахстан.</b> «Аяз» це мороз, «ата» це дід. Найчесніший переклад у грі.", "i": "🥶", "au": "06"}, {"n": "Товліс Бабуа", "o": ["Грузія", "Вірменія", "Молдова"], "a": 0, "f": "<b>Грузія.</b> «Сніговий дідусь» у чохі, з бородою до пояса. Тост на 40 хвилин включено.", "i": "🍷", "au": "07"}, {"n": "Тіо де Надаль", "o": ["Португалія", "Каталонія", "Мексика"], "a": 1, "f": "<b>Каталонія.</b> Не дід, а поліно з обличчям. На Різдво його б'ють палицею, щоб «видало» подарунки.", "i": "🪵", "au": "08"}, {"n": "Агіос Василіс", "o": ["Кіпр", "Болгарія", "Греція"], "a": 2, "f": "<b>Греція.</b> Святий Василь приходить саме 1 січня. Кіпр теж зараховуємо.", "i": "🏛️", "au": "09"}, {"n": "Віехіто Паскверо", "o": ["Аргентина", "Іспанія", "Чилі"], "a": 2, "f": "<b>Чилі.</b> Дослівно «Пасхальний дідусь», хоча приходить на Різдво.", "i": "🐣", "au": "10"}, {"n": "Шендань Лаожень", "o": ["Корея", "Китай", "В'єтнам"], "a": 1, "f": "<b>Китай.</b> «Різдвяний старий». А свій Новий рік китайці зустрічають аж у лютому.", "i": "🏮", "au": "11"}, {"n": "Йоласвейнар", "o": ["Ісландія", "Фарерські острови", "Шотландія"], "a": 0, "f": "<b>Ісландія.</b> Їх тринадцять, і всі хулігани. А ще є Йольський кіт, що з'їдає всіх без нового одягу.", "i": "🐈‍⬛", "au": "12"}, {"n": "Корбобо", "o": ["Узбекистан", "Туркменістан", "Таджикистан"], "a": 0, "f": "<b>Узбекистан.</b> «Сніговий дід» у смугастому халаті, з онучкою Коркиз.", "i": "🧣", "au": "13"}];
  const $ = s => document.querySelector(s), N = Q.length, STEPS = [{ s: 'title', d: 0, in: 2.6 }, { s: 'rules', d: 1, in: 3.4 }];
  Q.forEach((_, i) => STEPS.push({ s: 'round', i, d: i + 2, in: 3.9 }, { s: 'round', i, d: i + 2, in: 2.4, rev: true })); STEPS.push({ s: 'final', d: N + 2, in: 8 });
  const box = $('#c'), pic = box.querySelector('img'), V = [...box.querySelectorAll('video')], snow = box.querySelector('canvas');
  let cur = -1, on = 0, T = [];

  // --- масштаб ---
  const fit = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080); $('#ui').style.transform = box.style.transform = `scale(${k})`; }; addEventListener('resize', fit); fit();

  // --- відео: два шари, новий плавно накриває старий ---
  const src = k => `did/${k}.mp4`, ahead = new Map();
  const warm = k => { if (STEPS[k] && !ahead.has(k)) { ahead.set(k, null); fetch(src(k)).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => ahead.set(k, URL.createObjectURL(b))).catch(() => ahead.delete(k)); } };
  const drop = () => { for (const [k, u] of ahead) if (u && Math.abs(k - cur) > 3) { URL.revokeObjectURL(u); ahead.delete(k); } };
  let seq = 0;
  function cover(k, at, fade) {
    if (at && !ahead.get(k)) { warm(k); const w = ++seq; setTimeout(() => { if (w === seq && cur === k) cover(k, at, fade); }, 120); return; } // перемотка надійна лише в уже завантаженому файлі
    spare = null; const my = ++seq, v = V[on ^= 1], old = V[on ^ 1], u = ahead.get(k) || src(k);
    v.style.transition = 'none'; v.style.opacity = 0; v.style.zIndex = 2; old.style.zIndex = 1; if (v.dataset.u !== u) { v.src = u; v.dataset.u = u; }
    const show = () => { if (my !== seq) return; v.play().catch(() => {}); v.style.transition = `opacity ${fade}s linear`; v.style.opacity = 1; setTimeout(() => { if (my === seq) { old.pause(); old.style.opacity = 0; } }, fade * 1000 + 60); };
    v.dataset.k = k;
    v.onerror = () => { if (my === seq) { pic.src = `did/${k}.jpg`; V.forEach(x => { x.style.opacity = 0; }); } };
    const go = () => { v.onseeked = null; if (Math.abs(v.currentTime - at) > .05) { v.onseeked = () => { v.onseeked = null; show(); }; v.currentTime = at; } else show(); };
    if (v.readyState >= 2) go(); else v.onloadeddata = () => { v.onloadeddata = null; go(); };
  }
  // Спокійна частина записана по колу: другий шар заздалегідь стає на її початок і підхоплює без стику
  let spare = null;
  setInterval(() => {
    const v = V[on], n = V[on ^ 1], k = cur, u = ahead.get(k); if (k < 0 || !u || !v.duration || +v.dataset.k !== k || v.seeking || getComputedStyle(v).opacity < 1) return;
    if (v.duration - v.currentTime < 1.6 && spare !== v) { spare = v; n.style.transition = 'none'; n.style.opacity = 0; n.pause(); n.dataset.k = k; const at = () => { n.currentTime = STEPS[k].in + .001; }; if (n.dataset.u !== u) { n.dataset.u = u; n.src = u; } if (n.readyState >= 1) at(); else n.onloadeddata = () => { n.onloadeddata = null; at(); }; }
    if (v.ended && spare === v && n.readyState >= 2 && !n.seeking) { spare = null; on ^= 1; n.style.zIndex = 2; v.style.zIndex = 1; n.play().catch(() => {}); n.style.opacity = 1; }
  }, 16);

  // --- звук ---
  const S = { buf: {}, muted: false }; let voice = null, talk = false;
  function audio() {
    if (S.ctx) { if (S.ctx.state === 'suspended') S.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const c = S.ctx = new AC();
    S.mg = c.createGain(); S.mg.gain.value = 0; S.mg.connect(c.destination); S.sg = c.createGain(); S.sg.gain.value = .8; S.sg.connect(c.destination);
    ['whoosh', 'drop', 'pop', 'correct', 'final', 'music'].forEach(n => fetch(`did/zvuk/${n}.mp3`).then(r => r.arrayBuffer()).then(a => new Promise((y, z) => c.decodeAudioData(a, y, z))).then(b => { S.buf[n] = b; if (n === 'music') { const m = c.createBufferSource(); m.buffer = b; m.loop = true; m.connect(S.mg); m.start(); music(talk ? .08 : .32, 3); } }).catch(() => {}));
  }
  function music(v, t = .4) { if (!S.mg) return; const g = S.mg.gain, n = S.ctx.currentTime; g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(S.muted ? 0 : v, n + t); }
  function sfx(n, vol = 1, rate = 1) { if (S.muted || !S.buf[n]) return; const s = S.ctx.createBufferSource(), g = S.ctx.createGain(); s.buffer = S.buf[n]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(S.sg); s.start(); }
  function say() {
    const s = STEPS[cur]; if (!s || s.s !== 'round') return; if (voice) { voice.onended = voice.onpause = null; voice.pause(); }
    voice = new Audio(`did/zvuk/${Q[s.i].au}.mp3`); talk = true; music(.08, .25);
    voice.onended = voice.onpause = () => { talk = false; music(.32, 1.2); }; voice.play().catch(() => { talk = false; music(.32); });
  }

  // --- кроки ---
  const after = (t, f) => T.push(setTimeout(f, t * 1000)), dots = $('#dots'); dots.innerHTML = '<i></i>'.repeat(N + 3);
  const drops = (n, t, gap) => { for (let i = 0; i < n; i++) after(t + .2 + i * gap, () => sfx('drop', .08, .9 + i * 7 % 5 * .06)); };
  function go(k) {
    if (k < 0 || k >= STEPS.length || k === cur) return; const a = STEPS[cur], s = STEPS[k], same = a && a.s === 'round' && s.s === 'round' && a.i === s.i; cur = k; T.forEach(clearTimeout); T = [];
    try { history.replaceState(null, '', '#' + k); } catch (e) {}
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i === s.d));
    cover(k, same && !s.rev ? s.in : 0, a ? .25 : .5); drop(); warm(k); warm(k + 1); warm(k + 2);
    if (same) { $('#fact').classList.toggle('show', !!s.rev); if (s.rev) sfx('correct', .8); return; }
    document.querySelectorAll('.ov').forEach(e => e.classList.remove('on')); if (a) sfx('whoosh', .28); const t = a ? 1.55 : 0;
    if (s.s === 'title') { drops(8, t + .2, .07); drops(5, t + .7, .09); after(t + 1.5, () => $('#o-title').classList.add('on')); }
    else if (s.s === 'rules') { after(t, () => $('#o-rules').classList.add('on')); drops(10, t + .1, .07); }
    else if (s.s === 'final') { drops(14, t + .2, .07); drops(15, t + .7, .07); after(t + 1.4, () => { $('#o-final').classList.add('on'); sfx('final', .9); }); }
    else {
      const q = Q[s.i]; after(t, () => { $('#rn').textContent = `РАУНД ${s.i + 1} / ${N}`; $('#ftx').innerHTML = q.f; $('#fic').textContent = q.i; $('#fact').classList.toggle('show', !!s.rev); $('#o-round').classList.add('on'); });
      if (s.rev) after(t, () => sfx('correct', .8)); else { drops(q.n.length, t + .35, .05); [0, 1, 2].forEach(i => after(t + 1.05 + i * .16, () => sfx('pop', .32, 1 + i * .08))); }
    }
  }

  // --- сніг: легкі крапки, 30 разів на секунду ---
  const x = snow.getContext('2d'), F = Array.from({ length: 150 }, () => ({ x: Math.random() * 960, y: Math.random() * 540, r: .7 + Math.random() ** 3 * 3.2, p: Math.random() * 6 })); let was = 0;
  (function fall(t) { requestAnimationFrame(fall); if (t - was < 32) return; const d = Math.min(.1, (t - was) / 1000); was = t; x.clearRect(0, 0, 960, 540); x.fillStyle = '#ebf2ff';
    for (const f of F) { f.y += d * (14 + f.r * 14); f.x += Math.sin(t / 1600 + f.p) * d * 9; if (f.y > 545) { f.y = -5; f.x = Math.random() * 960; } x.globalAlpha = .3 + .14 * f.r; x.beginPath(); x.arc(f.x, f.y, f.r, 0, 7); x.fill(); } })(0);

  // --- керування, як і було ---
  addEventListener('pointerdown', audio, true); addEventListener('keydown', audio, true);
  addEventListener('keydown', e => {
    const k = e.key; if (e.repeat) return;
    if (k === ' ') { e.preventDefault(); say(); } else if (['ArrowRight', 'PageDown', 'Enter', 'ArrowDown'].includes(k)) { e.preventDefault(); go(cur + 1); } else if (['ArrowLeft', 'PageUp', 'Backspace', 'ArrowUp'].includes(k)) { e.preventDefault(); go(cur - 1); }
    else if (k === 'Home') go(0); else if (k === 'End') go(STEPS.length - 1); else if (/^[aAфФ]$/.test(k)) say(); else if (/^[mMьЬ]$/.test(k)) { S.muted = !S.muted; music(talk ? .08 : .32, .3); }
    else if (/^[fFаА]$/.test(k)) document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
  });
  let p0 = null; addEventListener('pointerdown', e => { p0 = { x: e.clientX, y: e.clientY, b: e.button }; });
  addEventListener('pointerup', e => { if (!p0 || p0.b !== 0) { p0 = null; return; } const dx = e.clientX - p0.x, dy = e.clientY - p0.y; p0 = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(cur + (dx < 0 ? 1 : -1)); else if (Math.abs(dx) < 15 && Math.abs(dy) < 15) go(cur + 1); });
  addEventListener('contextmenu', e => { e.preventDefault(); go(cur - 1); }); addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  let mt; addEventListener('mousemove', () => { document.body.classList.add('mouse'); clearTimeout(mt); mt = setTimeout(() => document.body.classList.remove('mouse'), 2500); });
  window.DID = { go, V, get cur() { return cur; }, STEPS };
  const h = +location.hash.slice(1) || 0; pic.src = `did/${STEPS[h] ? h : 0}.jpg`; go(STEPS[h] ? h : 0);
})();
