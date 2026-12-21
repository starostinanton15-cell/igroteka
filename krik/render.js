/* Гонки на крик — три візуальні стилі екрана.
   K.R.metaphor — у кожного свята свій предмет, що росте від крику (свічки, кульки, келихи, гірлянда, ракети)
   K.R.world    — ілюстрований світ у перспективі: гравці мчать від горизонту на глядача
   K.R.letters  — самі імена гостей розтягуються й летять екраном
   draw(c, A, S): A = {x,y,w,h,W,H} — зона гри; S = сцена (тема, режим, фаза, гравці). */
(function () {
  const K = window.K;
  const R = (K.R = {});
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const shade = (h, f) => K.shade(h, f);
  function rnd(seed) { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
  function fitFont(c, text, font, maxW, maxPx, minPx) {
    let px = maxPx;
    c.font = font.replace('$', px);
    const w = c.measureText(text).width;
    if (w > maxW) px = Math.max(minPx, Math.floor(px * maxW / w));
    c.font = font.replace('$', px);
    return px;
  }
  function star(c, x, y, r, n = 5, inner = 0.45, rot = -Math.PI / 2) {
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const rr = i % 2 ? r * inner : r, a = rot + i * Math.PI / n;
      c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath();
  }
  function label(c, text, x, y, maxW, px, col, font) {
    fitFont(c, text, '600 $px "Golos Text", sans-serif'.replace('"Golos Text"', font || '"Golos Text"'), maxW, px, 10);
    c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'top';
    c.fillText(text, x, y);
    c.textAlign = 'start';
  }
  const STARS = []; for (let i = 0; i < 120; i++) STARS.push([Math.random(), Math.random(), Math.random()]);

  /* ===================== Предмети (і для телефона) ===================== */
  // Кожна функція малює предмет, що «росте» на h пікселів від основи (x, base). v — гучність зараз.
  const O = (K.obj = {});

  O.candle = function (c, x, base, w, h, col, v, t) {
    const top = base - h;
    c.save();
    c.beginPath(); c.rect(x - w / 2, top, w, h); c.clip();
    c.fillStyle = col; c.fillRect(x - w / 2, top, w, h);
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = w * 0.22;
    for (let yy = top - w; yy < base + w; yy += w * 0.9) { c.beginPath(); c.moveTo(x - w, yy + w); c.lineTo(x + w, yy - w * 0.2); c.stroke(); }
    c.restore();
    c.fillStyle = '#2b120d'; c.fillRect(x - w * 0.04, top - w * 0.35, w * 0.08, w * 0.35);
    const fl = w * (0.6 + v * 2.2) * (1 + Math.sin(t * 23 + x) * 0.07);
    const g = c.createRadialGradient(x, top - w * 0.3 - fl * 0.4, 0, x, top - w * 0.3 - fl * 0.4, fl * 1.4);
    g.addColorStop(0, 'rgba(255,220,120,' + (0.25 + v * 0.45) + ')'); g.addColorStop(1, 'rgba(255,220,120,0)');
    c.fillStyle = g; c.fillRect(x - fl * 1.5, top - fl * 2.2, fl * 3, fl * 2.6);
    c.fillStyle = '#ff8a00';
    c.beginPath(); c.moveTo(x, top - w * 0.3 - fl); c.quadraticCurveTo(x + fl * 0.45, top - w * 0.3 - fl * 0.25, x, top - w * 0.25);
    c.quadraticCurveTo(x - fl * 0.45, top - w * 0.3 - fl * 0.25, x, top - w * 0.3 - fl); c.fill();
    c.fillStyle = '#fff3a0';
    c.beginPath(); c.ellipse(x, top - w * 0.3 - fl * 0.3, fl * 0.12, fl * 0.28, 0, 0, TAU); c.fill();
  };

  O.balloon = function (c, x, base, r, h, col, v, t, ground) {
    const by = base - h, sway = Math.sin(t * 1.3 + x * 0.01) * r * 0.25;
    const bx = x + sway, rr = r * (0.88 + v * 0.3);
    c.strokeStyle = 'rgba(43,35,64,.45)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(x, ground); c.bezierCurveTo(x - r * 0.4, (ground + by) / 2, bx + r * 0.4, by + rr * 1.6, bx, by + rr * 1.18); c.stroke();
    c.fillStyle = col;
    c.beginPath(); c.ellipse(bx, by, rr * 0.86, rr, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(bx - rr * 0.12, by + rr * 1.18); c.lineTo(bx + rr * 0.12, by + rr * 1.18); c.lineTo(bx, by + rr * 0.98); c.fill();
    c.fillStyle = 'rgba(255,255,255,.5)';
    c.beginPath(); c.ellipse(bx - rr * 0.32, by - rr * 0.4, rr * 0.13, rr * 0.24, -0.5, 0, TAU); c.fill();
    return [bx, by, rr];
  };

  // Келих-флюте: fill 0..1 — рівень шампанського
  O.flute = function (c, x, base, w, hTot, fill, v, t, done) {
    const cupH = hTot * 0.62, stemH = hTot * 0.3, top = base - hTot, cupB = top + cupH;
    const half = w / 2;
    const cup = () => {
      c.beginPath(); c.moveTo(x - half, top);
      c.bezierCurveTo(x - half, top + cupH * 0.7, x - half * 0.35, cupB, x, cupB);
      c.bezierCurveTo(x + half * 0.35, cupB, x + half, top + cupH * 0.7, x + half, top);
    };
    c.save(); cup(); c.closePath(); c.clip();
    const ly = cupB - fill * cupH;
    c.fillStyle = '#ecd5a3'; c.fillRect(x - half, ly, w, cupH + 4);
    c.fillStyle = 'rgba(255,255,255,.55)';
    const n = Math.round(3 + v * 10);
    for (let i = 0; i < n; i++) {
      const ph = (t * (0.6 + v * 1.8) + i * 0.37) % 1;
      const bx = x + Math.sin(i * 12.9) * half * 0.6, byy = cupB - ph * (cupB - ly);
      if (byy > ly) { c.beginPath(); c.arc(bx, byy, Math.max(1, w * 0.03), 0, TAU); c.fill(); }
    }
    c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(x - half, ly - 2, w, 3);
    c.restore();
    c.strokeStyle = 'rgba(251,243,230,.9)'; c.lineWidth = Math.max(1.5, w * 0.05);
    cup(); c.stroke();
    c.beginPath(); c.moveTo(x, cupB); c.lineTo(x, cupB + stemH); c.stroke();
    c.beginPath(); c.ellipse(x, cupB + stemH, half * 0.7, half * 0.12, 0, 0, TAU); c.stroke();
    if (done) {
      c.fillStyle = 'rgba(255,255,255,.85)';
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (i - 4) * 0.28, d = (t * 1.4 + i * 0.21) % 1;
        c.beginPath(); c.arc(x + Math.cos(a) * d * w, top - Math.abs(Math.sin(a)) * d * w * 1.2, Math.max(1.5, w * 0.04) * (1 - d), 0, TAU); c.fill();
      }
    }
  };

  // Гірлянда: lit 0..1 — скільки лампочок горить; повна гірлянда запалює зірку
  O.garland = function (c, x, base, h, w, lit, v, t, col, done) {
    const n = Math.max(6, Math.round(h / (w * 0.9)));
    c.strokeStyle = '#163f35'; c.lineWidth = Math.max(1.5, w * 0.06);
    c.beginPath();
    for (let i = 0; i <= 40; i++) { const k = i / 40, yy = base - k * h; c.lineTo(x + Math.sin(k * 14) * w * 0.35, yy); }
    c.stroke();
    const pal = [col, '#ffcc4d', '#e8282e', '#57b8ff', '#38c172'];
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, yy = base - k * h, xx = x + Math.sin(k * 14) * w * 0.35;
      const on = k <= lit, head = on && k + 1 / n > lit;
      const bc = pal[i % pal.length];
      if (on) {
        const gr = w * (0.55 + (head ? v * 0.9 : 0.2));
        const g = c.createRadialGradient(xx, yy, 0, xx, yy, gr);
        g.addColorStop(0, bc); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.globalAlpha = head ? 0.9 : 0.55; c.fillStyle = g; c.beginPath(); c.arc(xx, yy, gr, 0, TAU); c.fill(); c.globalAlpha = 1;
      }
      c.fillStyle = on ? bc : '#2d4c44';
      c.beginPath(); c.ellipse(xx, yy, w * 0.16, w * 0.22, Math.sin(k * 14) * 0.4, 0, TAU); c.fill();
    }
    const sy = base - h - w * 0.5, sr = w * 0.55;
    if (done) { c.fillStyle = 'rgba(255,204,77,.35)'; c.beginPath(); c.arc(x, sy, sr * (2 + Math.sin(t * 6) * 0.3), 0, TAU); c.fill(); }
    c.fillStyle = done ? '#ffcc4d' : '#2d4c44'; star(c, x, sy, sr); c.fill();
  };

  O.rocket = function (c, x, base, w, col, v, t) {
    const h = w * 2.6, top = base - h;
    const fl = w * (0.4 + v * 2.4) * (1 + Math.sin(t * 31 + x) * 0.1);
    c.fillStyle = '#ff8a00';
    c.beginPath(); c.moveTo(x - w * 0.28, base); c.quadraticCurveTo(x, base + fl * 1.3, x + w * 0.28, base); c.fill();
    c.fillStyle = '#fff3a0';
    c.beginPath(); c.moveTo(x - w * 0.14, base); c.quadraticCurveTo(x, base + fl * 0.7, x + w * 0.14, base); c.fill();
    c.fillStyle = shade(col, -0.3);
    c.beginPath(); c.moveTo(x - w * 0.5, base); c.lineTo(x - w * 0.3, base - h * 0.35); c.lineTo(x - w * 0.3, base); c.fill();
    c.beginPath(); c.moveTo(x + w * 0.5, base); c.lineTo(x + w * 0.3, base - h * 0.35); c.lineTo(x + w * 0.3, base); c.fill();
    c.fillStyle = col;
    c.beginPath(); c.moveTo(x, top); c.bezierCurveTo(x + w * 0.45, top + h * 0.25, x + w * 0.35, base - h * 0.1, x + w * 0.3, base);
    c.lineTo(x - w * 0.3, base); c.bezierCurveTo(x - w * 0.35, base - h * 0.1, x - w * 0.45, top + h * 0.25, x, top); c.fill();
    c.fillStyle = '#e9eef5'; c.beginPath(); c.arc(x, top + h * 0.38, w * 0.17, 0, TAU); c.fill();
    c.fillStyle = '#7fc4ff'; c.beginPath(); c.arc(x, top + h * 0.38, w * 0.11, 0, TAU); c.fill();
  };

  /* ===================== Стиль 1: метафори ===================== */
  const META = {
    birthday(c, A, S) {
      const { th, items, t } = S;
      c.fillStyle = '#ff5a43'; c.fillRect(0, 0, A.W, A.H);
      // прапорці-гірлянда фінішу
      const yF = A.y + A.h * 0.12, cakeTop = A.y + A.h * 0.7, n = items.length || 1;
      c.strokeStyle = '#3a1d17'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(A.x, yF); for (let i = 0; i <= 30; i++) c.lineTo(A.x + A.w * i / 30, yF + Math.sin(i / 30 * Math.PI) * A.h * 0.03); c.stroke();
      for (let i = 0; i < 30; i++) {
        const x0 = A.x + A.w * i / 30, x1 = A.x + A.w * (i + 1) / 30, y0 = yF + Math.sin(i / 30 * Math.PI) * A.h * 0.03, y1 = yF + Math.sin((i + 1) / 30 * Math.PI) * A.h * 0.03;
        c.fillStyle = ['#ffd23f', '#fff4e0', '#5fe0c0', '#2ec4ff'][i % 4];
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo((x0 + x1) / 2, (y0 + y1) / 2 + A.h * 0.035); c.fill();
      }
      // торт
      const cx0 = A.x + A.w * 0.02, cw = A.w * 0.96;
      c.fillStyle = '#3a1d17'; c.fillRect(cx0, cakeTop, cw, A.y + A.h - cakeTop + A.h);
      c.fillStyle = '#ff9fb2'; c.fillRect(cx0, cakeTop + (A.H - cakeTop) * 0.42, cw, (A.H - cakeTop) * 0.12);
      c.fillStyle = '#fff1f4';
      c.beginPath(); c.moveTo(cx0, cakeTop - 6);
      for (let i = 0; i <= 48; i++) { const x = cx0 + cw * i / 48; c.lineTo(x, cakeTop + (i % 2 ? 6 : -6)); }
      c.lineTo(cx0 + cw, cakeTop + 10); c.lineTo(cx0, cakeTop + 10); c.fill();
      for (let i = 0; i < 24; i++) {
        const x = cx0 + cw * (i + 0.5) / 24, d = 14 + ((i * 37) % 30);
        c.beginPath(); c.moveTo(x - 9, cakeTop + 6); c.lineTo(x - 9, cakeTop + d); c.arc(x, cakeTop + d, 9, Math.PI, 0, true); c.lineTo(x + 9, cakeTop + 6); c.fill();
      }
      const R2 = rnd(5);
      for (let i = 0; i < 90; i++) { c.fillStyle = ['#ffd23f', '#5fe0c0', '#2ec4ff', '#fff4e0'][i % 4]; c.fillRect(cx0 + R2() * cw, cakeTop + 40 + R2() * (A.H - cakeTop - 50), 8, 3); }
      const col = A.w / n, w = clamp(col * 0.32, 10, 54), maxH = cakeTop - yF - w * 2.4;
      items.forEach((it, i) => {
        const x = A.x + col * (i + 0.5);
        O.candle(c, x, cakeTop + 2, w, 24 + it.p * maxH, it.col, it.v, t);
        if (it.fin) { c.fillStyle = '#ffd23f'; star(c, x, yF + A.h * 0.07, w * 0.6); c.fill(); }
        label(c, it.label, x, cakeTop + 62, col * 0.94, clamp(col * 0.2, 13, 34), '#fff4e0', th.font);
      });
    },
    gender(c, A, S) {
      const { th, items, t } = S;
      const g = c.createLinearGradient(0, 0, 0, A.H); g.addColorStop(0, '#bfe0ff'); g.addColorStop(1, '#ffd9e8');
      c.fillStyle = g; c.fillRect(0, 0, A.W, A.H);
      const yF = A.y + A.h * 0.16, ground = A.y + A.h * 0.94, n = items.length || 1, col = A.w / n;
      const r = clamp(col * 0.3, 12, 80);
      // хмари-фініш
      c.fillStyle = '#fff';
      for (let i = 0; i < 14; i++) { const x = A.x + A.w * i / 13; c.beginPath(); c.arc(x, yF - 10, A.h * 0.05 + (i % 3) * 8, 0, TAU); c.fill(); }
      c.fillRect(A.x - 40, yF - 14, A.w + 80, 18);
      c.fillStyle = '#2b2340';
      fitFont(c, '?', '400 $px ' + th.font + ', sans-serif', 200, A.h * 0.09, 20);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', A.x + A.w / 2, yF - A.h * 0.06); c.textAlign = 'start';
      c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(0, ground, A.W, A.H - ground);
      items.forEach((it, i) => {
        const x = A.x + col * (i + 0.5);
        const h = r * 2.4 + it.p * (ground - yF - r * 3.4);
        O.balloon(c, x, ground, r, h, it.col, it.v, t, ground);
        label(c, it.label, x, ground + 6, col * 0.94, clamp(col * 0.18, 12, 30), '#2b2340', th.font);
      });
    },
    wedding(c, A, S) {
      const { th, items, t } = S;
      c.fillStyle = '#5a0f2a'; c.fillRect(0, 0, A.W, A.H);
      const tbl = A.y + A.h * 0.82;
      c.fillStyle = '#fbf3e6'; c.fillRect(0, tbl, A.W, A.H - tbl);
      c.fillStyle = 'rgba(90,15,42,.12)'; for (let x = 0; x < A.W; x += 26) c.fillRect(x, tbl, 2, A.H - tbl);
      const R2 = rnd(11);
      for (let i = 0; i < 40; i++) { c.fillStyle = i % 2 ? 'rgba(242,184,198,.35)' : 'rgba(236,213,163,.25)'; c.beginPath(); c.ellipse(R2() * A.W, R2() * tbl, 7, 4, R2() * 6, 0, TAU); c.fill(); }
      const n = items.length || 1, col = A.w / n, w = clamp(col * 0.42, 16, 110), hTot = Math.min(tbl - A.y - A.h * 0.08, w * 3.6);
      items.forEach((it, i) => {
        const x = A.x + col * (i + 0.5);
        O.flute(c, x, tbl, w, hTot, Math.min(1, 0.04 + it.p * 0.96), it.v, t + i, !!it.fin);
        const cw = Math.min(col * 0.9, w * 1.8), ch = clamp(col * 0.22, 22, 50);
        c.fillStyle = '#fff'; c.fillRect(x - cw / 2, tbl + 14, cw, ch);
        c.strokeStyle = '#ecd5a3'; c.lineWidth = 1.5; c.strokeRect(x - cw / 2 + 3, tbl + 17, cw - 6, ch - 6);
        label(c, it.label, x, tbl + 14 + ch * 0.2, cw * 0.88, ch * 0.55, '#5a0f2a', th.font);
      });
    },
    newyear(c, A, S) {
      const { th, items, t } = S;
      c.fillStyle = '#0d2b24'; c.fillRect(0, 0, A.W, A.H);
      c.fillStyle = 'rgba(255,255,255,.6)';
      for (const s of STARS) { c.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t + s[2] * 9)); c.fillRect(s[0] * A.W, s[1] * A.H * 0.6, 2, 2); }
      c.globalAlpha = 1;
      c.fillStyle = '#e8f2f5';
      c.beginPath(); c.moveTo(0, A.H); for (let i = 0; i <= 20; i++) c.lineTo(A.W * i / 20, A.y + A.h * 0.9 + Math.sin(i * 1.7) * 8); c.lineTo(A.W, A.H); c.fill();
      const n = items.length || 1, col = A.w / n, w = clamp(col * 0.3, 12, 60), base = A.y + A.h * 0.9, h = A.h * 0.66;
      items.forEach((it, i) => {
        const x = A.x + col * (i + 0.5);
        O.garland(c, x, base, h, w, it.p, it.v, t, it.col, !!it.fin);
        label(c, it.label, x, base + 8, col * 0.94, clamp(col * 0.18, 12, 30), '#0d2b24', th.font);
      });
      K.drawSnow(c, A.W, A.H, t);
    },
    classic(c, A, S) {
      const { th, items, t } = S;
      c.fillStyle = '#121217'; c.fillRect(0, 0, A.W, A.H);
      c.fillStyle = '#fff';
      for (const s of STARS) { c.globalAlpha = 0.25 + 0.4 * s[2]; c.fillRect(s[0] * A.W, ((s[1] + t * 0.01 * s[2]) % 1) * A.H, 2, 2); }
      c.globalAlpha = 1;
      const yF = A.y + A.h * 0.1;
      c.fillStyle = '#e9e4d6'; c.beginPath(); c.arc(A.x + A.w * 0.85, yF - A.h * 0.3, A.h * 0.36, 0, TAU); c.fill();
      c.setLineDash([10, 10]); c.strokeStyle = '#ffd400'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, yF); c.lineTo(A.W, yF); c.stroke(); c.setLineDash([]);
      const ground = A.y + A.h * 0.9; c.fillStyle = '#2a2a30'; c.fillRect(0, ground, A.W, A.H - ground);
      const n = items.length || 1, col = A.w / n, w = clamp(col * 0.32, 12, 70), span = ground - yF - w * 2.6;
      items.forEach((it, i) => {
        const x = A.x + col * (i + 0.5);
        c.fillStyle = '#3a3a42'; c.fillRect(x - w * 0.7, ground - 4, w * 1.4, 8);
        O.rocket(c, x, ground - 6 - it.p * span, w, it.col, it.v, t);
        label(c, it.label, x, ground + 10, col * 0.94, clamp(col * 0.18, 12, 30), '#f4f1ea', th.font);
      });
    }
  };
  R.metaphor = { draw(c, A, S) { (META[S.key] || META.classic)(c, A, S); } };

  /* ===================== Стиль 2: світи в перспективі ===================== */
  const WORLD = {
    classic: { sky: ['#ff6b35', '#ffb347', '#ffd9a0'], ground: '#c2703d', road: '#2a2a2e', edge: '#f4f1ea', token: 'car' },
    birthday: { sky: ['#ff5a43', '#ff7c66', '#ffb199'], ground: '#3a1d17', road: '#fff1f4', edge: '#ffd23f', token: 'cupcake' },
    gender: { sky: ['#a9d4ff', '#d6e9ff', '#ffe1ec'], ground: '#ffffff', road: '#fff6ea', edge: '#ff7fb0', token: 'balloon' },
    newyear: { sky: ['#071d18', '#0d2b24', '#174a3d'], ground: '#e8f2f5', road: '#d3e4ea', edge: '#ffcc4d', token: 'gift' },
    wedding: { sky: ['#4a0b22', '#5a0f2a', '#7a1f3d'], ground: '#3d0a1c', road: '#fbf3e6', edge: '#ecd5a3', token: 'bouquet' }
  };
  function token(c, kind, x, y, s, col, v, t) {
    if (kind === 'car') {
      c.fillStyle = col; c.beginPath(); c.moveTo(x - s * 0.5, y); c.lineTo(x - s * 0.45, y - s * 0.45); c.lineTo(x - s * 0.3, y - s * 0.72);
      c.lineTo(x + s * 0.3, y - s * 0.72); c.lineTo(x + s * 0.45, y - s * 0.45); c.lineTo(x + s * 0.5, y); c.fill();
      c.fillStyle = 'rgba(30,30,40,.6)'; c.fillRect(x - s * 0.27, y - s * 0.66, s * 0.54, s * 0.2);
      c.fillStyle = '#ff2b2b'; c.globalAlpha = 0.6 + v * 0.4; c.fillRect(x - s * 0.44, y - s * 0.34, s * 0.16, s * 0.1); c.fillRect(x + s * 0.28, y - s * 0.34, s * 0.16, s * 0.1); c.globalAlpha = 1;
      c.fillStyle = '#111'; c.fillRect(x - s * 0.46, y - s * 0.02, s * 0.16, s * 0.12); c.fillRect(x + s * 0.3, y - s * 0.02, s * 0.16, s * 0.12);
    } else if (kind === 'cupcake') {
      c.fillStyle = col; c.beginPath(); c.moveTo(x - s * 0.4, y - s * 0.4); c.lineTo(x + s * 0.4, y - s * 0.4); c.lineTo(x + s * 0.3, y); c.lineTo(x - s * 0.3, y); c.fill();
      c.fillStyle = '#fff1f4'; c.beginPath(); c.arc(x, y - s * 0.42, s * 0.42, Math.PI, 0); c.fill();
      c.fillStyle = '#e8282e'; c.beginPath(); c.arc(x, y - s * 0.88, s * 0.1, 0, TAU); c.fill();
    } else if (kind === 'balloon') {
      O.balloon(c, x, y, s * 0.4, s * 0.9, col, v, t, y);
    } else if (kind === 'gift') {
      c.fillStyle = col; c.fillRect(x - s * 0.4, y - s * 0.7, s * 0.8, s * 0.7);
      c.fillStyle = '#ffcc4d'; c.fillRect(x - s * 0.06, y - s * 0.7, s * 0.12, s * 0.7); c.fillRect(x - s * 0.4, y - s * 0.42, s * 0.8, s * 0.1);
      c.beginPath(); c.ellipse(x - s * 0.15, y - s * 0.78, s * 0.15, s * 0.09, 0.4, 0, TAU); c.ellipse(x + s * 0.15, y - s * 0.78, s * 0.15, s * 0.09, -0.4, 0, TAU); c.fill();
    } else {
      c.fillStyle = '#5f8a5a'; c.fillRect(x - s * 0.05, y - s * 0.4, s * 0.1, s * 0.4);
      for (let k = 0; k < 7; k++) {
        const a = k / 7 * TAU + t * 0.3, rr = s * 0.22;
        c.fillStyle = k % 2 ? col : shade(col, 0.4);
        c.beginPath(); c.arc(x + Math.cos(a) * rr, y - s * 0.62 + Math.sin(a) * rr * 0.8, s * 0.17, 0, TAU); c.fill();
      }
      c.fillStyle = '#fbf3e6'; c.beginPath(); c.arc(x, y - s * 0.62, s * 0.13, 0, TAU); c.fill();
    }
  }
  R.world = {
    draw(c, A, S) {
      const { th, items, t, key } = S, Wd = WORLD[key] || WORLD.classic;
      const hy = A.y + A.h * 0.3, by = A.y + A.h * 0.97, cx = A.x + A.w / 2;
      const bands = Wd.sky;
      for (let i = 0; i < 3; i++) { c.fillStyle = bands[i]; c.fillRect(0, (hy / 3) * i, A.W, hy / 3 + 1); }
      // горизонт: декорації світу
      if (key === 'classic') { c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(cx, hy, A.h * 0.16, Math.PI, 0); c.fill(); c.fillStyle = bands[1]; for (let i = 1; i < 5; i++) c.fillRect(cx - A.h * 0.2, hy - i * A.h * 0.03, A.h * 0.4, 3 + i); }
      if (key === 'newyear') { c.fillStyle = '#f4f1e0'; c.beginPath(); c.arc(A.x + A.w * 0.8, hy * 0.45, A.h * 0.07, 0, TAU); c.fill(); c.fillStyle = '#fff'; for (const s of STARS) c.fillRect(s[0] * A.W, s[1] * hy, 2, 2); }
      if (key === 'birthday') { c.fillStyle = '#3a1d17'; c.fillRect(cx - A.w * 0.16, hy - A.h * 0.1, A.w * 0.32, A.h * 0.1); c.fillStyle = '#fff1f4'; c.fillRect(cx - A.w * 0.12, hy - A.h * 0.18, A.w * 0.24, A.h * 0.08); c.fillStyle = '#ff9fb2'; c.fillRect(cx - A.w * 0.08, hy - A.h * 0.24, A.w * 0.16, A.h * 0.06); for (let i = 0; i < 5; i++) { c.fillStyle = '#ffd23f'; c.fillRect(cx - A.w * 0.06 + i * A.w * 0.03, hy - A.h * 0.29, 5, A.h * 0.05); } }
      if (key === 'wedding') { c.strokeStyle = '#ecd5a3'; c.lineWidth = 6; c.beginPath(); c.arc(cx, hy, A.w * 0.07, Math.PI, 0); c.stroke(); for (let i = 0; i < 12; i++) { const a = Math.PI + i / 11 * Math.PI; c.fillStyle = i % 2 ? '#f2b8c6' : '#fbf3e6'; c.beginPath(); c.arc(cx + Math.cos(a) * A.w * 0.07, hy + Math.sin(a) * A.w * 0.07, 9, 0, TAU); c.fill(); } }
      if (key === 'gender') { c.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(A.W * (0.1 + i * 0.17), hy * (0.35 + (i % 2) * 0.3), A.w * 0.06, A.h * 0.03, 0, 0, TAU); c.fill(); } }
      c.fillStyle = Wd.ground; c.fillRect(0, hy, A.W, A.H - hy);
      const topW = A.w * 0.08, botW = A.w * 0.98;
      c.fillStyle = Wd.road;
      c.beginPath(); c.moveTo(cx - topW / 2, hy); c.lineTo(cx + topW / 2, hy); c.lineTo(cx + botW / 2, by); c.lineTo(cx - botW / 2, by); c.fill();
      const persp = (z) => z * z * 0.55 + z * 0.45;
      // смуги дороги, що біжать
      c.fillStyle = Wd.edge;
      for (let k = 0; k < 14; k++) {
        const z0 = ((k / 14 + t * 0.15) % 1), z1 = Math.min(1, z0 + 0.025);
        const y0 = hy + (by - hy) * persp(z0), y1 = hy + (by - hy) * persp(z1);
        const w0 = topW + (botW - topW) * persp(z0), w1 = topW + (botW - topW) * persp(z1);
        c.beginPath(); c.moveTo(cx - w0 / 2, y0); c.lineTo(cx - w0 / 2 - w0 * 0.02, y0); c.lineTo(cx - w1 / 2 - w1 * 0.02, y1); c.lineTo(cx - w1 / 2, y1); c.fill();
        c.beginPath(); c.moveTo(cx + w0 / 2, y0); c.lineTo(cx + w0 / 2 + w0 * 0.02, y0); c.lineTo(cx + w1 / 2 + w1 * 0.02, y1); c.lineTo(cx + w1 / 2, y1); c.fill();
      }
      // узбіччя: ялинки / стільці / свічки
      for (let k = 0; k < 10; k++) {
        const z = ((k / 10 + t * 0.15) % 1), f = persp(z), yy = hy + (by - hy) * f, ww = topW + (botW - topW) * f, s = 6 + f * A.h * 0.18;
        for (const side of [-1, 1]) {
          const xx = cx + side * (ww / 2 + s * 0.7);
          if (key === 'newyear') { c.fillStyle = '#1f5a48'; c.beginPath(); c.moveTo(xx, yy - s * 1.6); c.lineTo(xx + s * 0.5, yy); c.lineTo(xx - s * 0.5, yy); c.fill(); }
          else if (key === 'wedding') { c.fillStyle = '#fbf3e6'; c.fillRect(xx - s * 0.25, yy - s * 0.8, s * 0.5, s * 0.8); c.fillStyle = '#f2b8c6'; c.beginPath(); c.arc(xx, yy - s * 0.85, s * 0.18, 0, TAU); c.fill(); }
          else if (key === 'birthday') { O.candle(c, xx, yy, Math.max(3, s * 0.18), s * 0.9, ['#ffd23f', '#5fe0c0', '#2ec4ff'][k % 3], 0.3, t); }
          else if (key === 'gender') { c.fillStyle = k % 2 ? '#a9d4ff' : '#ffb7d1'; c.beginPath(); c.arc(xx, yy - s * 0.5, s * 0.3, 0, TAU); c.fill(); }
          else { c.fillStyle = '#6b3a1f'; c.fillRect(xx - s * 0.06, yy - s, s * 0.12, s); c.fillStyle = '#2f6b3a'; c.beginPath(); c.arc(xx, yy - s, s * 0.3, 0, TAU); c.fill(); }
        }
      }
      // фініш біля глядача
      const fy = hy + (by - hy) * persp(0.93), fw = topW + (botW - topW) * persp(0.93);
      const sq = Math.max(8, fw / 40);
      for (let i = 0; i < 40; i++) for (let r = 0; r < 2; r++) { c.fillStyle = (i + r) % 2 ? Wd.edge : (key === 'gender' ? '#2b2340' : '#111'); c.fillRect(cx - fw / 2 + i * fw / 40, fy + r * sq, fw / 40 + 1, sq); }
      // гравці: від горизонту (старт) до глядача (фініш)
      const n = items.length || 1;
      const arr = items.map((it, i) => ({ it, i })).sort((a, b) => (a.it.p + (1 - a.it.p) * (a.i % 3) * 0.07) - (b.it.p + (1 - b.it.p) * (b.i % 3) * 0.07));
      for (const { it, i } of arr) {
        const z = 0.2 + it.p * 0.73 + (1 - it.p) * (i % 3) * 0.07, f = persp(z);
        const ww = topW + (botW - topW) * f, yy = hy + (by - hy) * f;
        const x = cx - ww / 2 + ww * (i + 0.5) / n;
        const s = Math.max(10, (A.h * 0.03 + f * A.h * 0.24) * Math.min(1, 3.2 / Math.sqrt(n)));
        token(c, Wd.token, x, yy, s, it.col, it.v, t + i);
        const px = clamp(s * 0.32, 10, 40);
        fitFont(c, it.label, '700 $px ' + th.font + ', sans-serif', Math.max(60, ww / n * 1.6), px, 9);
        const tw = c.measureText(it.label).width;
        c.fillStyle = key === 'gender' || key === 'birthday' ? 'rgba(43,35,64,.78)' : 'rgba(0,0,0,.55)';
        const ly = yy - s * (Wd.token === 'balloon' ? 1.55 : 1.05) - px * 1.2 - (n > 4 && i % 2 ? px * 1.4 : 0);
        c.fillRect(x - tw / 2 - 6, ly - 3, tw + 12, px * 1.25);
        c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText(it.label, x, ly); c.textAlign = 'start';
      }
      if (key === 'newyear') K.drawSnow(c, A.W, A.H, t);
    }
  };

  /* ===================== Стиль 3: імена-літери ===================== */
  const LET = {
    classic: { bg: '#f4f1ea', ink: '#121217', pal: ['#ff3b30', '#121217', '#2e6bff'], fx: 'speed' },
    birthday: { bg: '#ffd23f', ink: '#3a1d17', pal: ['#ff5a43', '#3a1d17', '#2ec4ff', '#ff9fb2'], fx: 'sprinkle' },
    gender: { bg: '#fff6ea', ink: '#2b2340', pal: ['#6fb6ff', '#ff7fb0'], fx: 'outline' },
    newyear: { bg: '#0d2b24', ink: '#f2f7f4', pal: ['#ffcc4d', '#e8282e', '#e9f4ff'], fx: 'snowcap' },
    wedding: { bg: '#fbf3e6', ink: '#5a0f2a', pal: ['#5a0f2a', '#b5838d'], fx: 'rule' }
  };
  R.letters = {
    draw(c, A, S) {
      const { th, items, t, key } = S, L = LET[key] || LET.classic;
      c.fillStyle = L.bg; c.fillRect(0, 0, A.W, A.H);
      c.textBaseline = 'alphabetic'; c.textAlign = 'start';
      const n = Math.max(items.length, 3), lh = A.h / n, finX = A.x + A.w;
      // фінішна лінія — вертикальне слово ФІНІШ
      c.save(); c.translate(finX - 4, A.y + A.h / 2); c.rotate(Math.PI / 2);
      c.fillStyle = L.ink; c.globalAlpha = 0.18;
      fitFont(c, 'ФІНІШ', '400 $px ' + th.font + ', sans-serif', A.h * 0.9, A.w * 0.06, 20);
      c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillText('ФІНІШ', 0, 0); c.restore(); c.globalAlpha = 1;
      items.forEach((it, i) => {
        const y = A.y + i * lh, base = y + lh * 0.86;
        if (L.fx === 'rule') { c.fillStyle = 'rgba(90,15,42,.18)'; c.fillRect(A.x, y + lh - 1, A.w, 1); }
        const word = it.label.toUpperCase();
        const px = Math.floor(lh * 0.82);
        c.font = '400 ' + px + 'px ' + th.font + ', sans-serif';
        const letters = [...word], ws = letters.map((ch) => c.measureText(ch).width);
        const stretch = 1 + it.v * 0.7, gap = px * 0.02 + it.v * px * 0.12;
        const tw = ws.reduce((a, b) => a + b, 0) * stretch + gap * (letters.length - 1);
        const x0 = A.x + it.p * Math.max(0, A.w - tw - A.w * 0.04);
        const colr = it.fin ? L.pal[0] : (S.mode === 'team' ? it.col : L.ink);
        // ехо-сліди позаду
        if (it.v > 0.05 && L.fx !== 'rule') {
          for (let e = 3; e >= 1; e--) {
            c.globalAlpha = 0.08 * (4 - e) * it.v;
            c.fillStyle = L.pal[e % L.pal.length];
            let xx = x0 - e * px * 0.25 * it.v;
            letters.forEach((ch, k) => { c.save(); c.translate(xx, base); c.scale(stretch, 1); c.fillText(ch, 0, 0); c.restore(); xx += ws[k] * stretch + gap; });
          }
          c.globalAlpha = 1;
        }
        let xx = x0;
        letters.forEach((ch, k) => {
          const bob = Math.sin(t * 18 + k * 1.3) * it.v * px * 0.08;
          c.save(); c.translate(xx, base + bob); c.scale(stretch, 1);
          if (L.fx === 'outline' && S.mode !== 'team') {
            c.lineWidth = Math.max(2, px * 0.05); c.strokeStyle = L.pal[k % 2]; c.strokeText(ch, 0, 0);
            c.fillStyle = k % 2 ? 'rgba(255,127,176,.25)' : 'rgba(111,182,255,.25)'; c.fillText(ch, 0, 0);
          } else if (L.fx === 'sprinkle' && S.mode !== 'team') {
            c.fillStyle = L.pal[k % L.pal.length]; c.fillText(ch, 0, 0);
          } else { c.fillStyle = colr; c.fillText(ch, 0, 0); }
          if (L.fx === 'snowcap') { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(ws[k] / 2, -px * 0.7, ws[k] * 0.45, px * 0.07, 0, 0, TAU); c.fill(); }
          c.restore();
          xx += ws[k] * stretch + gap;
        });
        if (L.fx === 'speed' && it.v > 0.1) {
          c.fillStyle = L.pal[0];
          for (let k = 0; k < 4; k++) c.fillRect(x0 - px * (0.6 + k * 0.5) * it.v - px * 0.6, base - px * (0.15 + k * 0.17), px * 0.5 * it.v, Math.max(2, px * 0.05));
        }
        if (it.fin) {
          c.fillStyle = L.pal[0];
          fitFont(c, String(it.fin), '400 $px ' + th.font + ', sans-serif', 200, lh * 0.5, 12);
          c.textBaseline = 'top'; c.fillText(String(it.fin), Math.min(xx + px * 0.2, A.x + A.w - px * 0.6), y + lh * 0.06); c.textBaseline = 'alphabetic';
        }
      });
      c.textBaseline = 'alphabetic';
    }
  };
})();
