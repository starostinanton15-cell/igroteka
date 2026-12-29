/* Хто головний?: зал вирішує, він чи вона, і той, за кого менше голосів, летить з весільного торта в крем. */
IG.game({
  id: 'holovnyi', name: 'Хто головний?', min: 1,
  theme: { bg: '#04240f', ink: '#fff6e4', btn: '#f0a21c', bi: '#2a1502', acc: '#f0a21c', font: 'Lobster', body: 'Philosopher',
    css: `.b{border-radius:22px;font:400 52px/1 Lobster;padding:20px 46px 26px;background:linear-gradient(#ffd27a,#f0a21c);box-shadow:0 8px 0 #9c5a06}.b:active{transform:translateY(6px);box-shadow:0 2px 0 #9c5a06}.b2{border-radius:18px;font:700 30px/1 Philosopher;background:rgba(3,26,12,.75);color:#fff6e4}[data-phase=lobby] #bar{left:412px;right:auto;bottom:84px;padding:0}`,
    pcss: `body{background:radial-gradient(circle at 50% 0,#0d5227,#04240f 70%);font-size:21px}h1{font:400 clamp(32px,9.5vw,46px)/1.1 Lobster}.tt{font:400 clamp(58px,18vw,88px)/.95 Lobster;color:#fff6e4}.b{border-radius:18px;font:400 32px/1 Lobster;background:linear-gradient(#ffd27a,#f0a21c);box-shadow:0 6px 0 #9c5a06}.o{border-radius:26px;font:400 44px/1 Lobster}.v-choice .o{padding:52px 14px 58px;border:3px solid #f0a21c}input{border-radius:16px;border:0}` },
  join: { go: 'Я в залі' },
  settings: [{ k: 'a', t: 'txt', l: 'Як звати нареченого', d: 'Він', max: 14 }, { k: 'b', t: 'txt', l: 'Як звати наречену', d: 'Вона', max: 14 }, { k: 'gt', t: 'pics', l: 'Наречений', d: '1', o: ['1', '2', '3', '4'].map(i => [i, `games/holovnyi/g${i}-w.webp`]) }, { k: 'bt', t: 'pics', l: 'Наречена', d: '1', o: ['1', '2', '3', '4'].map(i => [i, `games/holovnyi/b${i}-w.webp`]) }, { k: 'ai', t: 'img', l: 'Фото нареченого, якщо є', d: '' }, { k: 'bi', t: 'img', l: 'Фото нареченої, якщо є', d: '' }, { k: 'sec', t: 'num', l: 'Секунд на питання', d: 15, min: 5, max: 60 },
    { k: 'q', t: 'area', l: 'Питання, по одному в рядку, до 15', rows: 11, d: ['Хто першим мириться після сварки?', 'Хто довше збирається з дому?', 'Хто засинає на початку фільму?', 'Хто частіше каже «я ж казав»?', 'Хто краще готує?', 'Хто командує у відпустці?', 'Хто витрачає більше грошей?', 'Хто першим сказав «кохаю»?', 'Хто тримає пульт від телевізора?', 'Хто завжди має останнє слово?'] }],
  make(H) {
    const D = IG.D, X = IG.sfx, F = 'Lobster', HON = '#f0a21c', DRUM = 1.5, UP = .28;
    let n = -1, v = [0, 0], w = -1, log = [], drops = [], hit = 0;
    const Q = () => H.S.q.slice(0, 15), nm = i => (i ? H.S.b : H.S.a) || (i ? 'Вона' : 'Він'), pct = i => { const s = v[0] + v[1]; if (!s) return 50; const a = Math.round(100 * v[0] / s); return i ? 100 - a : a; };
    // --- картинки: порожній торт і фігурки; s стоїть, w переміг, k у кремі ---
    const im = {}; for (const k of ['lobi', 'tort']) { const q = im[k] = new Image(); q.src = `games/holovnyi/${k}.jpg`; }
    const who = i => (i ? 'b' : 'g') + ((i ? H.S.bt : H.S.gt) || '1'), pose = (i, k) => { const id = `${who(i)}-${k}`; if (!im[id]) { im[id] = new Image(); im[id].src = `games/holovnyi/${id}.webp`; } return im[id]; }, load = () => [0, 1].forEach(i => ['s', 'w', 'k'].forEach(k => pose(i, k)));
    // Фігурка стоїть на торті й гнеться від низу: x середина ніг, sk нахил, z стиск
    const fig = (c, i, k, x, sk = 0, z = 1, up = 0) => { const q = pose(i, k); if (!q.naturalWidth) return; const S = k === 'k' ? .98 : .93, w = q.width * S, h = q.height * S, y = k === 'k' ? 990 : 968; if (k !== 'k') { c.save(); c.translate(x, y - 8); c.scale(1, .13); const g = c.createRadialGradient(0, 0, 0, 0, 0, w * .55); g.addColorStop(0, `rgba(96,52,8,${up ? .3 : .5})`); g.addColorStop(1, 'rgba(96,52,8,0)'); c.fillStyle = g; c.fillRect(-w, -w, 2 * w, 2 * w); c.restore(); } c.save(); c.translate(x, y - up); c.transform(1, 0, -sk, z, 0, 0); c.drawImage(q, -w / 2, -h, w, h); c.restore(); };
    load();
    // --- літери з крему на меду, кожен напис малюється один раз ---
    const memo = new Map(), icing = (s, z, max, lines = 1) => {
      const id = [s, z, max, lines].join('|'); let k = memo.get(id); if (k) return k; if (memo.size > 80) memo.clear(); k = document.createElement('canvas'); let g = k.getContext('2d'), L;
      for (; ; z *= .94) { g.font = `400 ${z}px ${F}`; L = []; const W0 = String(s).split(' ');
        if (lines < 2 || g.measureText(s).width <= max || W0.length < 2) L.push(String(s)); else { let q = 1e9; for (let i = 1; i < W0.length; i++) { const A = W0.slice(0, i).join(' '), B = W0.slice(i).join(' '), m = Math.max(g.measureText(A).width, g.measureText(B).width); if (m < q) { q = m; L = [A, B]; } } } if (z < 22 || (L.length <= lines && L.every(x => g.measureText(x).width <= max))) break; }
      const W = Math.max(...L.map(x => g.measureText(x).width)), p = z * .32; k.width = Math.ceil(W + p * 2); k.height = Math.ceil(L.length * z * 1.08 + p * 2); g = k.getContext('2d'); g.font = `400 ${z}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      const each = (dy, f) => L.forEach((x, i) => f(x, k.width / 2, p + z * 1.08 * (i + .5) + dy)); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = z * .14; g.shadowOffsetY = z * .06; g.strokeStyle = '#b96a08'; g.lineWidth = z * .17; each(z * .055, (x, a, b) => g.strokeText(x, a, b)); g.shadowColor = 'transparent'; g.strokeStyle = HON; g.lineWidth = z * .13; each(z * .03, (x, a, b) => g.strokeText(x, a, b));
      g.fillStyle = '#d9c3a0'; each(z * .022, (x, a, b) => g.fillText(x, a, b)); g.fillStyle = '#fffaf0'; each(0, (x, a, b) => g.fillText(x, a, b)); memo.set(id, k); return k;
    };
    const say = (c, s, x, y, z, max, o = {}) => { const k = icing(s, z, max, o.n || 1), q = o.k == null ? 1 : o.k; c.drawImage(k, x - k.width * q / 2, y - k.height * q / 2, k.width * q, k.height * q); };
    const face = (c, i, x, y, r) => { const q = H.img(i ? H.S.bi : H.S.ai); if (!q) return; c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = HON; c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 24; c.fill(); c.shadowColor = 'transparent'; c.beginPath(); c.arc(x, y, r - 9, 0, 7); c.clip(); D.cover(c, q, x - r, y - r, 2 * r, 2 * r); c.restore(); };
    const splash = (x, y, m) => { for (let i = 0; i < m; i++) { const a = -Math.PI * (.1 + .8 * Math.random()), s = 400 + Math.random() * 1100; drops.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 5 + Math.random() * 20 }); } };
    const cream = (c, dt) => { for (const q of drops) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 1900 * dt; const s = Math.min(2.2, 1 + Math.hypot(q.vx, q.vy) / 1300), a = Math.atan2(q.vy, q.vx); c.fillStyle = '#d8bd92'; c.beginPath(); c.ellipse(q.x + 2, q.y + 4, q.r * s, q.r / Math.sqrt(s), a, 0, 7); c.fill(); c.fillStyle = '#fff6e4'; c.beginPath(); c.ellipse(q.x, q.y, q.r * s * .94, q.r / Math.sqrt(s) * .94, a, 0, 7); c.fill(); } drops = drops.filter(q => q.y < 1120); };
    // Хвиля крему, під якою міняється сцена: h від 0 до 1
    const wave = (c, h, t) => { if (h <= 0) return; const y = 1080 - 1260 * h; c.fillStyle = '#fff6e4'; c.fillRect(0, y + 60, 1920, 1300); for (let i = 0; i < 13; i++) { const x = i * 160, r = 118 + 34 * Math.sin(i * 2.3 + t * 5); c.fillStyle = '#e8cfa6'; c.beginPath(); c.arc(x, y + 76, r + 6, 0, 7); c.fill(); } for (let i = 0; i < 13; i++) { const x = i * 160, r = 118 + 34 * Math.sin(i * 2.3 + t * 5); c.fillStyle = '#fff6e4'; c.beginPath(); c.arc(x, y + 84, r, 0, 7); c.fill(); } };
    // --- хід гри ---
    const go = () => H.n() ? [{ id: 'start', l: 'Старт', main: 1 }] : [];
    const ask = () => ({ t: 'choice', timer: 1, h: Q()[n], opts: [{ l: nm(0), c: '#15110d', i: '#fff6e4' }, { l: nm(1), c: '#fff3dc', i: '#2a1502' }], ok: 'Тепер на екран' });
    const next = () => { n++; if (n >= Q().length) return end(); v = [0, 0]; w = -1; hit = 0; drops = []; H.list().forEach(p => p.a = null); H.set('q', [{ id: 'open', l: 'Показати', main: 1 }]); H.timer(H.S.sec, open); H.phone(ask()); X.pop(); };
    const open = () => { if (H.phase !== 'q') return; if (!(v[0] + v[1])) { H.toast('Ще ніхто не проголосував'); return H.timer(H.S.sec, open); } H.stopTimer(); w = v[0] === v[1] ? -1 : v[0] > v[1] ? 0 : 1; log.push([Q()[n], pct(0), pct(1), w]); H.set('a', []); X.drum(DRUM); H.phone({ t: 'msg', h: 'Дивись на торт!', p: 'Зараз хтось полетить у крем.' });
      H.after((DRUM + UP) * 1000, () => { hit = 1; if (w < 0) X.ok(); else { X.boom(); X.noise(.5, { f: 500, v: .35, type: 'lowpass' }); splash(w ? 620 : 1370, 850, 44); H.after(450, () => X.fan()); } H.phone({ t: 'msg', h: w < 0 ? 'Порівну! Обоє на торті' : `${nm(w)} на торті`, p: w < 0 ? 'Цього разу без крему.' : `${pct(w)}% залу так вирішили.` }); });
      H.after(2600, () => H.controls([{ id: 'next', l: n + 1 < Q().length ? 'Далі' : 'Хто головний?', main: 1 }])); };
    const sum = i => log.filter(l => l[3] === i).length, end = () => { if (!log.length) return H.lobby(); const a = sum(0), b = sum(1), A = log.reduce((s, l) => s + l[1], 0), B = log.reduce((s, l) => s + l[2], 0); w = a !== b ? (a > b ? 0 : 1) : A === B ? -1 : A > B ? 0 : 1; drops = []; H.set('fin', [{ id: '_lobby', l: 'Грати ще', main: 1 }]); X.fan(); splash(500, 1080, 30); splash(1420, 1080, 30); H.phone({ t: 'msg', h: head(), p: 'Зал вирішив. Дякуємо за гру!' }); };
    const head = () => w < 0 ? 'Головні обоє!' : w ? `Головна ${nm(1)}!` : `Головний ${nm(0)}!`;
    return {
      bg(c) { D.fill(c, '#04240f'); }, lobbyControls: go,
      settings() { load(); }, lobby() { n = -1; log = []; drops = []; }, press(id) { if (id === 'start') { if (!Q().length) return H.toast('Додай питання в налаштуваннях'); n = -1; log = []; next(); } if (id === 'open') open(); if (id === 'next') next(); },
      join(p) { if (H.phase === 'lobby') H.controls(go()); if (H.phase === 'q') H.to(p, ask()); }, leave() { if (H.phase === 'lobby') H.controls(go()); },
      input(p, m) { if (H.phase === 'q' && p.a == null && (m.a === 0 || m.a === 1)) { p.a = m.a; v[m.a]++; X.pop(); if (H.list().every(q => q.a != null)) H.after(500, open); } },
      draw(c, t, dt) {
        const ph = H.phase, u = t - H.t0, pic = k => im[k].naturalWidth && c.drawImage(im[k], 0, 0, 1920, 1080);
        if (ph === 'lobby') { pic('lobi'); H.qr(c, 88, 678, 276, '#1c1206', '#f4f1ee'); const k = H.n(); if (k) { say(c, String(k), 490, 745, 120, 200); say(c, IG.plural(k, 'гість', 'гості', 'гостей'), 490, 838, 50, 220); } return; }
        pic('tort');
        if (ph === 'q' || (ph === 'a' && (!hit || w < 0))) {
          // Стоять ніс до носа; поки б'ють барабани, пхають одне одного дедалі дужче
          const sh = ph === 'a' && !hit, r = sh ? 1 + Math.min(1, u / DRUM) * 1.6 : H.left < 5 && ph === 'q' ? 1.5 : 1, f = sh ? 13 : 3, b = Math.sin(t * f) * r, hop = i => Math.max(0, Math.sin(t * f + i * 2)) * (sh ? 14 : 0);
          fig(c, 0, 's', 790 + b * 9 + (sh ? 30 : 0), -.02 - b * .022, 1 + Math.sin(t * f * 2) * .006 * r, hop(0)); fig(c, 1, 's', 1140 + b * 9 - (sh ? 30 : 0), .02 - b * .022, 1 + Math.sin(t * f * 2 + 1) * .006 * r, hop(1));
        } else if (ph === 'a') { const q = t - H.t0 - DRUM - UP, l = 1 - w; fig(c, l, 'k', l ? 1300 : 620, Math.sin(t * 9) * .03, D.out(Math.min(1, .3 + q * 1.2))); fig(c, w, 'w', w ? 1090 : 835, Math.sin(t * 3.5) * .025, 1, Math.max(0, Math.sin(t * 7)) * 20); }
        else if (ph === 'fin') { const b = Math.max(0, Math.sin(t * 6)) * 20; if (w < 0) { fig(c, 0, 'w', 780, Math.sin(t * 3) * .02, 1, b); fig(c, 1, 'w', 1140, -Math.sin(t * 3) * .02, 1, 20 - b); } else fig(c, w, 'w', 960, Math.sin(t * 3) * .025, 1, b); }
        if (ph === 'fin') {
          say(c, head(), 960, 130, 170, 1800, { k: D.out(Math.min(1, u * 1.3)) });
          [0, 1].forEach(i => { const L = log.filter(l => l[3] === i), x = i ? 1590 : 330, ph = H.img(i ? H.S.bi : H.S.ai), h = Math.min(92, 560 / Math.max(1, L.length)); say(c, nm(i), x, 300, 84, 520); L.forEach((l, j) => { const a = Math.min(1, Math.max(0, (u - .5 - j * .18) * 3)); if (a <= 0) return; c.globalAlpha = a; D.text(c, l[0].replace(/^Хто /, '').replace(/\?$/, ''), x, 400 + j * h, Math.min(40, h * .52), '#fff6e4', 'Philosopher', { w: 700, max: 560 }); c.globalAlpha = 1; }); });
        } else {
          say(c, Q()[n] || '', 960, 150, 124, 1420, { n: 2 }); const on = ph === 'a' && hit, z = on ? D.out(Math.min(1, (t - H.t0 - DRUM - UP) * 1.4)) : 0;
          [0, 1].forEach(i => { const x = i ? 1722 : 215; face(c, i, x, 420, 105); say(c, nm(i), x, 590, 92, 370); if (on) say(c, pct(i) + '%', x, 725, i === w ? 170 : 110, 370, { k: z }); });
          if (ph === 'q') say(c, String(Math.ceil(H.left)), 1770, 130, H.left <= 5 ? 170 : 130, 220);
          if (ph === 'a') { const k = u - DRUM; wave(c, k < 0 ? 0 : k < UP ? k / UP : 1 - (k - UP) / .5, t); }
        }
        cream(c, Math.min(.05, dt || 0));
      }
    };
  }
});
