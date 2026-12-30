/* Домашня дискотека: дві команди, дві пральні машинки. Обираєш номер, у барабані хатня справа, під трек її треба станцювати. */
IG.game({
  id: 'dyskoteka', name: 'Домашня дискотека', min: 0,
  theme: { bg: '#f2b72f', ink: '#1a1510', btn: '#f2431c', bi: '#fff6e6', acc: '#0a4fae', font: 'Unbounded', body: 'Unbounded',
    css: `.b{border-radius:20px;font:900 36px/1 Unbounded;padding:19px 44px 21px;color:#fff6e6;background:#f2431c;box-shadow:0 9px 0 #a32508}.b:active{transform:translateY(7px);box-shadow:0 2px 0 #a32508}.b2{border-radius:16px;font:800 24px/1 Unbounded;background:#fff6e6;color:#1a1510}#bar{bottom:12px}[data-phase=lobby] #bar{left:1210px;right:0;bottom:190px;justify-content:center}`,
    pcss: `body{background:#f6c02f;color:#1a1510;font-size:19px}h1{font:900 clamp(28px,8.4vw,42px)/1.1 Unbounded}.tt{font:900 clamp(36px,11vw,56px)/1 Unbounded;color:#0a4fae}.b,.o{border-radius:18px;font:900 28px/1 Unbounded}.b{background:#f2431c;color:#fff6e6;box-shadow:0 6px 0 #a32508}.rt .o{background:#fff6e6;color:#1a1510;padding:34px 0;font-size:30px}.rt .o.on{background:#f2431c;color:#fff6e6;outline:0}input{border-radius:16px;border:0}` },
  join: { go: 'Я в залі' },
  settings: [{ k: 'a', t: 'txt', l: 'Команда оранжевої машинки', d: 'Помаранчеві', max: 14 }, { k: 'b', t: 'txt', l: 'Команда синьої машинки', d: 'Сині', max: 14 },
    ...['вибивати килим', 'місити тісто', 'мити вікна', 'прасувати', 'мити посуд', 'забивати цвях', 'фарбувати стіну', 'пиляти', 'мити підлогу', 'закручувати шуруп'].map((x, i) => ({ k: 't' + i, t: 'snd', l: `Свій трек: ${x}`, d: '' }))],
  make(H) {
    const D = IG.D, X = IG.sfx, F = 'Unbounded', L = [{ x: 569, y: 540, dx: 573, dy: 163, bx: [461, 516, 571, 626, 681], c: '#ff8a4a', g: '#ff5a1c' }, { x: 1347, y: 541, dx: 1348, dy: 163, bx: [1234, 1289, 1345, 1400, 1455], c: '#8fd8ff', g: '#2a8cff' }], R = 203, NC = ['#f2431c', '#0a4fae', '#e9b41f', '#2f8f5b', '#d8407c'], NR = [-8, 9, -6, 7, -10].map(a => a * Math.PI / 180);
    const JOB = ['Вибиваємо килим', 'Місимо тісто', 'Миємо вікна', 'Прасуємо', 'Миємо посуд', 'Забиваємо цвях', 'Фарбуємо стіну', 'Пиляємо', 'Миємо підлогу', 'Закручуємо шуруп'];
    // Як рухається річ під музику: m нахил, x уздовж, y вгору-вниз, o по колу
    const MOVE = ['m', 'y', 'x', 'x', 'o', 'm', 'y', 'x', 'm', 'r'], SPIN = 1.5;
    const im = {}; for (const k of ['lobi', 'gra', ...JOB.map((_, i) => 'p' + i)]) { im[k] = new Image(); im[k].src = `games/dyskoteka/${k}.jpg`; }
    let side = 0, cur = -1, used = [], sc = [0, 0], shown = [0, 0], add = null, conf = [];
    const nm = i => (i ? H.S.b : H.S.a) || (i ? 'Сині' : 'Помаранчеві'), last = () => used.length >= 10;
    // --- музика: трек ведучого, трек гри або ритм, зіграний на місці ---
    let au = null, url = '', beat = 0, bt = 0, playing = false, bpm = 120, vol = 1;
    const SYN = [[122, 45, [0, 0, 12, 0, 3, 0, 12, 5]], [104, 43, [0, 7, 12, 7, 0, 7, 10, 7]], [126, 48, [0, 12, 0, 12, 5, 17, 7, 19]], [116, 41, [0, 0, 12, 12, 3, 3, 15, 10]], [128, 50, [0, 12, 7, 12, 5, 12, 3, 12]], [110, 40, [0, 0, 0, 12, 0, 0, 3, 5]], [130, 45, [0, 12, 0, 12, 8, 20, 7, 19]], [118, 38, [0, 0, 3, 0, 5, 0, 6, 5]], [100, 43, [0, 7, 12, 15, 5, 12, 17, 12]], [132, 47, [0, 12, 10, 12, 7, 12, 5, 12]]];
    const synth = () => { const ac = X.init(), [b, root, seq] = SYN[cur], q = 30 / b; if (!bt || bt < ac.currentTime) bt = ac.currentTime + .05; while (bt < ac.currentTime + .25) { const at = bt - ac.currentTime, i = beat++, hz = n => 440 * 2 ** ((n - 69) / 12), bar = (i >> 4) % 4, sh = [0, 0, 5, 3][bar]; if (i % 2 === 0) X.tone(130, .22, { to: 42, v: .55, at }); else X.noise(.05, { f: 8000, v: .16, at, type: 'highpass' }); if (i % 4 === 2) X.noise(.14, { f: 1900, v: .28, at }); X.tone(hz(root + sh + seq[i % 8]), q * .9, { type: 'sawtooth', v: .13, at }); if (i % 8 === 3 || i % 8 === 6) [12, 15, 19].forEach(n => X.tone(hz(root + 12 + sh + n), q * .8, { type: 'square', v: .035, at })); bt += q; } };
    const stop = () => { playing = false; if (au) { au.pause(); au = null; } if (url) { URL.revokeObjectURL(url); url = ''; } beat = 0; bt = 0; };
    const start = () => { stop(); playing = true; bpm = SYN[cur][0]; const own = H.S['t' + cur], src = own && own.b ? (url = URL.createObjectURL(new Blob([own.b], { type: own.ty || 'audio/mpeg' }))) : (IG.dyskoTracks || [])[cur]; if (!src) return; const a = au = new Audio(src); a.loop = true; a.onerror = () => { if (au === a) { au = null; if (own && own.b) H.toast('Цей трек не відкрився, граю свій ритм'); } }; a.play().catch(() => {}); };
    setInterval(() => { const on = playing && !H.paused; if (au) { au.volume = X.mute ? 0 : .9; if (on && au.paused) au.play().catch(() => {}); if (!on && !au.paused) au.pause(); } else if (on && cur >= 0) synth(); }, 60);
    // --- хід гри ---
    const pick = () => { stop(); cur = -1; add = null; H.set('pick', []); H.phone({ t: 'msg', h: `Танцюють ${nm(side)}`, p: 'Кричи їм номер від 1 до 5!' }); };
    const take = i => { const j = side * 5 + i; if (H.phase !== 'pick' || used.includes(j)) return; cur = j; used.push(j); H.list().forEach(p => p.a = null); H.set('spin', []); X.whoosh(); X.drum(SPIN - .1); H.phone({ t: 'msg', h: 'Барабан крутиться', p: 'Зараз побачимо, що робити.' });
      H.after(SPIN * 1000, () => { X.go(); start(); H.set('dance', btns()); H.phone(ask()); }); };
    const ask = () => ({ t: 'rate', max: 5, live: 1, h: JOB[cur], p: `Як танцюють ${nm(side)}?` });
    const btns = () => [{ id: 'stop', l: 'Стоп', main: 1 }];
    const halt = () => { if (H.phase !== 'dance') return; stop(); X.bell(); const v = H.list().map(p => p.a).filter(Boolean); if (v.length) return give(Math.round(v.reduce((a, b) => a + b, 0) / v.length)); H.set('mark', [1, 2, 3, 4, 5].map(n => ({ id: 'm' + n, l: String(n) }))); H.phone({ t: 'msg', h: 'Музика стоп!', p: 'Ведучий ставить оцінку.' }); };
    const give = n => { sc[side] += n; add = { s: side, n, t: H.clock }; H.set('sum', []); X.fan(); H.phone({ t: 'msg', big: '+' + n, h: nm(side), p: 'Бали вже на машинці.' }); H.after(2400, () => { if (last()) return end(); side = 1 - side; if (used.filter(j => (j > 4 ? 1 : 0) === side).length >= 5) side = 1 - side; pick(); }); };
    const win = () => sc[0] === sc[1] ? -1 : sc[0] > sc[1] ? 0 : 1, end = () => { stop(); cur = -1; add = null; const w = win(); H.set('fin', [{ id: '_lobby', l: 'Грати ще', main: 1 }]); X.fan(); H.after(500, () => X.boom()); conf = [...Array(120)].map(() => ({ x: Math.random() * 1920, y: -Math.random() * 1100, v: 260 + Math.random() * 380, a: Math.random() * 7, c: NC[Math.random() * 5 | 0], s: 14 + Math.random() * 20 })); H.phone({ t: 'msg', h: w < 0 ? 'Нічия!' : `Перемогли ${nm(w)}!`, p: `${sc[0]} : ${sc[1]}` }); };
    const fix = (s, d) => { sc[s] = Math.max(0, sc[s] + d); X.click(); };
    const near = (x, y, a, b, r) => Math.hypot(x - a, y - b) < r;
    // --- малюємо ---
    const T = (c, s, x, y, z, col, o = {}) => D.text(c, s, x, y, z, col, o.f || F, { w: 900, max: 690, ...o });
    const drum = (c, m, f) => { c.save(); c.beginPath(); c.arc(m.x, m.y, R, 0, 7); c.clip(); f(); c.restore(); };
    const nums = (c, s, t, rot, dim) => drum(c, L[s], () => { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * .4 + rot, off = used.includes(s * 5 + i); c.save(); c.globalAlpha = off ? .13 : dim ? .45 : 1; c.translate(L[s].x + 122 * Math.cos(a), L[s].y + 122 * Math.sin(a)); c.rotate(NR[i] + (dim || off ? 0 : Math.sin(t * 3 + i * 1.3) * .09)); const k = dim || off ? 1 : 1 + .05 * Math.sin(t * 4 + i); c.scale(k, k); T(c, String(i + 1), 0, 4, 98, off ? '#8f8a80' : NC[i]); c.restore(); } });
    const thing = (c, s, j, t, k, on) => drum(c, L[s], () => { const q = im['p' + j], m = MOVE[j - 0]; if (!q.naturalWidth) return; const z = (j === 8 ? .84 : Math.min(372 / q.width, 372 / q.height, 408 / Math.hypot(q.width, q.height))) * k, b = on ? t * bpm / 60 * Math.PI : 0, w = on ? 1 : 0; c.save(); c.globalCompositeOperation = 'multiply'; c.translate(L[s].x + (m === 'x' ? Math.sin(b) * 26 * w : m === 'o' ? Math.cos(b) * 14 * w : 0), L[s].y + (j === 8 ? R + 24 - q.height * z / 2 : 0) + (m === 'y' ? -Math.abs(Math.sin(b)) * 26 * w : m === 'o' ? Math.sin(b) * 14 * w : 0)); c.rotate(m === 'm' ? Math.sin(b) * .2 * w : m === 'r' ? Math.sin(b) * .5 * w : Math.sin(b / 2) * .05 * w); c.scale(z, z); c.drawImage(q, -q.width / 2, -q.height / 2); c.restore(); });
    const lamp = (c, x, k) => { const g = c.createRadialGradient(x, 843, 4, x, 843, 46); g.addColorStop(0, '#ffd23c'); g.addColorStop(.42, '#ffd23c'); g.addColorStop(.5, 'rgba(255,210,60,.55)'); g.addColorStop(1, 'rgba(255,210,60,0)'); c.globalAlpha = k; c.fillStyle = g; c.fillRect(x - 46, 797, 92, 92); c.globalAlpha = 1; };
    return {
      bg(c) { D.fill(c, '#f2b72f'); }, lobbyControls: () => [{ id: 'start', l: 'Старт', main: 1 }],
      settings() {}, lobby() { stop(); used = []; sc = [0, 0]; shown = [0, 0]; side = 0; cur = -1; add = null; conf = []; },
      press(id) { if (id === 'start') { used = []; sc = [0, 0]; shown = [0, 0]; side = 0; pick(); } if (id === 'stop') halt(); if (/^m[1-5]$/.test(id) && H.phase === 'mark') give(+id[1]); },
      join(p) { if (H.phase === 'dance') H.to(p, ask()); },
      input(p, m) { if (H.phase === 'dance' && m.a >= 1 && m.a <= 5) p.a = m.a | 0; },
      key(e) { const n = +e.key; if (n >= 1 && n <= 5) { if (H.phase === 'pick') take(n - 1); else if (H.phase === 'mark') give(n); return true; } },
      click(x, y) {
        if (H.phase === 'lobby') return; L.forEach((m, s) => { if (Math.abs(x - m.dx) < 156 && Math.abs(y - m.dy) < 38) fix(s, x < m.dx ? -1 : 1); });
        const m = L[side]; if (H.phase === 'pick') for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * .4; if (near(x, y, m.x + 122 * Math.cos(a), m.y + 122 * Math.sin(a), 68) || near(x, y, m.bx[i], 843, 27)) return take(i); }
        if (H.phase === 'dance' && near(x, y, m.x, m.y, R)) playing = !playing;
      },
      draw(c, t, dt) {
        const ph = H.phase, u = t - H.t0, pic = k => im[k].naturalWidth && c.drawImage(im[k], 0, 0, 1920, 1080);
        if (ph === 'lobby') { pic('lobi'); H.qr(c, 1448, 104, 400, '#1b2f63', '#eceae6'); const n = H.n(); if (n) T(c, `${n} ${IG.plural(n, 'гість', 'гості', 'гостей')}`, 1555, 645, 54, '#1b2f63', { max: 620 }); return; }
        pic('gra'); const w = win();
        L.forEach((m, s) => {
          const act = s === side && ph !== 'fin';
          shown[s] = H.ease(shown[s], sc[s], dt || 0, 5); const on = add && add.s === s && t - add.t < 1.6, z = on ? 76 + 16 * Math.max(0, Math.sin((t - add.t) * 9)) : 76; c.save(); c.shadowColor = m.g; c.shadowBlur = 22; D.text(c, String(Math.round(shown[s])), m.dx, m.dy + 3, z, m.c, 'Tektur', { w: 700 }); c.restore();
          if (ph === 'fin') { drum(c, m, () => { c.save(); c.translate(m.x, m.y); const k = s === w || w < 0 ? 1 + .06 * Math.sin(t * 6) : .8; c.scale(k, k); T(c, String(sc[s]), 0, 8, 190, s === w || w < 0 ? NC[s] : '#8f8a80', { max: 340 }); c.restore(); }); T(c, w < 0 ? 'Нічия!' : s === w ? `${nm(s)}!` : nm(s), m.dx, 918, s === w || w < 0 ? 58 : 44, '#fff6e6'); if (s === w || w < 0) m.bx.forEach((x, i) => lamp(c, x, .5 + .5 * Math.sin(t * 9 - i * 1.2))); }
          else if (act && ph === 'spin') { const k = Math.min(1, u / SPIN); if (k < .75) { c.save(); c.globalAlpha = 1; nums(c, s, t, k * k * 26, 0); c.restore(); } else thing(c, s, cur, t, D.out(Math.min(1, (k - .75) * 4)), 0); }
          else if (act && cur >= 0) { thing(c, s, cur, t, 1, ph === 'dance' && playing); T(c, ph === 'mark' ? 'Оцінка від 1 до 5' : JOB[cur], m.dx, 918, 50, '#fff6e6'); }
          else { nums(c, s, t, 0, !act); if (act) T(c, 'Обирай номер', m.dx, 918, 50, '#fff6e6'); }
          m.bx.forEach((x, i) => { if (ph !== 'fin' && act && cur === s * 5 + i) lamp(c, x, ph === 'dance' && playing ? .6 + .4 * Math.abs(Math.cos(t * bpm / 60 * Math.PI)) : 1); T(c, String(i + 1), x, 844, 24, '#1a1510'); });
        });
        if (add && t - add.t < 2.2) { const k = Math.min(1, (t - add.t) * 3), m = L[add.s]; c.save(); c.globalAlpha = Math.min(1, (2.2 - t + add.t) * 3); c.translate(m.x, m.y - 40 * (t - add.t)); c.scale(D.out(k), D.out(k)); c.lineJoin = 'round'; c.font = `900 210px ${F}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 26; c.strokeStyle = '#1a1510'; c.strokeText('+' + add.n, 0, 0); c.fillStyle = '#ffd23c'; c.fillText('+' + add.n, 0, 0); c.restore(); }
        if (ph === 'fin') for (const q of conf) { q.y += q.v * (dt || 0); if (q.y > 1110) q.y = -30; c.save(); c.translate(q.x + Math.sin(t * 2 + q.a) * 30, q.y); c.rotate(t * 3 + q.a); c.fillStyle = q.c; c.fillRect(-q.s / 2, -q.s / 4, q.s, q.s / 2); c.restore(); }
      }
    };
  }
});
