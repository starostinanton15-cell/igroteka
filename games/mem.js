/* Повтори мем: на екрані мем, троє гостей знімають своє лице, зал кричить, хто схожий, ведучий тисне на фото. */
IG.game({
  id: 'mem', name: 'Повтори мем', min: 1, fonts: ['Podkova', 'Prata', 'Seymour One'],
  theme: { bg: '#de2b26', ink: '#efe4c8', btn: '#191512', bi: '#efe4c8', acc: '#191512', font: 'Old Standard TT', body: 'Podkova',
    css: `.b{border-radius:0;font:700 46px/1 'Old Standard TT';padding:20px 44px 24px;background:#191512;color:#efe4c8;clip-path:polygon(1% 6%,99% 0,100% 93%,2% 100%)}.b:active{transform:scale(.96)}.b2{border-radius:0;font:700 26px/1 Podkova;background:#efe4c8;color:#191512}#bar{left:auto;right:28px;bottom:24px;padding:0}#bar [data-c^=w]{display:none}`,
    pcss: `body{background:#de2b26;font-size:21px}h1{font:700 clamp(32px,9.5vw,46px)/1.05 'Old Standard TT'}.tt{font:700 clamp(54px,17vw,84px)/.95 'Old Standard TT'}.b{border-radius:0;font:700 30px/1 'Old Standard TT';background:#191512;color:#efe4c8;clip-path:polygon(1% 6%,99% 0,100% 93%,2% 100%)}.b2{border-radius:0;background:#efe4c8;color:#191512;border:0}#bx,#bx *{box-sizing:border-box;max-width:100%}#bx .row{width:100%}#bx .row button{flex:1 1 0;min-width:0;padding-left:6px;padding-right:6px;font-size:24px}#bx label{width:100%}.shot{box-sizing:border-box;width:94%;border:9px solid #efe4c8;border-radius:0;transform:rotate(-1.2deg)}input{border-radius:0;border:0;background:#efe4c8}` },
  join: { go: 'Я граю' },
  settings: [{ k: 'own', t: 'imgs', l: 'Додати свої меми, можна багато одразу', d: [] }, { k: 'mix', t: 'bool', l: 'Грати й на готових мемах', d: true }, { k: 'n', t: 'num', l: 'Скільки мемів за гру', d: 6, min: 1, max: 40 }, { k: 'k', t: 'num', l: 'Скільки людей повторює', d: 3, min: 1, max: 3 }, { k: 'sec', t: 'num', l: 'Секунд на фото', d: 30, min: 10, max: 90 }],
  make(H) {
    const D = IG.D, X = IG.sfx, CR = '#efe4c8', BK = '#191512', SET = [1, 2, 3, 4, 5, 6].map(i => `games/mem/mem${i}.jpg`);
    let r = 0, pool = [], who = [], sh = {}, win = null, log = [], rect = [];
    // --- вирізки заставки: [файл, x, y] на затвердженій картинці ---
    const im = {}, pic = (c, k, x, y) => { const q = im[k]; if (q.naturalWidth) c.drawImage(q, x, y); };
    const T = [['t0', 515, 0], ['t1', 721, 32], ['t2', 868, 13], ['t3', 1032, 16], ['t4', 1184, 38], ['t5', 1332, 7]], L = [['m1', 231, 192, 639, 755], ['e', 841, 203, 445, 745], ['m2', 1277, 169, 637, 786]], F = { m1: [['m1-1', 340, 267, 498, 447]], e: [['e-1', 907, 282, 364, 126], ['e-2', 933, 524, 238, 183]], m2: [['m2-1', 1342, 264, 494, 478]] };
    for (const k of ['papir', ...[...T, ...L, ...Object.values(F).flat()].map(q => q[0])]) { im[k] = new Image(); im[k].src = `games/mem/${k}.${k === 'papir' ? 'jpg' : 'webp'}`; }
    // --- папір: рваний край, газетне фото, літери-вирізки ---
    const torn = (g, x, y, w, h, R, j) => { g.beginPath(); const P = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(p => [p[0] + (R() - .5) * j * 4, p[1] + (R() - .5) * j * 4]); P.forEach((p, i) => { const q = P[(i + 1) % 4], n = 26; for (let k = 0; k < n; k++) g.lineTo(p[0] + (q[0] - p[0]) * k / n + (R() - .5) * j, p[1] + (q[1] - p[1]) * k / n + (R() - .5) * j); }); g.closePath(); };
    // Будь-яке фото стає вирізкою з чорно-білого журналу
    const clip = (src, w, h, seed, fit) => {
      const iw = src.naturalWidth || src.width, ih = src.naturalHeight || src.height; if (fit) { const k = Math.min(w / iw, h / ih); w = Math.round(iw * k); h = Math.round(ih * k); }
      const p = document.createElement('canvas'); p.width = w; p.height = h; const a = p.getContext('2d', { willReadFrequently: true }); a.fillStyle = '#fff'; a.fillRect(0, 0, w, h); D.cover(a, src, 0, 0, w, h);
      const d = a.getImageData(0, 0, w, h), q = d.data, hs = new Uint32Array(256); for (let i = 0; i < q.length; i += 4) hs[q[i] = q[i] * .3 + q[i + 1] * .59 + q[i + 2] * .11 | 0]++;
      let lo = 0, hi = 255, s = 0; const cut = w * h * .015; while (lo < 120 && (s += hs[lo]) < cut) lo++; s = 0; while (hi > 135 && (s += hs[hi]) < cut) hi--;
      for (let i = 0, n = 0; i < q.length; i += 4, n++) { const x = n % w, y = n / w | 0, dot = Math.sin((x + y) * .9) * Math.sin((x - y) * .9); let v = Math.max(0, Math.min(1, (q[i] - lo) / (hi - lo))); v = Math.max(0, Math.min(1, v + dot * .16 * (1 - Math.abs(v - .5)))); q[i] = 25 + v * 212; q[i + 1] = 21 + v * 204; q[i + 2] = 18 + v * 178; }
      a.putImageData(d, 0, 0); const m = 34, k = document.createElement('canvas'); k.width = w + m * 2; k.height = h + m * 2; const g = k.getContext('2d'); let R = D.rnd(seed); g.shadowColor = 'rgba(60,0,0,.5)'; g.shadowBlur = 12; g.shadowOffsetY = 8; torn(g, m - 9, m - 9, w + 18, h + 18, R, 5); g.fillStyle = CR; g.fill(); g.shadowColor = 'transparent'; g.save(); torn(g, m + 3, m + 3, w - 6, h - 6, R, 3); g.clip(); g.drawImage(p, m, m); g.restore(); return k;
    };
    const memo = new Map(), word = (s, z, max) => {
      s = String(s); const id = [s, z, max].join('|'); if (memo.has(id)) return memo.get(id); if (memo.size > 60) memo.clear(); const R = D.rnd([...s].reduce((a, x) => a * 31 + x.charCodeAt(0) >>> 0, 7)), k = document.createElement('canvas'); let g = k.getContext('2d');
      const FT = ["700 @px 'Old Standard TT'", '800 @px Podkova', '400 @px Prata', "400 @px 'Seymour One'"], A = [...s].map(ch => { const f = FT[R() * 3.4 | 0].replace('@', z | 0); g.font = f; const w = g.measureText(ch).width; return ch === ' ' ? { w: z * .32 } : { ch, f, w: w + z * .3, h: z * (1.12 + R() * .16), dy: (R() - .5) * z * .13, a: (R() - .5) * .16, inv: R() < .22, sd: R() * 1e6 | 0 }; });
      const W = A.reduce((a, b) => a + b.w + z * .03, 0), q = Math.min(1, max / W), p = z * .3; k.width = Math.ceil((W + 2 * p) * q); k.height = Math.ceil((z * 1.5 + 2 * p) * q); g = k.getContext('2d'); g.scale(q, q); let x = p;
      for (const o of A) { if (o.ch) { g.save(); g.translate(x + o.w / 2, p + z * .75 + o.dy); g.rotate(o.a); g.shadowColor = 'rgba(60,0,0,.5)'; g.shadowBlur = 8; g.shadowOffsetY = z * .05; torn(g, -o.w / 2, -o.h / 2, o.w, o.h, D.rnd(o.sd), z * .022); g.fillStyle = o.inv ? BK : CR; g.fill(); g.shadowColor = 'transparent'; g.fillStyle = o.inv ? CR : BK; g.font = o.f; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.ch, 0, z * .05); g.restore(); } x += o.w + z * .03; } memo.set(id, k); return k;
    };
    const say = (c, s, x, y, z, max, k = 1, a = 0) => { const q = word(s, z, max || 1800); c.save(); c.translate(x, y); c.rotate(a); c.scale(k, k); c.drawImage(q, -q.width / 2, -q.height / 2); c.restore(); };
    const put = (c, q, x, y, k, a) => { if (!q) return; c.save(); c.translate(x, y); c.rotate(a); c.scale(k, k); c.drawImage(q, -q.width / 2, -q.height / 2); c.restore(); };
    const crown = (c, x, y, s, a) => D.at(c, x, y, a, s, () => { c.shadowColor = 'rgba(60,0,0,.5)'; c.shadowBlur = 10; c.shadowOffsetY = 6; D.poly(c, [-104, 52, -118, -48, -58, 2, -4, -84, 54, 0, 116, -52, 102, 54], CR); c.shadowColor = 'transparent'; D.poly(c, [-94, 43, -105, -28, -55, 14, -3, -64, 51, 12, 103, -32, 92, 44], '#f0b429'); for (const p of [[-60, 28], [0, 26], [58, 28]]) D.dot(c, p[0], p[1], 8, BK); });
    // Паперовий мультик: рух стрибає 8 разів на секунду
    const st = t => Math.floor(t * 8) / 8, slap = u => 1 + .5 * Math.max(0, 1 - u * 7);
    // --- меми ---
    const memes = () => { const a = H.S.own || []; return a.length && !H.S.mix ? a : [...a, ...SET]; }, big = {}, cur = () => { const s = pool[r]; if (!s) return null; if (!big[s]) { const q = H.img(s); if (q) big[s] = clip(q, 900, 770, 11 + r * 7, 1); } return big[s]; };
    // --- хід гри ---
    const go = () => H.n() ? [{ id: 'start', l: 'Старт', main: 1 }] : [], left = () => who.filter(p => sh[p.i]);
    const round = () => {
      sh = {}; win = null; rect = []; who = H.list().slice().map(p => [p.pl || 0, Math.random(), p]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, H.S.k).map(x => x[2]).sort((a, b) => a.i - b.i); if (!who.length) { H.toast('Немає кому повторювати'); return H.lobby(); } who.forEach(p => p.pl = (p.pl || 0) + 1);
      H.set('go', [{ id: 'show', l: 'Досить', main: 1 }]); H.timer(H.S.sec, show); X.whoosh(); H.phone({ t: 'msg', h: 'Цей мем повторюють інші', p: 'Дивись на екран і кричи, хто схожий.' }); who.forEach(p => H.to(p, cam()));
    };
    const cam = () => ({ t: 'photo', timer: 1, h: 'Повтори мем!', max: 900, ok: 'Дивись на екран' });
    const show = () => { if (H.phase !== 'go') return; const V = left(); if (!V.length) { H.toast('Ще немає жодного фото, даю ще час'); return H.timer(H.S.sec, show); } H.stopTimer(); H.set('vote', V.map(p => ({ id: 'w' + p.i, l: p.name }))); X.drum(1); H.phone({ t: 'msg', h: 'Кричіть, хто схожий!', p: 'Ведучий слухає зал.' }); };
    const pick = p => { if (H.phase !== 'vote' || !p || !sh[p.i]) return; win = p; p.score++; log.push({ p, s: sh[p.i].k }); H.set('win', [{ id: 'next', l: r + 1 < pool.length ? 'Далі' : 'Хто головний мем?', main: 1 }]); X.boom(); H.after(250, () => X.fan()); H.phone({ t: 'msg', h: `${p.name}: один в один!` }); H.to(p, { t: 'msg', h: 'Ти один в один!', p: 'Забирай фото собі.', bin: sh[p.i].bin, save: 'povtory-mem', buzz: [80, 60, 200] }); };
    const next = () => { r++; if (r < pool.length) return round(); const m = Math.max(...H.list().map(p => p.score), 0); win = H.list().filter(p => p.score === m && m); H.set('fin', [{ id: '_lobby', l: 'Грати ще', main: 1 }]); X.fan(); H.phone({ t: 'msg', h: 'Дякуємо за гру!', p: 'Дивись на екран.' }); };
    return {
      bg(c) { D.fill(c, '#de2b26'); }, lobbyControls: go,
      lobby() { r = 0; log = []; win = null; H.list().forEach(p => { p.score = 0; p.pl = 0; }); },
      join(p) { if (H.phase === 'lobby') H.controls(go()); if (H.phase === 'go' && who.includes(p) && !sh[p.i]) H.to(p, cam()); }, leave(p) { if (H.phase === 'lobby') H.controls(go()); who = who.filter(q => q !== p); if (H.phase === 'go' && who.length && who.every(q => sh[q.i])) H.after(300, show); },
      press(id) { if (id === 'start') { const a = memes(); if (!a.length) return H.toast('Спершу додай меми в налаштуваннях'); r = 0; pool = IG.shuffle(a.slice()).slice(0, H.S.n); pool.forEach(H.img); H.list().forEach(p => { p.score = 0; p.pl = 0; }); log = []; round(); } if (id === 'show') show(); if (id === 'next') next(); if (/^w\d+$/.test(id)) pick(H.byIdx(+id.slice(1))); },
      click(x, y) { if (H.phase === 'vote') { const q = rect.find(q => Math.abs(x - q.x) < q.w / 2 && Math.abs(y - q.y) < q.h / 2); if (q) pick(q.p); } },
      async input(p, m) { if (H.phase !== 'go' || !who.includes(p) || !m.bin || sh[p.i]) return; const o = sh[p.i] = { bin: m.bin }, R = r; try { o.k = clip(await D.toImg(m.bin), 330, 440, 31 + p.i * 17); o.t = H.clock; } catch (e) { delete sh[p.i]; H.to(p, cam()); return; } if (R !== r) return; X.boom(); if (who.every(q => sh[q.i] && sh[q.i].k)) H.after(1000, show); },
      draw(c, t) {
        const ph = H.phase, u = t - (H.t0 || 0), q = st(t); if (im.papir.naturalWidth) c.drawImage(im.papir, 0, 0, 1920, 1080);
        if (ph === 'lobby') {
          // Перша М корчить лице, друга за мить повторює те саме
          const pose = x => { const v = ((x % 3.2) + 3.2) % 3.2; return v < 1.3 ? 1 : 0; }, sway = x => Math.sin(x * 2.4);
          T.forEach(([k, x, y], i) => { const w = im[k].naturalWidth, h = im[k].naturalHeight; if (w) D.at(c, x + w / 2, y + h / 2, Math.sin(q * 3 + i * 1.7) * .025, 1, () => c.drawImage(im[k], -w / 2, -h / 2)); });
          L.forEach(([k, x, y, w, h], i) => { const d = i === 2 ? q - .75 : q, a = i === 1 ? Math.sin(q * 5) * .012 : sway(d) * .028, P = i === 1 ? .5 + .5 * Math.sin(q * 9) : pose(d); D.at(c, x + w / 2, y + h * .96, a, 1, () => { c.translate(-x - w / 2, -y - h * .96 - (i === 1 ? P * 6 : 0)); pic(c, k, x, y); for (const [f, X0, Y0, W, HH] of F[k]) { const s = 1 + (f === 'e-1' ? 0 : i === 1 ? .1 * P : .11 * P); D.at(c, X0 + W / 2, Y0 + HH / 2, i === 1 ? 0 : P * -.05, s, () => im[f].naturalWidth && c.drawImage(im[f], -W / 2, -HH / 2)); } }); });
          D.at(c, 184, 902, -.026, 1, () => { c.save(); c.shadowColor = 'rgba(60,0,0,.45)'; c.shadowBlur = 12; c.shadowOffsetY = 8; c.fillStyle = CR; c.fillRect(-150, -150, 300, 300); c.restore(); H.qr(c, -144, -144, 288, BK, CR); });
          let x = 380; const G = H.list(); for (let i = 0; i < G.length; i++) { const s = x > 1220 ? '+' + (G.length - i) : G[i].name, w = word(s, 50, 330); G[i].inn = G[i].inn || t; put(c, w, x + w.width / 2, 1015, slap(t - G[i].inn), 0); x += w.width - 6; if (s[0] === '+') break; }
          return;
        }
        if (ph === 'fin') {
          const W = win || [], many = W.length > 1; say(c, many ? 'Головні меми' : 'Головний мем', 960, 130, 120, 1700, slap(u));
          const sh1 = p => (log.slice().reverse().find(l => l.p === p) || {}).s, S = W.slice(0, 3), g = many ? 1.1 : 1.18, dx = 560; S.forEach((p, i) => { const x = 960 + (i - (S.length - 1) / 2) * dx, y = 575, a = Math.sin(q * 3 + i * 2) * .025; put(c, sh1(p), x, y, g * slap(u - .3), a); crown(c, x, y - 228 * g, 1.2 * (many ? .8 : 1), a - .06); say(c, p.name, x, many ? 897 : 915, 104, many ? 500 : 640); });
          if (!many) H.ranked().filter(p => p.score && !W.includes(p)).slice(0, 4).forEach((p, i) => { const x = i % 2 ? 1610 : 310, y = 380 + (i >> 1) * 380; put(c, sh1(p), x, y, .7, i % 2 ? .05 : -.05); say(c, p.name, x, y + 180, 52, 380); }); return;
        }
        const M = cur();
        if (ph === 'win') { const p = win, k = Math.min(1, 800 / (M ? M.width : 800)), a = Math.sin(q * 5) * .02; put(c, M, 520, 520, k, -.02); const v = D.out(Math.min(1, u * 1.6)); put(c, sh[p.i].k, 1400, 490, .8 + .62 * v, .03 + a); crown(c, 1400, 172, 1.35 * slap(u - .35), -.08 + a); say(c, p.name, 1400, 862, 104, 720, slap(u - .2)); return; }
        const n = who.length, w = n < 3 ? 1.06 : .94, mx = n === 1 ? 560 : n === 2 ? 490 : 430, lim = n === 1 ? 940 : n === 2 ? 830 : 740; put(c, M, mx, 540, Math.min(1, lim / (M ? M.width : 900)) * (u < .15 && ph === 'go' ? slap(u) : 1), -.018 + Math.sin(q * 1.5) * .004); rect = [];
        who.forEach((p, i) => { const s = sh[p.i], gap = n === 3 ? 372 : 430, x = n === 1 ? 1430 : (n === 2 ? 1190 : 990) + i * gap, y = n === 3 ? 500 + (i % 2 ? 46 : -30) : 520, a = [-.045, .03, -.02][i], ho = ph === 'vote' ? Math.max(0, Math.sin(t * 6 - i * 1.3)) * 16 : 0; rect.push({ p, x, y, w: 370, h: 600 });
          if (s && s.k) put(c, s.k, x, y - ho, w * slap(t - s.t), a); else D.at(c, x, y, a, w, () => { c.setLineDash([26, 18]); c.lineWidth = 6; c.strokeStyle = CR; c.strokeRect(-165, -220, 330, 440); c.setLineDash([]); const b = Math.sin(q * 6 + i) * .08; D.text(c, '?', 0, 8, 230, CR, 'Old Standard TT', { w: 700, r: b }); });
          say(c, p.name, x, y + 262 * w + 28, 62, 350); });
        if (ph === 'go') say(c, String(Math.ceil(H.left)), 1790, 105, H.left <= 5 ? 130 : 96, 300, 1, Math.sin(q * 6) * .05);
        if (ph === 'vote') say(c, 'Хто схожий?', n === 1 ? 1430 : 1340, 105, 92, n === 1 ? 860 : 1050, slap(u));
      }
    };
  }
});
