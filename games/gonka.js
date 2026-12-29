/* Гонка крику: у кожного гостя своя смуга, машина їде від гучності голосу */
IG.game({
  id: 'gonka', name: 'Гонка крику', min: 1, startLabel: 'Старт',
  theme: { bg: '#07021a', ink: '#fff', btn: '#ff3bd4', bi: '#fff', acc: '#00e5ff', font: 'Inter', css: `
.b{border-radius:999px;text-transform:uppercase;background:linear-gradient(180deg,#ff5adc,#c828c8 50%,#6e3cff);box-shadow:inset 0 3px 0 #fff9,inset 0 -6px 14px #28005a73,0 0 30px #ff3bd499;letter-spacing:.02em}.b2{border-radius:999px;background:linear-gradient(#3c186ee6,#14082ce6);box-shadow:inset 0 0 0 2px #8a6bff99}#bar{bottom:150px}[data-phase=lobby] #bar{left:1290px;right:70px;bottom:62px;padding:0}[data-phase=lobby] #bar .b{width:100%;height:150px;font-size:68px}[data-phase=fin] #bar{left:1540px;right:40px;bottom:70px;padding:0}[data-phase=fin] #bar button{width:100%}`,
    pcss: `body{background:linear-gradient(#07021a,#1d0640 55%,#4a0d55)}.tt,h1{text-transform:uppercase;text-shadow:-3px 0 #00e5ff,3px 0 #ff3bd4}input{border-radius:22px;border-color:#00e5ff;background:#120a2e;color:#fff}.mic{border-radius:40px;border-color:#00e5ff;box-shadow:0 0 30px #00e5ff66}.mic i{background:linear-gradient(0deg,#6e3cff,#ff3bd4 60%,#ffd23f)}` },
  join: { mic: true, go: 'Поїхали' },
  settings: [
    { k: 'left', t: 'txt', l: 'Напис на лівому білборді', d: 'ГУЧНІШЕ', max: 32 }, { k: 'mid', t: 'txt', l: 'Вивіска посередині', d: '24/7', max: 16 }, { k: 'right', t: 'txt', l: 'Голограма праворуч', d: 'КРИК', max: 32 },
    { k: 'len', t: 'num', l: 'Скільки секунд кричати до фінішу (приблизно)', d: 30, min: 10, max: 120 }, { k: 'max', t: 'num', l: 'Найдовший заїзд, секунд', d: 60, min: 15, max: 300 }, { k: 'easy', t: 'bool', l: 'Легкий режим: тихі їдуть майже нарівні', d: false }, { k: 'best', t: 'num', l: 'Скільки найкращих беремо у фінальний заїзд', d: 6, min: 2, max: 30 }
  ],
  make(H) {
    const D = IG.D, X = IG.sfx, PAL = ['#ff3bd4', '#00e5ff', '#ffd23f', '#7dff6a', '#8a6bff', '#ff7a3d'];
    const T0 = 217, T1 = 940, X0 = 150, FX = 1762; let R = [], order = [], lanes = [], hall = 0, sprites = {}, fin = 0, tag = null, snap = null, blur = null, run = 0, seen = '', rain = [...Array(90)].map(() => [Math.random() * 1920, Math.random() * 1080, .6 + Math.random()]);
    const glitch = (c, t, x, y, s, o = {}) => { c.save(); c.shadowColor = '#ff3bd4'; c.shadowBlur = 36; D.text(c, t, x, y, s, '#ff3bd4', 'Inter', o); c.restore(); D.text(c, t, x - s * .06, y, s, '#00e5ff', 'Inter', o); D.text(c, t, x + s * .06, y, s, '#ff3bd4', 'Inter', o); D.text(c, t, x, y, s, '#fff', 'Inter', o); };
    const neon = (c, col, b, fn) => { c.save(); c.shadowColor = col; c.shadowBlur = b; fn(); fn(); c.restore(); };
    // Машина малюється один раз на колір, далі лише копіюється: двісті машин не гальмують
    const car = col => sprites[col] || (sprites[col] = (() => {
      const k = document.createElement('canvas'); k.width = 760; k.height = 340; const g = k.getContext('2d'); g.translate(380, 180); g.scale(2, 2); g.lineJoin = g.lineCap = 'round';
      g.save(); g.scale(1, .16); D.glow(g, 0, 250, 165, col, .75); g.restore();
      const b = new Path2D('M-118 20L-112 -6L-70 -14L-30 -44L46 -46L86 -18L128 -10L134 12L118 26L-104 28Z'); g.fillStyle = '#120a24'; g.fill(b);
      g.globalAlpha = .38; g.fillStyle = col; g.fill(new Path2D('M-24 -38L40 -40L70 -18L-50 -16Z')); g.globalAlpha = 1;
      neon(g, col, 22, () => { g.strokeStyle = col; g.lineWidth = 4; g.stroke(b); D.line(g, [-110, 8, 126, 2], col, 3); });
      for (const x of [-66, 76]) neon(g, col, 14, () => { g.beginPath(); g.ellipse(x, 28, 26, 10, 0, 0, 7); g.fillStyle = '#05030f'; g.fill(); g.strokeStyle = col; g.lineWidth = 3; g.stroke(); });
      neon(g, '#fff', 14, () => D.line(g, [128, -6, 146, -4], '#fff', 5)); neon(g, '#ff3355', 14, () => D.line(g, [-118, -2, -128, -2], '#ff3355', 6)); return k;
    })());
    // k: масштаб відносно ескізу, де машина 260 точок завдовжки; num: номер на дверях
    const drawCar = (c, p, x, y, k, num) => { c.save(); c.translate(x, y); c.transform(1, 0, -.1, 1, 0, 0); c.drawImage(car(p.color), -190 * k, -90 * k, 380 * k, 170 * k); if (num && k > .3) D.text(c, String(num).padStart(2, '0'), -40 * k, -6 * k, 26 * k, p.color); c.restore(); };
    const glass = (c, x, y, w, h, r = 34) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(60,24,110,.86)'); g.addColorStop(1, 'rgba(16,6,38,.88)'); D.box(c, x, y, w, h, r, g); const q = c.createConicGradient(3.4, x + w / 2, y + h / 2);[['#ff3bd4', 0], ['#ffffff22', .16], ['#00e5ff', .33], ['#ffffff22', .5], ['#8a6bff', .66], ['#ffffff22', .83], ['#ff3bd4', 1]].forEach(([a, b]) => q.addColorStop(b, a)); D.box(c, x, y, w, h, r, null, q, 3); };
    const MINI = new Path2D('M-13 3L-12 -1L-6 -2L-2 -5L6 -5L9 -2L13 -1L13 3Z');
    const pill = (c, x, y, w, h) => glass(c, x, y, w, h, h / 2);
    const carK = bh => Math.min(.95, bh / 95), laneH = () => (T1 - T0) / (R.length || 1);
    const start = who => { R = who; R.forEach((p, i) => { p.d = 0; p.v = 0; p.lv = 0; p.pk = 0; p.done = 0; p.passed = 0; p.rank = i + 1; p.ln = i; }); order = R.slice(); lanes = R.slice(); fin = 0; hall = 0; tag = snap = null; H.list().filter(p => !R.includes(p)).forEach(p => H.to(p, { t: 'msg', h: 'Цей заїзд без тебе', p: 'Підтримай когось голосом!' })); H.set('count'); count(3); };
    const count = n => { cd = n; if (!n) { X.go(); H.set('race', [{ id: 'stop', l: 'Фініш зараз', main: 1 }]); H.timer(H.S.max, end); R.forEach(p => H.to(p, { t: 'mic', h: 'Кричи!', p: 'Чим гучніше, тим швидше їде твоя машина.' })); return; } X.tock(); R.forEach(p => H.to(p, { t: 'msg', big: n, h: 'Набирай повітря…', buzz: 40 })); H.after(1000, () => count(n - 1)); }; let cd = 0;
    const end = () => { if (H.phase !== 'race') return; H.stopTimer(); order = R.slice().sort((a, b) => (b.done ? 1e6 - b.done : b.d) - (a.done ? 1e6 - a.done : a.d)); H.set('fin', [{ id: 'again', l: 'Ще заїзд', main: 1 }, ...(R.length > 2 ? [{ id: 'best', l: `Фінал: ${Math.min(H.S.best, R.length - 1)} найкращих` }] : [])]); X.fan(); order.forEach((p, i) => { p.score += Math.max(0, 10 - i); H.to(p, { t: 'msg', big: i + 1, h: i ? 'місце з ' + R.length : 'Ти переміг!', p: `Твій пік гучності: ${Math.round(p.pk * 100)}. Обігнав за гонку: ${p.passed}.`, buzz: i ? 60 : [80, 60, 80, 60, 200] }); }); };
    // Нічне місто над трасою
    const skyline = (c, rnd) => {
      const g = c.createLinearGradient(0, 0, 0, 1080); g.addColorStop(0, '#07021a'); g.addColorStop(.55, '#2a0846'); g.addColorStop(1, '#5a0f5e'); D.fill(c, g);
      for (const [yb, lo, hi, col, win] of [[200, 60, 170, '#1c0b3a', 0], [216, 40, 130, '#120728', 1]]) for (let x = -20; x < 1940;) {
        const w = 60 + rnd() * 110, h = lo + rnd() * (hi - lo); c.fillStyle = col; c.fillRect(x, yb - h, w, h);
        if (win) for (let y = yb - h + 14; y < yb - 10; y += 16) for (let q = x + 8; q < x + w - 8; q += 12) if (rnd() < .22) { c.globalAlpha = .35 + rnd() * .5; c.fillStyle = ['#ffd36e', '#00e5ff', '#ff4fd8'][Math.floor(rnd() * 3)]; c.fillRect(q, y, 6, 8); c.globalAlpha = 1; }
        if (rnd() < .25) { c.fillStyle = col; c.fillRect(x + w / 2 - 1, yb - h - 40, 2, 40); neon(c, '#ff3355', 12, () => D.dot(c, x + w / 2, yb - h - 40, 3, '#ff3355')); } x += w + 4;
      }
    };
    // Лобі: одна сцена. Місто світиться за трасою, QR стоїть білбордом, мокра дорога все це віддзеркалює
    const RY = 690, QX = 1290, QY = 84, QW = 560, night = (c, qr) => {
      const rnd = D.rnd(11), g = c.createLinearGradient(0, 0, 0, RY); g.addColorStop(0, '#0a0326'); g.addColorStop(.45, '#3a0a5e'); g.addColorStop(.8, '#a3137f'); g.addColorStop(1, '#ff5a9e'); c.fillStyle = g; c.fillRect(0, 0, 1920, RY);
      D.glow(c, 640, RY, 760, '#ff8ac0', .5);
      for (const [lo, hi, top, bot, w0, lit] of [[150, 330, '#5b1277', '#c0258f', 90, 0], [90, 260, '#2b0a4d', '#6b1277', 80, .1], [40, 170, '#12052c', '#220944', 100, .3]]) for (let x = -30; x < 1940;) {
        const w = w0 + rnd() * 90, h = lo + rnd() * (hi - lo), y = RY - h, f = c.createLinearGradient(0, y, 0, RY); f.addColorStop(0, top); f.addColorStop(1, bot); c.fillStyle = f; c.fillRect(x, y, w, h); if (rnd() < .4) c.fillRect(x + w * .3, y - 26, w * .4, 28); if (rnd() < .3) c.fillRect(x + w / 2 - 2, y - 80, 4, 80);
        if (lit) for (let q = y + 16; q < RY - 14; q += 22) { const on = rnd() < .5; for (let k = x + 12; k < x + w - 16; k += 18) if (on && rnd() < lit * 1.9) { c.globalAlpha = .55 + rnd() * .45; c.fillStyle = rnd() < .6 ? '#ffd98a' : rnd() < .5 ? '#6ff0ff' : '#ff8ae0'; c.fillRect(k, q, 9, 11); } c.globalAlpha = 1; } x += w + 3;
      }
      const m = document.createElement('canvas'); m.width = 480; m.height = 60; m.getContext('2d').drawImage(c.canvas, 0, RY - 480, 1920, 480, 0, 0, 480, 60);
      c.fillStyle = '#0b0420'; c.fillRect(0, RY, 1920, 1080 - RY); c.save(); c.beginPath(); c.rect(0, RY, 1920, 1080 - RY); c.clip(); c.globalAlpha = .5; c.translate(0, RY + 390); c.scale(1, -1); c.drawImage(m, 0, 0, 1920, 390); c.restore();
      const d = c.createLinearGradient(0, RY, 0, 1080); d.addColorStop(0, 'rgba(11,4,32,.25)'); d.addColorStop(.75, 'rgba(11,4,32,.93)'); c.fillStyle = d; c.fillRect(0, RY, 1920, 390);
      neon(c, '#ff3bd4', 24, () => { c.fillStyle = '#ff9be8'; c.fillRect(0, RY - 3, 1920, 6); });
      if (qr) {
        const cy = '#00e5ff'; c.fillStyle = '#0a0320'; for (const x of [QX + 90, QX + QW - 116]) c.fillRect(x, QY + QW, 26, RY - QY - QW + 10); D.glow(c, QX + QW / 2, QY + QW / 2, 620, cy, .32);
        neon(c, cy, 46, () => D.box(c, QX, QY, QW, QW, 30, '#fff', cy, 9));
        const v = c.createLinearGradient(0, RY, 0, RY + 260); v.addColorStop(0, 'rgba(0,229,255,.34)'); v.addColorStop(1, 'rgba(0,229,255,0)'); c.fillStyle = v; D.poly(c, [QX + 30, RY + 4, QX + QW - 30, RY + 4, QX + QW + 70, RY + 260, QX - 70, RY + 260], v);
      }
    };
    // Машини стають рядами й самі меншають, щоб умістились усі
    const grid = (c, L, W, t) => {
      const n = L.length, HH = 340; let k = 1.25, cols = 1, rows = 1; for (; k > .1; k *= .96) { cols = Math.max(1, Math.floor(W / (300 * k))); rows = Math.ceil(n / cols); if (rows * (k > .34 ? 128 * k + 34 : 105 * k) <= HH) break; }
      const cw = W / cols, rh = Math.min(HH / rows, k > .34 ? 170 * k + 34 : 130 * k), y0 = 716 + (HH - rows * rh) / 2;
      L.forEach((p, i) => { p.inn = Math.min(1, (p.inn || 0) + .025); const e = 1 - Math.pow(1 - p.inn, 3), x = 70 + cw * (i % cols + .5) - (1 - e) * 1500, y = y0 + rh * ((i / cols | 0) + .5) - (k > .34 ? 12 : 0); drawCar(c, p, x, y + Math.sin(t * 22 + i) * k * 1.2, k, 0); if (k > .34) D.text(c, p.name, x, y + 58 * k + 18, Math.min(34, 20 + 14 * k), '#fff', 'Inter', { w: 800, max: cw - 14 }); });
    };
    const DEF = { left: 'ГУЧНІШЕ', mid: '24/7', right: 'КРИК' }, tube = (c, t, x, y, s, col, max) => neon(c, col, 20, () => D.text(c, t, x, y, s, 'rgba(0,0,0,0)', 'Inter', { s: col, lw: 3, max }));
    // Поки напис стандартний, це вивіска серед будинків. Свій напис дістає цілий білборд
    const sign = (c, k, free, box, col) => {
      const t = String(H.S[k] || '').toUpperCase().trim(); if (!t) return; if (t === DEF[k]) return tube(c, t, ...free, col); const [x, y, w, h] = box;
      neon(c, col, 18, () => D.box(c, x, y, w, h, 8, '#12062a', col, 3)); D.text(c, t, x + w / 2, y + h / 2 + 2, 44, '#fff', 'Inter', { max: w - 36 }); tube(c, t, x + w / 2, y + h / 2 + 2, 44, col, w - 36);
    };
    const track = c => {
      skyline(c, D.rnd(5)); sign(c, 'left', [420, 128, 42], [70, 122, 600, 72], '#00e5ff'); sign(c, 'mid', [1180, 138, 44], [740, 126, 440, 66], '#ff3bd4'); sign(c, 'right', [1420, 138, 44], [1250, 122, 430, 72], '#ffd23f');
      c.fillStyle = '#0b0618'; c.fillRect(0, T0, 1920, T1 - T0); c.fillStyle = '#05030f'; c.fillRect(0, T1, 1920, 140); const bh = laneH(), n = R.length;
      if (bh < 12) { c.fillStyle = '#2a1d5599'; for (let i = 1; i < n; i++) if (bh > 5 || i % 10 === 0) c.fillRect(56, T0 + bh * i, 1864, 1); }
      const s = Math.max(12, Math.min(26, bh * .42)); for (let i = 0; i < n; i++) if (bh >= 15 || (i + 1) % 10 === 0 || !i) D.text(c, i + 1, 30, T0 + bh * (i + .5), s, '#8fb9c4');
      neon(c, '#ff3bd4', 16, () => { c.fillStyle = '#ff3bd4'; c.fillRect(0, T0 - 2, 1920, 3); }); neon(c, '#00e5ff', 16, () => { c.fillStyle = '#00e5ff'; c.fillRect(0, T1, 1920, 5); });
      neon(c, '#ffd23f', 18, () => { c.fillStyle = '#ffd23f'; c.fillRect(FX, T0, 5, T1 - T0); }); tube(c, 'ФІНІШ', FX + 2, 196, 26, '#ffd23f');
    };
    const wet = (c, t) => { c.strokeStyle = 'rgba(190,233,255,.2)'; c.lineWidth = 1.5; c.beginPath(); for (const r of rain) { const y = (r[1] + t * 900 * r[2]) % 1140 - 40; c.moveTo(r[0], y); c.lineTo(r[0] - 8, y + 26); } c.stroke(); };
    return {
      bg(c) {
        const ph = H.phase; if (ph === 'race') return track(c); if (ph !== 'fin') return night(c, ph === 'lobby');
        if (!blur) { const a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = 1920; a.height = 1080; night(a.getContext('2d')); b.width = 160; b.height = 90; b.getContext('2d').drawImage(a, 0, 0, 160, 90); blur = b; }
        c.imageSmoothingQuality = 'high'; c.drawImage(blur, 0, 0, 1920, 1080); c.fillStyle = 'rgba(7,2,26,.42)'; c.fillRect(0, 0, 1920, 1080);
      },
      lobbyControls: () => H.n() ? [{ id: 'start', l: 'Старт', main: 1 }] : [],
      join(p, fresh) { if (H.phase === 'lobby') H.controls(this.lobbyControls()); if (fresh && !/^#/.test(p.color)) p.color = PAL[0]; if (fresh) p.color = PAL[p.i % 6]; if (H.phase === 'race' || H.phase === 'count') { if (!R.includes(p)) H.to(p, { t: 'msg', h: 'Заїзд уже триває', p: 'Поїдеш у наступному.' }); } },
      leave(p) { R = R.filter(q => q !== p); order = order.filter(q => q !== p); lanes = lanes.filter(q => q !== p); if (H.phase === 'lobby') H.controls(this.lobbyControls()); if (H.phase === 'race') H.redraw(); },
      press(id) { if (id === 'start' || id === 'again') start(H.list()); if (id === 'best') start(order.slice(0, Math.min(H.S.best, order.length - 1))); if (id === 'stop') end(); },
      fast(p, m) { if (m.v != null) { p.lv = Math.max(0, Math.min(1, m.v)); p.pk = Math.max(p.pk || 0, p.lv); } },
      tick(dt) {
        if (H.phase !== 'race' || !R.length) return; let s = 0;
        for (const p of R) { s += p.lv; if (p.done) continue; const a = H.S.easy ? .55 + .45 * p.lv : Math.pow(p.lv, 1.3); p.v = H.ease(p.v, a, dt, 5); p.d += p.v * dt / (H.S.len * .72); if (p.d >= 1) { p.d = 1; p.done = H.clock - H.t0; if (!fin++) { X.bell(); H.toast(`${p.name} на фініші!`); } H.to(p, { t: 'msg', big: fin, h: 'Фініш!', p: 'Ти проїхав усю трасу.' }); } }
        hall = H.ease(hall, s / R.length, dt, 4); const o = R.slice().sort((a, b) => (b.done ? 2000 - b.done : b.d) - (a.done ? 2000 - a.done : a.d)); o.forEach((p, i) => { if (p.rank && i < p.rank - 1) p.passed += p.rank - 1 - i; p.rank = i + 1; }); order = o;
        // Хто вирвався вперед, той переїжджає смугою вище. Дрібну різницю не рахуємо, щоб машини не тремтіли
        for (let i = 1; i < lanes.length; i++) for (let j = i; j && !lanes[j - 1].done && lanes[j].d > lanes[j - 1].d + .012; j--) [lanes[j - 1], lanes[j]] = [lanes[j], lanes[j - 1]];
        lanes.forEach((p, i) => { p.ln = H.ease(p.ln, i, dt, 5); }); run += dt * (60 + 700 * hall);
        if (!snap) snap = { at: H.clock, r: new Map(lanes.map((p, i) => [p, i])) }; else if (H.clock - snap.at > 3) { let b = null, m = 1; lanes.forEach((p, i) => { const k = (snap.r.get(p) ?? i) - i; if (k > m && !p.done) { m = k; b = p; } }); tag = b && { p: b, k: m, at: H.clock }; snap = { at: H.clock, r: new Map(lanes.map((p, i) => [p, i])) }; }
        this.it = (this.it || 0) + dt; if (this.it > 1.5) { this.it = 0; if (R.length < 80) R.forEach(p => !p.done && !p.bot && net(p)); } if (fin >= R.length) end(); else if (fin >= 3 && !this.last) this.last = 1;
      },
      draw(c, t) {
        const ph = H.phase; if (seen !== ph) { seen = ph; H.redraw(); } // у кожного екрана своє тло
        if (ph === 'lobby') {
          const L = H.list(), n = L.length; H.qr(c, QX + 26, QY + 26, QW - 52, '#0b0420', '#fff'); wet(c, t);
          glitch(c, 'ГОНКА', 70, 215, 262, { a: 'left', max: 1130 }); glitch(c, 'КРИКУ', 70, 445, 262, { a: 'left', max: 1130 });
          if (!n) { c.setLineDash([26, 18]); c.lineDashOffset = -t * 40; D.at(c, 330, 868, 0, 1.75, () => { D.path(c, 'M-118 20L-112 -6L-70 -14L-30 -44L46 -46L86 -18L128 -10L134 12L118 26L-104 28Z', 'rgba(255,255,255,.06)', '#fff', 3); for (const x of [-66, 76]) { c.beginPath(); c.ellipse(x, 28, 26, 10, 0, 0, 7); c.fillStyle = '#0b0420'; c.fill(); c.stroke(); } }); c.setLineDash([]); D.text(c, 'Скануй і став', 620, 840, 62, '#fff', 'Inter', { a: 'left' }); D.text(c, 'свою машину сюди', 620, 912, 62, '#fff', 'Inter', { a: 'left' }); }
          else grid(c, L, 1150, t);
        } else if (ph === 'count') {
          wet(c, t); grid(c, R, 1780, t); glitch(c, cd || '', 960, 330, 600 - (H.clock % 1) * 60);
        } else if (ph === 'fin') {
          wet(c, t); glitch(c, 'ФІНІШ!', 960, 100, 130); const top = R.reduce((a, b) => (b.pk > (a ? a.pk : -1) ? b : a), null);
          if (top) { pill(c, 610, 192, 700, 70); D.text(c, 'Найгучніший голос: ' + top.name, 960, 229, 32, '#fff', 'Inter', { max: 640 }); }
          [[1, 580, 240], [2, 1340, 170], [0, 960, 330]].forEach(([i, x, h]) => { const p = order[i]; if (!p) return; const a = Math.max(0, Math.min(1, H.since() * 1.6 - (2 - i) * .5)), e = 1 - Math.pow(1 - a, 3), y = 1080 - (h + 80) * e; if (!a) return; c.save(); c.shadowColor = p.color; c.shadowBlur = 40; D.box(c, x - 160, y, 320, 500, 30, '#14082c'); c.restore(); glass(c, x - 160, y, 320, 500, 30); c.fillStyle = p.color; c.fillRect(x - 134, y - 1, 268, 4); neon(c, p.color, 20, () => D.text(c, i + 1, x, y + 76, i ? 92 : 118, p.color)); D.text(c, p.name, x, y + 158, 42, '#fff', 'Inter', { max: 280 }); drawCar(c, p, x, y - 48, 1.2, R.indexOf(p) + 1); });
          const rest = order.slice(3, 9); if (rest.length) { const more = order.length - 9; glass(c, 50, 320, 330, 40 + rest.length * 52 + (more > 0 ? 40 : 0), 28); }
          rest.forEach((p, i) => { D.dot(c, 92, 364 + i * 52, 19, p.color); D.text(c, i + 4, 92, 365 + i * 52, 20, '#07021a'); D.text(c, p.name, 124, 365 + i * 52, 27, '#fff', 'Inter', { a: 'left', w: 800, max: 236 }); }); if (order.length > 9) D.text(c, 'і ще ' + (order.length - 9), 76, 368 + rest.length * 52, 24, '#d7cdf0', 'Inter', { a: 'left', w: 700 });
        } else {
          const n = R.length || 1, bh = laneH(), k = Math.max(.085, carK(bh)), hw = 130 * k, s = Math.min(36, bh * .44);
          if (bh >= 12) { c.strokeStyle = 'rgba(0,229,255,.28)'; c.lineWidth = 2; c.setLineDash([38, 32]); c.lineDashOffset = run % 70; c.beginPath(); for (let i = 1; i < n; i++) { c.moveTo(60, T0 + bh * i); c.lineTo(1920, T0 + bh * i); } c.stroke(); c.setLineDash([]); }
          for (const p of lanes) {
            const y = T0 + bh * (p.ln + .5), x = X0 + hw + (FX - X0 - hw * 2) * p.d, x2 = x - hw, w = Math.max(1.5, Math.min(5, bh * .08)), g = c.createLinearGradient(60, 0, Math.max(61, x2), 0); g.addColorStop(0, 'transparent'); g.addColorStop(1, p.color); c.fillStyle = g;
            if (bh > 10) { c.globalAlpha = .16 + .24 * p.lv; c.fillRect(60, y - w * 1.8, x2 - 60, w * 3.6); } c.globalAlpha = .75 + .25 * p.lv; c.fillRect(60, y - w / 2, x2 - 60, w); c.globalAlpha = 1;
            if (bh < 13) { const m = Math.max(1.05, bh / 8); c.save(); c.translate(x, y); c.scale(m, m); c.fillStyle = p.color; c.fill(MINI); c.fillStyle = '#05030f'; c.fillRect(-9, 2, 4, 2); c.fillRect(6, 2, 4, 2); c.restore(); } else drawCar(c, p, x, y - 3 * k + (p.lv > .05 && !p.done ? Math.sin(t * 40 + p.i) * k * 2 : 0), k, bh > 24 ? Math.round(p.ln) + 1 : 0); if (s > 9 && !(tag && tag.p === p)) D.text(c, p.name, p.d > .8 ? x - hw - 14 : x + hw + 24 * k + 6, y + (p.d > .8 ? -s * .1 : 0), s, '#fff', 'Inter', { a: p.d > .8 ? 'right' : 'left', w: 800, s: p.d > .8 ? '#0b0618' : null, lw: 8 });
          }
          if (tag && H.clock - tag.at < 2.6 && R.includes(tag.p) && !tag.p.done) { const p = tag.p, y = Math.max(T0 + 24, Math.min(T1 - 24, T0 + bh * (p.ln + .5))), nm = p.name, w = 118 + Math.min(210, nm.length * 15), x0 = X0 + hw + (FX - X0 - hw * 2) * p.d + hw + 14, x = x0 + w > 1900 ? x0 - w - hw * 2 - 30 : x0; pill(c, x, y - 22, w + 26, 44); D.dot(c, x + 23, y, 15, p.color); D.text(c, Math.round(p.ln) + 1, x + 23, y + 1, 16, '#07021a'); D.text(c, nm, x + 48, y + 1, 24, '#fff', 'Inter', { a: 'left', w: 800, max: w - 100 }); D.poly(c, [x + w - 42, y + 7, x + w - 34, y - 7, x + w - 26, y + 7], '#7dff6a'); D.text(c, tag.k, x + w - 20, y + 1, 24, '#7dff6a', 'Inter', { a: 'left' }); } else if (tag && H.clock - tag.at >= 2.6) tag = null;
          pill(c, 56, 40, 410, 62); D.text(c, `Гонка крику · ${n} ${IG.plural(n, 'машина', 'машини', 'машин')}`, 261, 72, 26, '#fff', 'Inter', { w: 800, max: 360 }); glitch(c, 'КРИЧИ!', 960, 72, 84 + hall * 16);
          pill(c, 1704, 40, 160, 62); D.text(c, `ще ${Math.ceil(H.left)} с`, 1784, 72, 28, '#fff', 'Inter', { w: 800 });
          pill(c, 410, 988, 1100, 68); D.text(c, 'Гучність залу', 442, 1023, 26, '#fff', 'Inter', { a: 'left', w: 800 }); neon(c, '#00e5ff', 14, () => D.box(c, 636, 1009, 718, 26, 13, '#180c30', '#00e5ff', 2)); const g = c.createLinearGradient(636, 0, 1354, 0); [['#1fcfae', 0], ['#3b8cff', .35], ['#8a6bff', .6], ['#ff4f8b', .85], ['#ffa13d', 1]].forEach(([a, b]) => g.addColorStop(b, a)); c.save(); D.rr(c, 638, 1011, 714, 22, 11); c.clip(); c.fillStyle = g; c.fillRect(638, 1011, 714 * hall, 22); c.restore(); D.text(c, Math.round(hall * 100), 1430, 1024, 40, '#fff');
        }
      }
    };
    function net(p) { H.info && H.info(p, `${p.rank} місце з ${R.length}`); }
  }
});
