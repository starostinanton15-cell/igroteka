/* Навпаки: один співає, екран крутить спів задом наперед, другий повторює й намагається впізнати пісню.
   Світ поділений лінією сцени: зверху рожевий бік співака, знизу синій бік того, хто повторює. Коли звук іде навпаки, перевертається весь екран. */
IG.game({
  id: 'navpaky', name: 'Навпаки', min: 2,
  theme: { bg: '#4a0f3f', ink: '#fff0cf', btn: '#ffc89f', bi: '#5a0a2e', acc: '#5fe0ff', font: 'Alumni Sans', body: 'Alumni Sans',
    css: `.b{border-radius:18px;font:900 54px/1 'Alumni Sans';text-transform:uppercase;padding:22px 54px 26px;background:linear-gradient(#fff0cf,#ffb199);box-shadow:0 9px 0 #9c1238}.b:active{transform:translateY(7px);box-shadow:0 2px 0 #9c1238}.b2{border-radius:18px;font:800 34px/1 'Alumni Sans';background:rgba(20,4,34,.72)}`,
    pcss: `body{background:linear-gradient(#b01f57,#4a0f3f 52%,#0b4fa8);font-size:23px}.tt,h1{text-transform:uppercase}h1{font-size:clamp(40px,13vw,62px);line-height:.95}.tt{font-size:clamp(70px,22vw,110px);line-height:.85}.b,.o{border-radius:16px;font:900 32px/1.05 'Alumni Sans'}.b{box-shadow:0 6px 0 #7a0c33}.b2{border-radius:16px}input{border-radius:16px;border:0}p{white-space:pre-line}` },
  join: { go: 'Виходжу на сцену' },
  settings: [{ k: 'n', t: 'num', l: 'Скільки раундів', d: 3, min: 1, max: 10 }, { k: 'len', t: 'num', l: 'Скільки секунд співати', d: 8, min: 3, max: 15 }, { k: 'k', t: 'num', l: 'На скільки шматків різати спів', d: 3, min: 1, max: 6 },
    { k: 'songs', t: 'rows', l: 'Пісні (співак обирає одну з трьох випадкових)', f: [{ k: 'l', l: 'Назва', max: 40, d: '' }, { k: 'w', t: 'area', l: 'Слова, які співак побачить на телефоні', rows: 2, d: [] }], d: [
      ['Ой у лузі червона калина', 'Ой у лузі червона калина похилилася,', 'Чогось наша славна Україна зажурилася'], ['Несе Галя воду', 'Несе Галя воду, коромисло гнеться,', 'А за нею Іванко, як барвінок, в\'ється'], ['Ти ж мене підманула', 'Ти ж мене підманула, ти ж мене підвела,', 'Ти ж мене, молодого, з ума-розуму звела'],
      ['Розпрягайте, хлопці, коні', 'Маруся, раз, два, три, калина,', 'Чорнявая дівчина в саду ягоди рвала'], ['Щедрик', 'Щедрик, щедрик, щедрівочка,', 'Прилетіла ластівочка'], ['Подоляночка', 'Десь тут була подоляночка,', 'Десь тут була молодесенька'], ['Цвіте терен', 'Цвіте терен, цвіте терен,', 'А цвіт опадає'], ['Ніч яка місячна', 'Ніч яка місячна, зоряна, ясная,', 'Видно, хоч голки збирай'],
      ['Ой чий то кінь стоїть', 'Ой чий то кінь стоїть,', 'Що сива гривонька'], ['Добрий вечір тобі', 'Добрий вечір тобі, пане господарю,', 'Радуйся! Ой радуйся, земле'], ['Ой ходить сон', 'Ой ходить сон коло вікон,', 'А дрімота коло плота'], ['Ой на горі два дубки', 'Ой на горі два дубки, два дубки,', 'Та й схилилися докупки']
    ].map(([l, ...w]) => ({ l, w })) }],
  make(H) {
    const D = IG.D, X = IG.sfx, F = 'Alumni Sans', HOT = ['#fff0cf', '#ffb199', '#9c1238'], ICE = ['#f2feff', '#8fdcff', '#0b3f9c'];
    let r = 0, A = null, C = null, og = null, parts = [], got = [], fin = null, i = 0, tok = 0, cur = null, song = null, trio = [], used = [], sung = [], score = [], won = false, turn = 0, wave = [], pt = 0, dur = 1, dir = 1, rec = false, amp = 0;
    // --- звук ---
    const buf = (n, R) => X.init().createBuffer(1, Math.max(1, n), R), ch = b => b.getChannelData(0);
    const flip = b => { const q = buf(b.length, b.sampleRate), s = ch(b), d = ch(q); for (let k = 0, n = b.length; k < n; k++) d[k] = s[n - 1 - k]; return q; };
    const cut = (b, k) => [...Array(k)].map((_, j) => { const n = b.length / k | 0, q = buf(n, b.sampleRate); ch(q).set(ch(b).subarray(j * n, (j + 1) * n)); return q; });
    const glue = L => { const q = buf(L.reduce((s, b) => s + b.length, 0), L[0].sampleRate); let at = 0; for (const b of L) { ch(q).set(ch(b), at); at += b.length; } return q; };
    const trim = b => { const d = ch(b), th = .015; let a = 0, z = d.length - 1; while (a < z && Math.abs(d[a]) < th) a++; while (z > a && Math.abs(d[z]) < th) z--; if (z - a < b.sampleRate * .3) return b; const q = buf(z - a, b.sampleRate); ch(q).set(d.subarray(a, z)); return q; };
    const peaks = b => { const d = ch(b), n = 76, s = Math.max(1, d.length / n | 0); let m = .05; const w = [...Array(n)].map((_, k) => { let v = 0; for (let j = k * s; j < (k + 1) * s && j < d.length; j += 8) v = Math.max(v, Math.abs(d[j])); m = Math.max(m, v); return v; }); return w.map(v => v / m); };
    const hush = () => { if (cur) try { cur.onended = null; cur.stop(); } catch (e) {} cur = null; wave = []; };
    const play = (b, d, end) => { hush(); wave = peaks(b); dir = d; dur = b.duration; pt = H.clock; const me = cur = H.playBuf(b, () => { if (cur !== me) return; cur = null; wave = []; end && end(); }); };
    // --- хід гри ---
    const girl = p => p && p.team === 0, up = s => String(s).toUpperCase(), mix = { id: 'mix', l: 'Інша пара' };
    const ask = p => H.to(p, { t: 'choice', h: 'Хто ти на сцені?', opts: [{ l: 'Дівчина', c: '#ffb199', i: '#5a0a2e' }, { l: 'Хлопець', c: '#8fdcff', i: '#08265c' }] });
    const wait = p => H.to(p, { t: 'msg', h: 'Ти в грі', p: 'Дивись на екран. Скоро почнемо.', me: 1 });
    const go = () => H.n() > 1 ? [{ id: 'start', l: 'Починаємо', main: 1 }] : [];
    const reset = () => { tok++; hush(); H.clear(); rec = false; og = fin = song = null; got = []; parts = []; i = 0; };
    const tell = () => { H.phone({ t: 'msg', h: 'Дивись на сцену', p: 'Зараз буде смішно.' }); H.to(A, { t: 'msg', h: 'Ти співаєш', p: 'Пісню обереш тут, на телефоні.', buzz: [60, 40, 60] }); H.to(C, { t: 'msg', h: 'Ти повторюєш', p: 'Вдягни навушники й увімкни гучну музику. Пісню тобі чути не можна!', buzz: [60, 40, 60] }); };
    const pair = () => { H.set('pair', [{ id: 'song', l: 'Обираємо пісню', main: 1 }, { id: 'swap', l: 'Поміняти ролями' }, mix]); turn = 0; tell(); };
    const pick = () => { reset(); if (H.n() < 2) { H.toast('Для пари потрібні двоє гравців'); return H.lobby(); } const old = [A, C], cnt = p => used.filter(q => q === p).length + (old.includes(p) && H.phase === 'pair' ? .5 : 0); const L = IG.shuffle(H.list()).sort((a, b) => cnt(a) - cnt(b)); [A, C] = L; pair(); };
    const choose = () => { const L = H.S.songs.filter(s => s.l), fresh = L.filter(s => !sung.includes(s.l)); trio = IG.shuffle(fresh.length >= 3 ? fresh : L).slice(0, 3); H.set('song', [mix]); if (!trio.length) { song = { l: 'Своя пісня', w: ['Співай, що хочеш'] }; return sing(); } H.to(A, { t: 'choice', h: 'Що співаєш?', p: 'Назву вголос не кажи!', opts: trio.map(s => s.l) }); };
    const sing = () => { H.set('sing', [mix]); H.to(A, { t: 'rec', h: song.l, p: (song.w && song.w.length ? song.w.join('\n') : 'Співай, як пам\'ятаєш'), len: H.S.len, auto: 1, ok: 'Записано' }); };
    const part = () => { turn = 1; rec = false; H.set('part', [{ id: 'hear', l: i ? `Слухаємо шматок ${i + 1}` : 'Слухаємо навпаки', main: 1 }, mix]); if (!i) H.to(C, { t: 'msg', h: 'Знімай навушники', p: 'Слухай уважно: зараз повторюватимеш.', buzz: [80] }); };
    const hear = () => { const k = tok; rec = false; H.set('part', [mix]); H.to(C, { t: 'msg', h: 'Слухай', p: `Шматок ${i + 1}, усього їх ${parts.length}` }); play(parts[i], -1, () => H.after(250, () => k === tok && H.phase === 'part' && echo())); };
    const echo = () => { H.set('echo', [{ id: 'hear', l: 'Послухати ще раз' }, mix]); H.to(C, { t: 'rec', h: `Шматок ${i + 1}`, p: 'Повтори те, що щойно звучало.', len: Math.ceil(parts[i].duration + 1.5), auto: 1, ok: 'Є!' }); };
    const guess = () => { turn = 0; H.set('guess', [{ id: 'yes', l: 'Вгадано!', main: 1 }, { id: 'no', l: 'Не вгадано' }, { id: 'again', l: 'Послухати ще раз' }]); H.phone({ t: 'msg', h: 'Тихо! Не підказуй', p: 'Чи впізнає власний спів?' }); H.to(C, { t: 'msg', h: 'Що це за пісня?', p: 'Кажи вголос!', buzz: [60, 40, 60] }); H.after(900, () => H.phase === 'guess' && !cur && play(fin, 1)); };
    const open = ok => { won = ok; used.push(A, C); sung.push(song.l); if (ok) C.score = (C.score || 0) + 1; r++; ok ? X.fan() : X.bad(); const last = r >= H.S.n; H.set('open', [{ id: last ? 'fin' : 'next', l: last ? 'Підсумок' : 'Наступна пара', main: 1 }, { id: 'orig', l: 'Послухати оригінал' }]); hush(); H.phone({ t: 'msg', h: song.l, p: ok ? `${C.name} отримує бал!` : 'Цього разу не впізнати.' }); H.after(1400, () => H.phase === 'open' && !cur && play(og, 1)); };
    const act = { start() { r = 0; used = []; sung = []; H.players.forEach(p => p.score = 0); pick(); }, mix: pick, next: pick, swap() { [A, C] = [C, A]; pair(); }, song: choose, hear, turn: guess, again() { play(fin, 1); }, yes() { open(true); }, no() { open(false); }, orig() { play(og, 1); },
      fin() { reset(); turn = 0; score = H.ranked().filter(p => p.score > 0); H.set('fin', [{ id: '_lobby', l: 'Грати ще', main: 1 }]); X.fan(); H.phone({ t: 'msg', h: score[0] ? `${score[0].name} чує навпаки` : 'Ніхто не впізнав', p: 'Дякуємо за гру!' }); } };
    // --- малювання ---
    const im = {}; for (const k of ['lobi', 'verh-m', 'verh-w', 'nyz-m', 'nyz-w']) { const q = im[k] = new Image(); q.src = `games/navpaky/${k}.jpg`; }
    const pic = (c, k, x, y, w, h) => im[k].complete && im[k].naturalWidth && c.drawImage(im[k], x, y, w, h);
    const memo = new Map();
    // Літери-декорації з товщиною, як у назві на заставці. Кожен напис малюється один раз
    const word = (s, z, pal, max) => {
      const id = [s, z, pal[0], max].join('|'); let k = memo.get(id); if (k) return k; if (memo.size > 90) memo.clear();
      k = document.createElement('canvas'); let g = k.getContext('2d'); g.font = `900 ${z}px '${F}'`; const w0 = g.measureText(s).width; if (max && w0 > max) z = z * max / w0; const w = Math.min(w0, max || w0), n = Math.max(3, Math.round(z * .11));
      k.width = Math.ceil(w + n * 2 + 12); k.height = Math.ceil(z * 1.25); k.w = w; k.up = z; g = k.getContext('2d'); g.font = `900 ${z}px '${F}'`; g.fillStyle = pal[2]; const x = n + 4, y = z;
      for (let j = n; j > 0; j--) g.fillText(s, x - j * .55, y + j * .35); const q = g.createLinearGradient(0, y - z * .7, 0, y); q.addColorStop(0, pal[0]); q.addColorStop(1, pal[1]); g.fillStyle = q; g.fillText(s, x, y); k.x = x; memo.set(id, k); return k;
    };
    const say = (c, s, x, y, z, pal, max, right) => { const k = word(up(s), z, pal, max); c.drawImage(k, right ? x - k.w - k.x : x - k.x, y - k.up); return k.w; };
    // Довга назва лягає у два рядки
    const two = s => { const w = s.split(' '); if (s.length < 11 || w.length < 2) return [s]; let b = 1, m = 1e9; for (let k = 1; k < w.length; k++) { const q = Math.max(w.slice(0, k).join(' ').length, w.slice(k).join(' ').length); if (q < m) { m = q; b = k; } } return [w.slice(0, b).join(' '), w.slice(b).join(' ')]; };
    const R = D.rnd(7), SP = [...Array(46)].map(() => [R(), R(), .4 + R(), R()]);
    const sparks = (c, t, s, col, y0, h) => { c.fillStyle = col; for (const [a, b, v, z] of SP) { const u = (b + t * .035 * v * (1 + amp)) % 1; c.globalAlpha = Math.sin(u * 3.14) * (.35 + .5 * z); c.beginPath(); c.arc(a * 1920 + Math.sin(t * v + z * 9) * 26, y0 + s * u * h, 1.6 + z * 3.4, 0, 7); c.fill(); } c.globalAlpha = 1; };
    let ang = 0, from = 0, t1 = -9, was = 0;
    const world = (c, t, top, bot) => {
      if (turn !== was) { from = ang; t1 = t; was = turn; X.whoosh(); }
      const u = Math.min(1, Math.max(0, (t - t1) / 1.1)), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; ang = from + (turn * Math.PI - from) * e;
      const s = Math.abs(Math.sin(ang)), k = Math.max(Math.abs(Math.cos(ang)) + s * 1080 / 1920, s * 1920 / 1080 + Math.abs(Math.cos(ang)));
      c.save(); c.translate(960, 540); c.rotate(ang); c.scale(k, k);
      // кожен світ дихає від лінії сцени й підтанцьовує в такт голосу
      const half = (g, y, a, ph) => { c.save(); c.transform(1.014, 0, Math.sin(t * 1.3 + ph) * .006 * (1 + 2 * a), 1.004 + .022 * a, 0, 0); pic(c, g, -960, y, 1920, 540.5); c.restore(); };
      half('nyz-' + bot, 0, turn ? amp : amp * .3, 2); half('verh-' + top, -540, turn ? amp * .3 : amp, 0);
      c.globalCompositeOperation = 'lighter'; for (const [x, col, q] of [[-540, '#ff2f7d', 0], [-140, '#ff9a3c', 2], [760, '#ffb04a', 4]]) D.glow(c, x, -530, 420, col, .1 + .07 * Math.sin(t * 1.7 + q) + .3 * amp * (turn ? .3 : 1)); D.glow(c, 0, 420, 620, '#19b6ff', .08 + .05 * Math.sin(t * 1.2) + .25 * amp * (turn ? 1 : .3));
      c.save(); c.translate(-960, 0); sparks(c, t, -1, '#ffd08a', 0, 540); sparks(c, t + 40, 1, '#9beaff', 0, 540); c.restore();
      const g = c.createLinearGradient(0, -26, 0, 26), a = .35 + .5 * amp + (rec ? .3 + .25 * Math.sin(t * 7) : 0); g.addColorStop(0, 'rgba(255,120,170,0)'); g.addColorStop(.5, `rgba(255,235,245,${Math.min(1, a)})`); g.addColorStop(1, 'rgba(70,200,255,0)'); c.fillStyle = g; c.fillRect(-960, -26, 1920, 52);
      c.restore(); return u >= 1;
    };
    // Голос біжить лінією сцени. Навпаки він біжить у другий бік
    const voice = (c, t) => { if (!wave.length) return; const n = wave.length, x0 = turn ? 860 : 40, f = (t - pt) / dur, col = turn ? '#c9f7ff' : '#fff0cf', gl = turn ? '#2fc4ff' : '#ff4f8e'; for (let j = 0; j < n; j++) { const q = dir < 0 ? 1 - j / n : j / n, on = q <= f, h = 8 + wave[dir < 0 ? n - 1 - j : j] * (on ? 118 : 46), x = x0 + j * 13.4; if (on) { c.globalAlpha = .35; D.box(c, x - 3, 540 - h / 2 - 5, 14, h + 10, 7, gl); c.globalAlpha = 1; } D.box(c, x, 540 - h / 2, 8, h, 4, on ? col : 'rgba(255,255,255,.3)'); } };
    return {
      bg(c) { D.fill(c, '#2a0a35'); },
      lobbyControls: go,
      lobby() { reset(); turn = was = 0; ang = from = 0; r = 0; H.after(60, () => H.list().forEach(p => p.team == null && ask(p))); },
      join(p) { if (p.bot && p.team == null) p.team = /[ая]( \d+)?$/i.test(p.name) ? 0 : 1; if (p.team !== 0 && p.team !== 1) { p.team = null; setTimeout(() => p.team == null && !p.gone && ask(p), 0); } if (H.phase === 'lobby') H.controls(go()); },
      leave(p) { if (H.phase === 'lobby') return H.controls(go()); if ((p === A || p === C) && !['open', 'fin'].includes(H.phase)) { H.toast(`${p.name} більше не грає. Беремо іншу пару`); pick(); } },
      tick(dt) { const n = wave.length, f = (H.clock - pt) / dur, a = n && f < 1 ? wave[Math.min(n - 1, Math.max(0, f * n | 0))] : rec ? .35 + .3 * Math.sin(H.clock * 5) : 0; amp = H.ease(amp, a, dt, 12); },
      press(id) { act[id] && act[id](); },
      async input(p, m) {
        const ph = H.phase;
        if (p.team == null && (m.a === 0 || m.a === 1)) { p.team = m.a; if (ph === 'lobby') wait(p); else H.to(p, { t: 'msg', h: 'Ти в грі', p: 'Дивись на сцену.' }); return; }
        if (ph === 'song' && p === A && trio[m.a]) { song = trio[m.a]; X.ok(); return sing(); }
        if (m.rs) { if ((ph === 'sing' && p === A) || (ph === 'echo' && p === C)) { hush(); rec = true; } return; }
        if (!m.audio || !m.bin || !((ph === 'sing' && p === A) || (ph === 'echo' && p === C))) return;
        const k = tok, at = i; let b; try { b = trim(await H.audio(m.bin)); } catch (e) { rec = false; H.toast('Запис не відкрився. Спробуйте ще раз'); if (k === tok && H.phase === ph) ph === 'sing' ? sing() : echo(); return; }
        if (k !== tok || H.phase !== ph || i !== at) return; rec = false;
        if (ph === 'sing') { og = b; parts = cut(flip(b), H.S.k); got = []; i = 0; X.ok(); return part(); }
        got.push(b); i++; X.pop(); if (i < parts.length) return part();
        fin = flip(glue(got)); H.set('done', [{ id: 'turn', l: 'Перевернути!', main: 1 }, mix]); H.to(C, { t: 'msg', h: 'Готово!', p: 'Зараз перевернемо й дізнаємось, що це було.' });
      },
      draw(c, t) {
        const ph = H.phase;
        if (ph === 'lobby') {
          pic(c, 'lobi', 0, 0, 1920, 1080); c.globalCompositeOperation = 'lighter'; [[255, 25, '#ff9a3c'], [1880, 40, '#ffb04a']].forEach(([x, y, q], j) => D.glow(c, x, y, 330, q, .22 + .12 * Math.sin(t * 1.6 + j * 2))); D.glow(c, 1150, 1000, 560, '#19b6ff', .1 + .07 * Math.sin(t * 1.1)); c.globalCompositeOperation = 'source-over';
          sparks(c, t, -1, '#ffd08a', 500, 500); sparks(c, t + 40, 1, '#9beaff', 560, 520); H.qr(c, 48, 738, 306, '#08041c', '#fff');
          const L = H.list(), N = L.length > 9 ? L.slice(-8) : L; let x = 400, y = 812; const put = s => { const w = Math.min(420, word(up(s), 70, ICE, 420).w); if (x + w > 1085) { x = 400; y += 74; } if (y > 965) return; x += say(c, s, x, y, 70, ICE, 420) + 34; }; N.forEach(p => put(p.name)); if (L.length > 9) put('+' + (L.length - 8)); return;
        }
        if (!A || !C) return; const best = ph === 'fin' && score[0], still = world(c, t, girl(best || A) ? 'w' : 'm', girl(ph === 'fin' ? (score[1] || C) : C) ? 'w' : 'm'); voice(c, t); if (!still) return;
        const top = (a, b, z = 280) => { const x = turn ? 1830 : 100, p = turn ? ICE : HOT; say(c, a, x, 318, z, p, turn ? 960 : 1000, turn); if (b) say(c, b, x, 452, 118, p, turn ? 960 : 1000, turn); };
        const low = (a, b) => { const x = turn ? 1830 : 100, p = turn ? HOT : ICE; say(c, a, x, 768, 150, p, 960, turn); if (b) say(c, b, x, 862, 78, p, 960, turn); };
        const lines = L => L.length > 1 ? (say(c, L[0], 100, 250, 230, HOT, 1000), say(c, L[1], 100, 448, 230, HOT, 1000)) : say(c, L[0], 100, 390, 300, HOT, 1000);
        if (ph === 'pair') { top(A.name, 'співає'); low(C.name, 'повторює навпаки'); }
        else if (ph === 'song') { top(A.name, 'обирає пісню'); low(C.name, 'вдягає навушники'); }
        else if (ph === 'sing') { top(A.name, rec ? 'співає' : 'бере мікрофон'); low(C.name, 'нічого не чує'); }
        else if (ph === 'part') { top(C.name, wave.length ? 'слухає навпаки' : i ? 'готується далі' : 'знімає навушники'); low(`Шматок ${i + 1}`); }
        else if (ph === 'echo') { top(C.name, 'повторює'); low(`Шматок ${i + 1}`); }
        else if (ph === 'done') top(C.name, 'що це було?');
        else if (ph === 'guess') { lines(['Що це', 'за пісня?']); low(C.name, 'вгадує'); }
        else if (ph === 'open') { lines(two(song.l)); low(C.name, won ? '+1 бал' : 'не впізнає себе'); }
        else if (ph === 'fin') { if (best) { top(best.name, 'чує навпаки'); score.slice(1, 4).forEach((p, j) => say(c, `${p.name}  ${p.score}`, 100, 720 + j * 104, 100, ICE, 900)); } else lines(['Ніхто', 'не впізнав']); }
      }
    };
  }
});
