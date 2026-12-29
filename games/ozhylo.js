/* Ожило!: від столу один художник, а його каракуля вистрибує з паперу живою.
   Безкоштовно: шерсть, очі й зуби вирощує games/ozhylo/zvir.js просто в браузері.
   Нейромережа: той самий хід, але звіра малює Gemini. Ключ лежить лише в браузері ведучого, картинок не більше за ліміт. */
IG.game({
  id: 'ozhylo', name: 'Ожило!', min: 1,
  theme: { bg: '#fcfbfc', ink: '#17120f', btn: '#ff7a14', bi: '#17120f', acc: '#0a4dff', font: 'Shantell Sans', body: 'Shantell Sans',
    css: `.b{border:7px solid #17120f;border-radius:30px 22px 34px 20px/24px 34px 20px 30px;font:900 50px/1 'Shantell Sans';padding:20px 46px 24px;background:#ff7a14}.b2{border:4px solid #17120f;border-radius:20px 26px 18px 24px;background:#fff;color:#17120f;font:800 28px/1 'Shantell Sans'}[data-phase=lobby] #bar{left:360px;right:auto;bottom:26px;padding:0}`,
    pcss: `.b,.o{border:5px solid #17120f;border-radius:24px 18px 26px 16px/18px 26px 16px 24px;font-size:26px}input{border-width:5px;border-radius:18px 24px 16px 22px}.tt{font-size:clamp(56px,19vw,92px);color:#ff7a14}#dw{border:5px solid #17120f;border-radius:14px;box-shadow:none;width:min(100%,46dvh);margin:0 auto}h1{font-size:clamp(28px,8.5vw,42px)}.pal .wd{border-radius:14px}` },
  join: { ph: 'Назва столу', go: 'Я малюю' },
  settings: [{ k: 'mode', t: 'sel', l: 'Хто оживляє малюнки', d: 'free', o: [['free', 'Сама гра, безкоштовно'], ['ai', 'Нейромережа, платно']] }, { k: 'key', t: 'pass', l: 'Ключ Gemini API (лишається тільки в цьому браузері)', d: '' }, { k: 'lim', t: 'num', l: 'Не більше картинок нейромережі за вечір', d: 15, min: 1, max: 100 },
    { k: 'sec', t: 'num', l: 'Секунд на малюнок', d: 60, min: 15, max: 300 }, { k: 'w', t: 'area', l: 'Кого малюємо, по одному на раунд', rows: 6, d: ['Кіт, який усе бачив', 'Найкращий танцюрист цього залу', 'Начальник у понеділок', 'Звір, якого ще не відкрили', 'Той, хто з\'їв останній шматок торта'] },
    { k: 'parts', t: 'area', l: 'Фінал: шматочки спільної картини, по одному на стіл', rows: 6, d: ['Іменинний торт', 'Гість, який танцює', 'Музикант', 'Кіт під столом', 'Повітряна куля', 'Подарунок'] }, { k: 'cap', t: 'txt', l: 'Напис на фінальній картині', d: 'Ми це намалювали!', max: 34 }],
  make(H) {
    const D = IG.D, X = IG.sfx, F = 'Shantell Sans', K = '#17120f', OR = '#ff7a14', PAP = '#fcfbfc', CL = ['#141414', '#ff7a14', '#1f5eff', '#ff2f92', '#ffb400', '#19b48a', '#8a4b22'], MODEL = 'gemini-nano-banana-2.1';
    let r = 0, sh = new Map(), items = [], i = 0, tok = 0, fin = null, last = false, task = '', drops = [];
    // Легкий режим: якщо дві секунди поспіль менше 24 кадрів, зменшуємо чіткість, а потім і кількість рухів
    let lite = 0, seen = 0, fr = 0, ft = 0; const pace = busy => { const n = performance.now(), d = n - seen; seen = n; if (!busy || d > 700) return; fr++; ft += d; if (ft < 2000) return; if (fr / ft < .024 && lite < 2) { lite++; H.scale(lite > 1 ? .5 : .67); } fr = ft = 0; };
    const im = {}; for (const k of ['lobi', 'dira']) { const q = im[k] = new Image(); q.src = `games/ozhylo/${k}.jpg`; }
    const Z = () => IG.zvir, up = s => String(s).toUpperCase(), wait = ms => new Promise(q => setTimeout(q, ms));
    // --- лічильник платних картинок: новий вечір починається через 12 годин ---
    const LK = 'ig:ozhylo:ai', cnt = () => { let q = null; try { q = JSON.parse(localStorage.getItem(LK)); } catch (e) {} return q && Date.now() - q.t < 432e5 ? q : { t: Date.now(), n: 0 }; }, left = () => Math.max(0, H.S.lim - cnt().n), spend = () => { const q = cnt(); q.n++; localStorage.setItem(LK, JSON.stringify(q)); };
    const ai = () => H.S.mode === 'ai' && H.S.key; let warned = false;
    const note = () => H.note(ai() ? `Картинок нейромережі лишилось: ${left()} з ${H.S.lim}` : '');
    const gemini = async (jpg, text, ratio) => {
      if (!ai()) return null; if (left() < 1) { if (!warned) { warned = true; H.toast('Ліміт картинок на вечір вичерпано. Далі оживляє сама гра'); } return null; }
      spend(); note(); const body = { contents: [{ parts: [{ text }, { inline_data: { mime_type: 'image/jpeg', data: jpg } }] }], generationConfig: { responseModalities: ['IMAGE'], responseFormat: { image: { aspectRatio: ratio } } } };
      const ask = async b => { const c = new AbortController(), t = setTimeout(() => c.abort(), 60000); try { return await fetch(`https://generativelanguage.googleapis.com/v1/models/${MODEL}:generateContent`, { method: 'POST', signal: c.signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': H.S.key.trim() }, body: JSON.stringify(b) }).then(async q => ({ s: q.status, j: await q.json().catch(() => ({})) })); } finally { clearTimeout(t); } };
      try { let q = await ask(body); if (q.s === 400 && !/api.?key/i.test(JSON.stringify(q.j))) { delete body.generationConfig; q = await ask(body); }
        if (q.s !== 200) { H.toast(q.s === 400 || q.s === 401 || q.s === 403 ? 'Нейромережа не прийняла ключ. Оживляє сама гра' : q.s === 429 ? 'Нейромережа просить зачекати або поповнити рахунок. Оживляє сама гра' : 'Нейромережа не відповіла. Оживляє сама гра'); return null; }
        const P = (((q.j.candidates || [])[0] || {}).content || {}).parts || [], d = P.filter(x => !x.thought).map(x => x.inlineData || x.inline_data).filter(Boolean).pop(); if (!d) return null; const pic = new Image(); pic.src = `data:${d.mimeType || d.mime_type || 'image/png'};base64,${d.data}`; await pic.decode(); return pic;
      } catch (e) { H.toast('Нейромережа не відповіла. Оживляє сама гра'); return null; }
    };
    const b64 = k => k.toDataURL('image/jpeg', .9).split(',')[1];
    const revive = async (it, k) => { const pic = await gemini(b64(it.s.cv), `This is a naive finger drawing made by a party guest. Bring it to life as a real three-dimensional character in the style of a top animated feature film. The subject: "${it.task}". Keep exactly the same pose, silhouette, wrong proportions, number of limbs, facial features and colours as in the drawing, do not correct any mistakes, that is the joke. Rich fur, skin or fabric textures, shiny lively eyes, joyful expression. Full figure inside the frame on a plain pure white background, no floor, no shadow, no text.`, '1:1'); if (k !== tok) return; let b = null; if (pic) { b = Z().cut(pic, it.i); if (!b) { it.pic = pic; b = Z().make(it.s.cv, it.i); } } it.b = b || Z().make(it.s.cv, it.i); it.ok = 1; };
    // --- хід гри ---
    const ask = p => { if (!sh.has(p)) sh.set(p, D.sheet(560, 560, '#ffffff')); H.to(p, { t: 'draw', timer: 1, h: p.job || task, colors: CL, paper: '#ffffff', can: 1, ok: 'Папір щось ворушиться' }); };
    const go = f => { tok++; last = f; fin = null; items = []; sh = new Map(); drops = []; task = f ? 'Разом малюємо одну картину' : H.S.w[r % Math.max(1, H.S.w.length)] || 'Хто завгодно'; H.list().forEach((p, k) => { p.fin = 0; p.job = f && H.S.parts.length ? H.S.parts[k % H.S.parts.length] : null; }); H.set('go', [{ id: 'stop', l: 'Час вийшов', main: 1 }]); H.timer(H.S.sec, stop); H.list().forEach(ask); X.go(); note(); };
    const stop = async () => {
      if (H.phase !== 'go') return; H.stopTimer(); const k = tok; H.set('wait', []); H.phone({ t: 'msg', h: 'Тихо!', p: 'Папір ворушиться…' }); X.drum(1.4); await wait(500); if (k !== tok) return; // останні штрихи ще летять
      items = [...sh.entries()].filter(e => e[1].n > 1).map(([p, s], q) => ({ p, s, i: q, task: p.job || task })); if (!items.length) { H.toast('Ще ніхто нічого не намалював'); return go(last); }
      if (last) return finale(k); r++; i = 0; H.set('show', []); show();
      for (const it of items) { if (k !== tok) return; ai() ? revive(it, k) : await revive(it, k); await wait(60); }
    };
    const show = () => { const it = items[i]; it.t = H.clock; it.pop = 0; H.controls([]); X.drum(1.5); };
    const gifts = async it => { if (it.p.bot) return; const bin = await H.jpeg(480, 480, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 480, 480); Z().draw(g, it.b, 240, 455, 420, 2.2, { w: 430, e: 0, awake: 1 }); }); H.to(it.p, { t: 'msg', h: 'Ожило!', p: 'Забирай собі.', bin, save: 'ozhylo', buzz: [80, 40, 160] }); };
    const splash = (x, y, n) => { const C = ['#0a4dff', '#ff0a8c', '#ffb800', OR]; for (let q = 0; q < n; q++) { const a = Math.random() * 6.3, v = 300 + Math.random() * 1100; drops.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 350, r: 5 + Math.random() * 20, c: C[q % 4], l: 1 }); } };
    const finale = async k => { fin = { t: H.clock, pic: null, busy: !!ai() }; H.set('fin', []); H.phone({ t: 'msg', h: 'Це ваша картина', p: 'Дивись на екран.' }); for (const it of items) { it.b = Z().make(it.s.cv, it.i); it.pop = H.clock; X.pop(); await wait(260); if (k !== tok) return; }
      X.fan(); const btn = () => H.controls([{ id: 'save', l: 'Зберегти картину', main: 1 }, { id: 'round', l: 'Ще раунд' }]); btn(); if (!ai()) return;
      const n = Math.min(12, items.length), q = Math.ceil(Math.sqrt(n)), m = document.createElement('canvas'); m.width = q * 400; m.height = Math.ceil(n / q) * 400; const g = m.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, m.width, m.height); items.slice(0, n).forEach((it, j) => g.drawImage(it.s.cv, (j % q) * 400, (j / q | 0) * 400, 400, 400));
      const pic = await gemini(b64(m), `These are naive finger drawings made by party guests: ${items.slice(0, n).map(x => x.task).join(', ')}. Combine all of them into one joyful party scene in the style of a top animated feature film. Every drawn thing must be recognisable and keep its funny wrong proportions and colours. Bright, rich textures, warm light, wide shot that fills the frame, a calm area along the bottom for a caption. No text.`, '16:9'); if (k !== tok) return; fin.busy = false; if (pic) { fin.pic = pic; fin.pt = H.clock; X.fan(); } };
    const act = { start() { r = 0; warned = false; if (H.S.mode === 'ai' && !H.S.key) H.toast('Ключ нейромережі не вписаний. Оживляє сама гра'); go(false); }, stop, next() { if (i < items.length - 1) { i++; show(); } else act.all(); }, all() { items = items.filter(x => x.b); if (!items.length) return; H.set('all', [{ id: 'round', l: 'Наступний раунд', main: 1 }, { id: 'final', l: 'Фінал: спільна картина' }]); items.forEach((x, k) => x.pop = H.clock + k * .12); X.fan(); }, round() { go(false); }, final() { go(true); },
      save() { const q = H.q, l = lite, k = document.querySelector('#cv'); lite = 0; H.scale(1); const c = k.getContext('2d'); D.fill(c, PAP); game.draw(c, H.clock, 0); const a = document.createElement('a'); a.href = k.toDataURL('image/jpeg', .93); a.download = 'ozhylo.jpg'; a.click(); lite = l; H.scale(q); } };
    // --- малювання ---
    // Рамка від руки: лінія трохи тремтить, як справжній маркер
    const frame = (c, x, y, w, h, lw, seed, t) => { const R = D.rnd(seed * 31 + 7 + (t || 0)), j = () => (R() - .5) * lw * .9; c.strokeStyle = K; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round'; for (const [a, b, e, f] of [[x, y, x + w, y], [x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y]]) { c.beginPath(); c.moveTo(a + j(), b + j()); c.quadraticCurveTo((a + e) / 2 + j() * 1.6, (b + f) / 2 + j() * 1.6, e + j(), f + j()); c.stroke(); } };
    const sheet = (c, it, x, y, z, o = {}) => { c.save(); c.translate(x + z / 2, y + z / 2); c.rotate(o.r || 0); c.fillStyle = 'rgba(50,40,60,.07)'; for (const k of [4, 9, 15]) c.fillRect(-z / 2 - k * .4, -z / 2 + k, z + k * .8, z); c.fillStyle = '#fff'; c.fillRect(-z / 2, -z / 2, z, z); if (it.s) c.drawImage(it.s.cv, -z / 2, -z / 2, z, z); frame(c, -z / 2, -z / 2, z, z, Math.max(4, z * .014), it.i + 1, o.q); c.restore(); };
    const T = (c, s, x, y, z, f = K, o = {}) => D.text(c, s, x, y, z, f, F, o);
    const crowd = (c, L, t, y0, y1, names) => { const N = [], n = L.length, rows = n <= 5 ? 1 : n <= 12 ? 2 : n <= 21 ? 3 : 4, per = Math.ceil(n / rows), gap = (y1 - y0) / rows; for (let q = 0; q < rows; q++) { const R = L.slice(q * per, (q + 1) * per), w = 1800 / Math.max(R.length, rows > 1 ? per * .85 : 2.4), h = (gap - (names ? 60 : 14)) * (rows > 1 ? .87 : .92); R.forEach((it, k) => { const u = t - it.pop; if (u < 0) return; const x = 960 + (k - (R.length - 1) / 2) * w, y = y0 + gap * (q + 1) - (names ? 46 : 14); Z().draw(c, it.b, x, y, Math.min(h, 640), t, { w: w * .96, k: D.out(Math.min(1, u * 1.3)), lite: lite > 1 }); if (names) N.push([it.p.name, x, y + 34, w]); }); } for (const [s, x, y, w] of N) T(c, s, x, y, Math.min(40, w * .15), K, { max: w * .92, s: PAP, lw: 10 }); };
    const fly = (c, dt) => { for (const q of drops) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 1900 * dt; q.l -= dt * .7; if (q.l > 0) { const a = Math.atan2(q.vy, q.vx), s = Math.min(2.4, 1 + Math.hypot(q.vx, q.vy) / 1100); c.fillStyle = q.c; c.beginPath(); c.ellipse(q.x, q.y, q.r * s, q.r / Math.sqrt(s), a, 0, 7); c.fill(); } } drops = drops.filter(q => q.l > 0 && q.y < 1200); };
    const game = {
      bg(c) { D.fill(c, PAP); }, init: () => new Promise(q => { const s = document.createElement('script'); s.src = 'games/ozhylo/zvir.js'; s.onload = q; s.onerror = q; document.head.append(s); }),
      lobbyControls: () => H.n() ? [{ id: 'start', l: 'Малюємо!', main: 1 }] : [], settings: note,
      lobby() { tok++; if (lite) { lite = 0; H.scale(1); } items = []; fin = null; sh = new Map(); r = 0; note(); }, join(p) { if (H.phase === 'lobby') H.controls(this.lobbyControls()); if (H.phase === 'go') { if (last && H.S.parts.length && !p.job) p.job = H.S.parts[H.n() % H.S.parts.length]; ask(p); } }, leave(p) { if (H.phase === 'lobby') H.controls(this.lobbyControls()); if (H.phase === 'go') sh.delete(p); },
      fast(p, m) { if ((H.phase === 'go' || H.phase === 'wait') && m.st && sh.has(p)) sh.get(p).add(m.st); },
      input(p, m) { if (H.phase === 'go' && m.fin) { p.fin = 1; X.pop(); if (H.list().every(q => q.bot || q.fin) && H.list().some(q => !q.bot)) stop(); } },
      tick() { if (H.phase !== 'show') return; const it = items[i]; if (it && !it.pop && it.b && H.clock - it.t > 1.7) { it.pop = H.clock; X.boom(); X.tone(420, .28, { to: 1300, v: .2, type: 'triangle', at: .12 }); splash(1350, 560, 46); gifts(it); H.controls([{ id: 'next', l: i < items.length - 1 ? 'Наступний' : 'Усі разом', main: 1 }]); } },
      press(id) { act[id] && act[id](); },
      draw(c, t, dt) {
        const ph = H.phase, q = (t * 7 | 0) % 3; pace(ph === 'all' || ph === 'fin' || (ph === 'show' && items[i] && items[i].pop && items.every(x => x.b)));
        if (ph === 'lobby') { if (im.lobi.naturalWidth) c.drawImage(im.lobi, 0, 0, 1920, 1080); H.qr(c, 33, 681, 304, K, PAP); const L = H.list(), N = L.length > 5 ? L.slice(-4) : L; N.forEach((p, k) => T(c, p.name, 40, 400 + k * 54, 46, K, { a: 'left', max: 320 })); if (L.length > 5) T(c, `і ще ${L.length - 4}`, 40, 400 + 4 * 54, 46, OR, { a: 'left' }); return; }
        if (ph === 'go' || ph === 'wait') {
          const A = ph === 'go' ? H.list().map((p, k) => ({ p, s: sh.get(p), i: k })) : [...sh.entries()].map(([p, s], k) => ({ p, s, i: k })), n = Math.min(28, A.length), k = n <= 4 ? Math.max(1, n) : n <= 10 ? Math.ceil(n / 2) : n <= 21 ? Math.ceil(n / 3) : Math.ceil(n / 4), rows = Math.ceil(n / k) || 1, z = Math.min(1800 / k - 44, 850 / rows - 74);
          T(c, up(task), 90, 96, 96, K, { a: 'left', max: 1500 }); if (ph === 'go') T(c, Math.ceil(H.left), 1830, 98, 130, H.left <= 10 ? '#ff0a8c' : OR, { a: 'right' });
          A.slice(0, n).forEach((it, j) => { const row = j / k | 0, m = Math.min(k, n - row * k), x = 960 + (j % k - (m - 1) / 2) * (z + 44) - z / 2, y = 186 + (850 - rows * (z + 74)) / 2 + row * (z + 74), sk = ph === 'wait' ? Math.sin(t * 38 + j) * .02 : 0; sheet(c, it, x, y, z, { q, r: ((j * 7) % 5 - 2) * .006 + sk }); T(c, it.p.job && last ? it.p.job : it.p.name, x + z / 2, y + z + 36, Math.min(42, z * .14), it.p.fin ? OR : K, { max: z }); }); return;
        }
        if (ph === 'show') {
          const it = items[i]; if (!it) return; const u = it.pop ? t - it.pop : 0, s = t - it.t;
          if (it.pop && im.dira.naturalWidth) { c.save(); if (u < .2) { c.beginPath(); c.arc(1350, 560, 7500 * u, 0, 7); c.clip(); } c.drawImage(im.dira, 0, 0, 1920, 1080); c.restore(); }
          const m = it.pop ? D.out(Math.min(1, u * 1.6)) : 0, z = 760 - 230 * m, sx = 580 - 490 * m, sy = 120 + 70 * m, sk = it.pop ? 0 : Math.sin(t * 44) * Math.min(.035, s * .02); sheet(c, it, sx + (it.pop ? 0 : Math.sin(t * 61) * Math.min(7, s * 4)), sy, z, { q, r: -.035 * m + sk });
          T(c, it.p.name, sx + z / 2, sy + z + 90, 92 - 12 * m, K, { max: 860 - 200 * m }); if (!it.pop && s > 5) T(c, 'Оживає' + '.'.repeat(1 + (t * 2 | 0) % 3), 960, 1010, 54, OR);
          if (it.pop) { if (it.pic) { const w = 760 * D.out(Math.min(1, u * 1.2)); c.save(); c.translate(1350, 560); c.rotate(.03); c.drawImage(it.pic, -w / 2, -w / 2, w, w); frame(c, -w / 2, -w / 2, w, w, 10, 3, q); c.restore(); } else { const a = Math.min(1, u / .75), j = Math.sin(a * 3.14) * 210; Z().draw(c, it.b, 1350, 800 + 215 * a, 800, t, { w: 960, k: .35 + .65 * D.out(Math.min(1, u * 1.25)), up: j, e: Math.min(1, u), lite: lite > 1 }); } } fly(c, Math.min(.05, dt || 0)); return;
        }
        if (ph === 'all') { T(c, up(items[0] ? items[0].task : ''), 960, 92, 92, K, { max: 1760 }); crowd(c, items, t, 160, 1060, true); return; }
        if (ph === 'fin' && fin) { if (fin.pic) { const u = Math.min(1, (t - fin.pt) / 1.1); if (u < 1) crowd(c, items.filter(x => x.pop), t, 200, 1070); c.save(); c.beginPath(); c.arc(960, 540, 1200 * u * u, 0, 7); c.clip(); D.cover(c, fin.pic, 0, 0, 1920, 1080); c.restore(); D.text(c, up(H.S.cap), 960, 985, 120, '#fff', F, { max: 1760, s: K, lw: 26 }); return; } T(c, up(H.S.cap), 960, 118, 150, OR, { max: 1760, s: K, lw: 24 }); crowd(c, items.filter(x => x.pop), t, 215, 1070); }
      }
    };
    return game;
  }
});
