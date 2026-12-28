/* Гонка крику: у кожного гостя своя смуга, машина їде від гучності голосу */
IG.game({
  id: 'gonka', name: 'Гонка крику', min: 1, startLabel: 'Старт',
  theme: { bg: '#07021a', ink: '#fff', btn: '#ff3bd4', bi: '#fff', acc: '#00e5ff', font: 'Inter', css: `
.b{border-radius:999px;text-transform:uppercase;background:linear-gradient(180deg,#ff5adc,#c828c8 50%,#6e3cff);box-shadow:inset 0 3px 0 #fff9,inset 0 -6px 14px #28005a73,0 0 30px #ff3bd499;letter-spacing:.02em}.b2{border-radius:999px}`,
    pcss: `body{background:linear-gradient(#07021a,#1d0640 55%,#4a0d55)}.tt,h1{text-transform:uppercase;text-shadow:-3px 0 #00e5ff,3px 0 #ff3bd4}input{border-radius:22px;border-color:#00e5ff;background:#120a2e;color:#fff}.mic{border-radius:40px;border-color:#00e5ff;box-shadow:0 0 30px #00e5ff66}.mic i{background:linear-gradient(0deg,#6e3cff,#ff3bd4 60%,#ffd23f)}` },
  join: { mic: true, go: 'Поїхали' },
  settings: [
    { k: 'left', t: 'txt', l: 'Напис на лівому білборді', d: 'КРИЧИ ГУЧНІШЕ', max: 32 }, { k: 'mid', t: 'txt', l: 'Вивіска посередині', d: 'ІГРОТЕКА', max: 16 }, { k: 'right', t: 'txt', l: 'Голограма праворуч', d: 'СЬОГОДНІ МОЖНА ВСЕ', max: 32 },
    { k: 'len', t: 'num', l: 'Скільки секунд кричати до фінішу (приблизно)', d: 30, min: 10, max: 120 }, { k: 'max', t: 'num', l: 'Найдовший заїзд, секунд', d: 60, min: 15, max: 300 }, { k: 'easy', t: 'bool', l: 'Легкий режим: тихі їдуть майже нарівні', d: false }, { k: 'best', t: 'num', l: 'Скільки найкращих беремо у фінальний заїзд', d: 6, min: 2, max: 30 }
  ],
  make(H) {
    const D = IG.D, X = IG.sfx, PAL = ['#ff3bd4', '#00e5ff', '#ffd23f', '#7dff6a', '#8a6bff', '#ff7a3d'], im = new Image(); im.src = 'games/gonka.jpg';
    const T0 = 372, T1 = 1010, X0 = 250, X1 = 1770; let R = [], order = [], hall = 0, sprites = {}, fin = 0, rain = [...Array(90)].map(() => [Math.random() * 1920, Math.random() * 1080, .6 + Math.random()]);
    const glitch = (c, t, x, y, s, o = {}) => { D.text(c, t, x - s * .035, y, s, '#00e5ff', 'Inter', o); D.text(c, t, x + s * .035, y, s, '#ff3bd4', 'Inter', o); D.text(c, t, x, y, s, '#fff', 'Inter', o); };
    // Машина малюється один раз на колір, далі лише копіюється: сто машин не гальмують
    const car = col => sprites[col] || (sprites[col] = (() => { const k = document.createElement('canvas'); k.width = 640; k.height = 260; const g = k.getContext('2d'); g.translate(320, 145); g.scale(2, 2); g.shadowColor = col; g.shadowBlur = 14; const b = new Path2D('M-118 20L-112 -6L-70 -14L-30 -44L46 -46L86 -18L128 -10L134 12L118 26L-104 28Z'); g.fillStyle = '#120a24'; g.fill(b); g.strokeStyle = col; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(b); g.shadowBlur = 0; g.globalAlpha = .4; g.fillStyle = col; g.fill(new Path2D('M-24 -38L40 -40L70 -18L-50 -16Z')); g.globalAlpha = 1; D.line(g, [-110, 8, 126, 2], col, 3); D.line(g, [128, -6, 146, -4], '#fff', 6); D.line(g, [-118, -2, -128, -2], '#ff3355', 7); return k; })());
    const drawCar = (c, p, x, y, h, spin) => { const k = h / 100, s = car(p.color); c.drawImage(s, x - 160 * k, y - 72 * k, 320 * k, 130 * k); for (const w of [-66, 76]) { D.dot(c, x + w * k, y + 28 * k, 20 * k, '#07021a', p.color, Math.max(1, 5 * k)); const a = spin || 0; D.line(c, [x + w * k - Math.cos(a) * 12 * k, y + 28 * k - Math.sin(a) * 12 * k, x + w * k + Math.cos(a) * 12 * k, y + 28 * k + Math.sin(a) * 12 * k], '#fff', Math.max(1, 3 * k)); } };
    const glass = (c, x, y, w, h, r = 34) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(60,24,110,.86)'); g.addColorStop(1, 'rgba(16,6,38,.88)'); D.box(c, x, y, w, h, r, g); const q = c.createConicGradient(3.4, x + w / 2, y + h / 2);[['#ff3bd4', 0], ['#ffffff22', .16], ['#00e5ff', .33], ['#ffffff22', .5], ['#8a6bff', .66], ['#ffffff22', .83], ['#ff3bd4', 1]].forEach(([a, b]) => q.addColorStop(b, a)); D.box(c, x, y, w, h, r, null, q, 3); };
    const start = who => { R = who; R.forEach(p => { p.d = 0; p.v = 0; p.lv = 0; p.pk = 0; p.done = 0; p.trail = 0; p.passed = 0; p.rank = 0; }); order = R.slice(); fin = 0; hall = 0; H.list().filter(p => !R.includes(p)).forEach(p => H.to(p, { t: 'msg', h: 'Цей заїзд без тебе', p: 'Підтримай когось голосом!' })); H.set('count'); count(3); };
    const count = n => { cd = n; if (!n) { X.go(); H.set('race', [{ id: 'stop', l: 'Фініш зараз', main: 1 }]); H.timer(H.S.max, end); R.forEach(p => H.to(p, { t: 'mic', h: 'Кричи!', p: 'Чим гучніше, тим швидше їде твоя машина.' })); return; } X.tock(); R.forEach(p => H.to(p, { t: 'msg', big: n, h: 'Набирай повітря…', buzz: 40 })); H.after(1000, () => count(n - 1)); }; let cd = 0;
    const end = () => { if (H.phase !== 'race') return; H.stopTimer(); order = R.slice().sort((a, b) => (b.done ? 1e6 - b.done : b.d) - (a.done ? 1e6 - a.done : a.d)); H.set('fin', [{ id: 'again', l: 'Ще заїзд', main: 1 }, ...(R.length > 2 ? [{ id: 'best', l: `Фінал: ${Math.min(H.S.best, R.length - 1)} найкращих` }] : [])]); X.fan(); order.forEach((p, i) => { p.score += Math.max(0, 10 - i); H.to(p, { t: 'msg', big: i + 1, h: i ? 'місце з ' + R.length : 'Ти переміг!', p: `Твій пік гучності: ${Math.round(p.pk * 100)}. Обігнав за гонку: ${p.passed}.`, buzz: i ? 60 : [80, 60, 80, 60, 200] }); }); };
    const boards = c => { if (im.complete && im.width) { c.drawImage(im, 0, 0, 1920, 1080); c.drawImage(im, 860, 130, 104, 320, 1066, 130, 104, 320); c.drawImage(im, 860, 280, 124, 70, 696, 280, 124, 70); } else D.fill(c, '#07021a'); };
    return {
      async init() { await im.decode().catch(() => {}); },
      bg(c) { boards(c); const S = H.S; c.save(); c.shadowBlur = 22; const sign = (t, x, y, w, h, s, col) => { D.box(c, x - w / 2, y - h / 2, w, h, 12, 'rgba(10,3,30,.9)', col, 5); c.shadowColor = col; const ws = t.toUpperCase().split(' '), two = h > 200 && ws.length > 1, m = Math.ceil(ws.length / 2); if (two) { D.text(c, ws.slice(0, m).join(' '), x, y - s * .58, s, col, 'Inter', { max: w - 50 }); D.text(c, ws.slice(m).join(' '), x, y + s * .58, s, col, 'Inter', { max: w - 50 }); } else D.text(c, ws.join(' '), x, y, s, col, 'Inter', { max: w - 40 }); c.shadowColor = 'transparent'; }; H._sign = sign; c.restore(); },
      lobbyControls: () => [{ id: 'start', l: 'Старт', main: 1 }],
      join(p, fresh) { if (fresh && !/^#/.test(p.color)) p.color = PAL[0]; if (fresh) p.color = PAL[p.i % 6]; if (H.phase === 'race' || H.phase === 'count') { if (!R.includes(p)) H.to(p, { t: 'msg', h: 'Заїзд уже триває', p: 'Поїдеш у наступному.' }); } },
      leave(p) { R = R.filter(q => q !== p); order = order.filter(q => q !== p); },
      press(id) { if (id === 'start' || id === 'again') start(H.list()); if (id === 'best') start(order.slice(0, Math.min(H.S.best, order.length - 1))); if (id === 'stop') end(); },
      fast(p, m) { if (m.v != null) { p.lv = Math.max(0, Math.min(1, m.v)); p.pk = Math.max(p.pk || 0, p.lv); } },
      tick(dt) {
        if (H.phase !== 'race' || !R.length) return; let s = 0;
        for (const p of R) { s += p.lv; if (p.done) continue; const a = H.S.easy ? .55 + .45 * p.lv : Math.pow(p.lv, 1.3); p.v = H.ease(p.v, a, dt, 5); p.d += p.v * dt / (H.S.len * .72); if (p.d >= 1) { p.d = 1; p.done = H.clock - H.t0; if (!fin++) { X.bell(); H.toast(`${p.name} на фініші!`); } H.to(p, { t: 'msg', big: fin, h: 'Фініш!', p: 'Ти проїхав усю трасу.' }); } }
        hall = H.ease(hall, s / R.length, dt, 4); const o = R.slice().sort((a, b) => (b.done ? 2000 - b.done : b.d) - (a.done ? 2000 - a.done : a.d)); o.forEach((p, i) => { if (p.rank && i < p.rank - 1) p.passed += p.rank - 1 - i; p.rank = i + 1; }); order = o;
        this.it = (this.it || 0) + dt; if (this.it > 1.5) { this.it = 0; if (R.length < 80) R.forEach(p => !p.done && !p.bot && net(p)); } if (fin >= R.length) end(); else if (fin >= 3 && !this.last) this.last = 1;
      },
      draw(c, t) {
        const S = H.S, ph = H.phase; if (ph === 'fin') c.drawImage(im, 0, 0, 1920, 1080); else { H._sign(S.left, 330, 185, 510, 262, 88, '#ff3bd4'); if (ph !== 'lobby') H._sign(S.mid, 960, 84, 430, 100, 62, '#ffd23f'); c.globalAlpha = .75 + .2 * Math.sin(t * 3); H._sign(S.right, 1610, 185, 500, 262, 88, '#00e5ff'); c.globalAlpha = 1; }
        c.strokeStyle = 'rgba(150,200,255,.22)'; c.lineWidth = 2; c.beginPath(); for (const r of rain) { const y = (r[1] + t * 900 * r[2]) % 1140 - 40; c.moveTo(r[0], y); c.lineTo(r[0] - 6, y + 34); } c.stroke();
        if (ph === 'lobby') {
          glitch(c, 'ГОНКА', 470, 450, 190, { max: 780 }); glitch(c, 'КРИКУ', 470, 620, 190, { max: 780 }); D.text(c, 'Скануй код, дозволь мікрофон і кричи.', 95, 770, 36, '#fff', 'Inter', { a: 'left', w: 700 }); D.text(c, 'Чим гучніше ти, тим швидша машина.', 95, 820, 36, '#fff', 'Inter', { a: 'left', w: 700 });
          glass(c, 930, 270, 470, 560); H.qr(c, 965, 305, 400, '#16053a', '#fff'); D.text(c, 'СКАНУЙ І ГРАЙ', 1165, 765, 44, '#fff');
          glass(c, 1440, 340, 420, 490); const L = H.list(); D.text(c, IG.plural(L.length, 'гонщик', 'гонщики', 'гонщиків'), 1560, 398, 34, '#fff', 'Inter', { a: 'left', w: 700 }); D.text(c, L.length, 1540, 394, 60, '#ffd23f', 'Inter', { a: 'right' });
          const sh = L.slice(-6).reverse(); sh.forEach((p, i) => { drawCar(c, p, 1520, 466 + i * 62, 46, 0); D.text(c, p.name, 1605, 466 + i * 62, 32, '#fff', 'Inter', { a: 'left', max: 235, w: 800 }); });
        } else if (ph === 'fin') {
          c.fillStyle = 'rgba(7,2,26,.55)'; c.fillRect(0, 0, 1920, 1080); glitch(c, 'ФІНІШ', 960, 130, 150);
          [[0, 960, 520, 250], [1, 480, 620, 190], [2, 1440, 660, 170]].forEach(([i, x, y, h]) => { const p = order[i]; if (!p) return; const a = Math.min(1, Math.max(0, H.since() * 1.2 - i * .3)); D.glow(c, x, y, h * 1.6, p.color, .35 * a); c.fillStyle = p.color; c.globalAlpha = .55; c.fillRect(0, y + h * .3, (x) * a, 6); c.globalAlpha = 1; drawCar(c, p, x * a + (a - 1) * 300, y, h, 0); D.text(c, i + 1, x - (i ? 0 : 0), y - h * .75, i ? 90 : 130, '#ffd23f'); D.text(c, p.name, x, y + h * .72, i ? 54 : 78, '#fff', 'Inter', { max: 460 }); });
          D.text(c, order.slice(3, 9).map((p, i) => `${i + 4}. ${p.name}`).join('    ') + (order.length > 9 ? `    і ще ${order.length - 9}` : ''), 960, 880, 38, '#fff', 'Inter', { w: 700, max: 1760 });
        } else {
          const n = R.length || 1, lh = (T1 - T0) / n, h = Math.min(120, lh * .8), fs = Math.min(44, lh * .5); c.fillStyle = 'rgba(7,2,26,.72)'; c.fillRect(0, T0 - 8, 1920, T1 - T0 + 16);
          R.forEach((p, i) => { const y = T0 + lh * (i + .5), x = X0 + (X1 - X0) * p.d; if (n < 60 || i % 5 === 0) { c.fillStyle = 'rgba(120,150,255,.28)'; c.fillRect(0, T0 + lh * i, 1920, 1.5); } const g = c.createLinearGradient(Math.max(0, x - 900), 0, x, 0); g.addColorStop(0, 'transparent'); g.addColorStop(1, p.color); c.globalAlpha = .35 + .6 * p.lv; c.fillStyle = g; c.fillRect(Math.max(0, x - 900), y - h * .07, Math.min(900, x) - h, h * .16); c.globalAlpha = 1; drawCar(c, p, x, y + (p.lv > .05 ? Math.sin(t * 40 + i) * h * .014 : 0), h, p.d * 260); if (fs > 5) { if (x > 700) D.text(c, p.name, x - h * 1.75, y, fs, '#fff', 'Inter', { a: 'right', w: 800 }); else D.text(c, p.name, x + h * 1.6, y, fs, '#fff', 'Inter', { a: 'left', w: 800 }); } if (n <= 30) D.text(c, i + 1, 40, y, fs * .8, p.color); });
          c.fillStyle = '#fff'; for (let y = T0, q = 0; y < T1; y += 22, q++) c.fillRect(X1 + 100 + (q % 2) * 22, y, 22, 22); c.shadowColor = '#ff3bd4'; c.shadowBlur = 24; D.line(c, [X1 + 90, T0, X1 + 90, T1], '#ff3bd4', 6); c.shadowBlur = 0;
          if (ph === 'race') { glitch(c, 'КРИЧИ!', 960, 232, 140 + hall * 40); D.text(c, Math.ceil(H.left), 1265, 86, 76, '#fff'); D.box(c, 560, 318, 800, 26, 13, 'rgba(255,255,255,.14)'); const g = c.createLinearGradient(560, 0, 1360, 0); g.addColorStop(0, '#8a6bff'); g.addColorStop(.6, '#ff3bd4'); g.addColorStop(1, '#ffd23f'); D.box(c, 560, 318, 26 + 774 * hall, 26, 13, g); }
          else { c.fillStyle = 'rgba(7,2,26,.6)'; c.fillRect(0, 0, 1920, 1080); glitch(c, cd || 'КРИЧИ!', 960, 560, cd ? 620 - (H.clock % 1) * 60 : 300); D.text(c, 'Набирайте повітря…', 960, 960, 56, '#fff', 'Inter', { w: 700 }); }
        }
      }
    };
    function net(p) { H.info && H.info(p, `${p.rank} місце з ${R.length}`); }
  }
});
