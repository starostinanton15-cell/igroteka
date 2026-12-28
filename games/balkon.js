/* Балкон на балкон: дві команди, перетягування мотузки або бій подушками */
IG.game({
  id: 'balkon', name: 'Балкон на балкон', min: 2, startLabel: 'До бою',
  theme: { bg: '#ff9d5c', ink: '#1d2b53', btn: '#1d2b53', bi: '#ffe9c9', acc: '#e4002b', font: 'Days One', css: `.b{font-family:'Days One';padding:28px 60px;box-shadow:10px 10px 0 #e4002b}`, pcss: `body{background:linear-gradient(#ffd08a,#ff9d5c 60%,#e8706a)}.b,.tap{box-shadow:8px 8px 0 #e4002b}` },
  join: { selfie: 'opt', go: 'На балкон' },
  settings: [
    { k: 'mode', t: 'sel', l: 'Гра', d: 'rope', o: [['rope', 'Перетягування мотузки'], ['fight', 'Бій подушками']] }, { k: 'ctl', t: 'sel', l: 'Чим граємо', d: 'tap', o: [['tap', 'Тиснемо на екран'], ['mic', 'Кричимо'], ['shake', 'Махаємо телефоном (для бою)']] },
    { k: 'len', t: 'num', l: 'Секунд на бій', d: 30, min: 10, max: 180 }, { k: 'a', t: 'txt', l: 'Ліва команда', d: 'Ліві', max: 14 }, { k: 'b', t: 'txt', l: 'Права команда', d: 'Праві', max: 14 },
    { k: 'ammo', t: 'sel', l: 'Чим кидаємось', d: 'pillow', o: [['pillow', 'Подушки'], ['sock', 'Капці'], ['bouquet', 'Букети'], ['gift', 'Подарунки'], ['snow', 'Сніжки']] }
  ],
  make(H) {
    const D = IG.D, X = IG.sfx, C = ['#e4002b', '#0067c5'], F = 'Days One'; let pos = 0, vel = 0, pw = [0, 0], sc = [0, 0], fly = [], hit = [0, 0], win = -1, wins = [0, 0], feathers = [], acc = 0;
    const T = i => H.list().filter(p => p.team === i), nm = i => i ? H.S.b : H.S.a;
    const slots = i => { const a = []; for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) a.push([i ? 1440 + q * 165 : 150 + q * 165, 250 + r * 172]); return i ? a : a.map(z => z); };
    const pickV = p => ({ t: 'choice', live: 1, h: 'Обери балкон', p: 'Можна перебігти, поки бій не почався.', sel: [p.team], opts: [{ l: H.S.a, c: C[0] }, { l: H.S.b, c: C[1] }] });
    const ammo = (c, k, x, y, r, s) => D.at(c, x, y, r, s, () => {
      if (k === 'pillow') D.path(c, 'M-40 -26Q-46 -34 -36 -34Q0 -24 36 -34Q46 -34 40 -26Q32 0 40 26Q46 34 36 34Q0 24 -36 34Q-46 34 -40 26Q-32 0 -40 -26Z', '#fff7e6', '#1d2b53', 5);
      if (k === 'sock') { D.path(c, 'M-44 12Q-46 -18 -14 -20Q14 -16 40 -8Q50 4 42 14Z', '#c8553d', '#1d2b53', 5); D.path(c, 'M-44 12H42V22H-44Z', '#f2d16b', '#1d2b53', 5); }
      if (k === 'bouquet') { D.path(c, 'M-10 44L-34 0L34 0L10 44Z', '#fff7e6', '#1d2b53', 5);[[-22, -10, '#ff5c8a'], [0, -24, '#ffd23f'], [22, -10, '#e4002b'], [0, -2, '#ff9ec4']].forEach(q => D.dot(c, q[0], q[1], 16, q[2], '#1d2b53', 4)); }
      if (k === 'gift') { D.box(c, -34, -28, 68, 60, 4, '#26a269', '#1d2b53', 5); D.box(c, -8, -28, 16, 60, 0, '#ffd23f'); D.path(c, 'M0 -28Q-30 -56 -26 -32ZM0 -28Q30 -56 26 -32Z', '#ffd23f', '#1d2b53', 4); }
      if (k === 'snow') D.dot(c, 0, 0, 30, '#fff', '#1d2b53', 5);
    });
    const throwIt = (p, w) => { if (fly.length > 160) return; const s = slots(p.team), a = s[p.i % 15], b = slots(1 - p.team)[Math.random() * 15 | 0]; fly.push({ x: a[0], y: a[1], bx: b[0], by: b[1], t: 0, d: .8 + Math.random() * .3, team: p.team, w: w || 1, r: Math.random() * 6, up: 180 + Math.random() * 260 }); };
    const start = () => { H.list().forEach(p => { if (p.team == null) p.team = 0; }); pos = vel = 0; pw = [0, 0]; sc = [0, 0]; fly = []; win = -1; H.set('go', []); X.whoosh(); H.timer(H.S.len, end); H.list().forEach(view); };
    const view = p => { const S = H.S, rope = S.mode === 'rope', o = { p: `Команда «${nm(p.team)}»`, c: C[p.team] }; H.to(p, S.ctl === 'mic' ? { t: 'mic', h: rope ? 'Кричи й тягни' : 'Крик кидає!', ...o } : S.ctl === 'shake' && !rope ? { t: 'shake', h: 'Маши телефоном', l: 'КИДАЙ', gap: 450, ...o } : { t: 'tap', h: rope ? 'Тягни мотузку' : 'Кидай!', l: rope ? 'ТЯГНИ' : 'КИДАЙ', ...o }); };
    const end = () => { if (H.phase !== 'go') return; H.stopTimer(); const v = H.S.mode === 'rope' ? -pos : sc[0] - sc[1]; win = Math.abs(v) < .001 ? -1 : v > 0 ? 0 : 1; if (win >= 0) wins[win]++; H.set('fin', [{ id: 'start', l: 'Реванш', main: 1 }]); X.fan(); H.list().forEach(p => H.to(p, { t: 'msg', h: win < 0 ? 'Нічия' : p.team === win ? 'Ваш балкон переміг!' : 'Цього разу сусіди сильніші', p: win === p.team ? 'Помахай їм рукою.' : 'Проси реванш.', buzz: p.team === win ? [80, 50, 200] : 50 })); };
    const house = (c, x, col, sh) => { D.box(c, x, 130, 560, 960, 0, col); c.fillStyle = sh; for (let r = 0; r < 6; r++) c.fillRect(x, 130 + r * 172 - 4, 560, 6); };
    return {
      bg(c) {
        const g = c.createLinearGradient(0, 0, 0, 1080); g.addColorStop(0, '#ffd08a'); g.addColorStop(.7, '#ff9d5c'); g.addColorStop(1, '#e8706a'); D.fill(c, g); D.dot(c, 960, 700, 270, '#ffe9c9'); D.dot(c, 960, 700, 205, '#fff7e6');
        c.fillStyle = '#c9584f'; [[600, 180, 130], [730, 120, 90], [820, 230, 120], [1010, 150, 150], [1160, 210, 170]].forEach(([x, h, w]) => { c.fillRect(x, 1080 - h, w, h); }); D.line(c, [1085, 930, 1085, 850], '#c9584f', 6); D.line(c, [1060, 870, 1110, 870], '#c9584f', 5);
        house(c, 40, '#f3dcb8', '#d9ba8c'); house(c, 1320, '#c4d9d2', '#94b5ac');
        for (const i of [0, 1]) slots(i).forEach(([x, y], n) => { D.box(c, x - 66, y - 62, 132, 104, 3, '#1d2b53'); D.box(c, x - 58, y - 54, 116, 96, 0, n % 4 === 1 ? '#ffd23f' : '#33457d'); });
        [[40, '#b98d5e'], [1320, '#6f958b']].forEach(([x, k]) => { c.fillStyle = k; c.fillRect(x - 16, 112, 592, 26); });
      },
      lobbyView: () => ({ t: 'msg', h: 'Бери подушку' }),
      join(p, fresh) { if (p.team == null || fresh && p.team > 1) p.team = T(0).length - (p.team === 0 ? 1 : 0) <= T(1).length ? 0 : 1; if (H.phase === 'lobby') H.to(p, pickV(p)); else if (H.phase === 'go') view(p); },
      lobby() { H.after(20, () => H.list().forEach(p => H.to(p, pickV(p)))); wins = [0, 0]; },
      lobbyControls: () => [{ id: 'start', l: 'До бою', main: 1 }, { id: 'bal', l: 'Порівну' }],
      input(p, m) { if (H.phase === 'lobby' && (m.a === 0 || m.a === 1)) { p.team = m.a; X.click(); } },
      press(id) { if (id === 'start') { if (!T(0).length || !T(1).length) this.bal(); start(); } if (id === 'bal') this.bal(); },
      bal() { IG.shuffle(H.list()).forEach((p, i) => { p.team = i % 2; if (H.phase === 'lobby') H.to(p, pickV(p)); }); },
      fast(p, m) { if (H.phase !== 'go') return; const n = Math.max(1, T(p.team).length); if (m.throw) { throwIt(p, 1 + (m.pw || 0)); pw[p.team] += 1 / n; } if (m.n) { const k = Math.min(12, m.n); pw[p.team] += k * .16 / n; if (H.S.mode === 'fight') { p.q = (p.q || 0) + k; if (p.q >= 3) { p.q = 0; throwIt(p); } } } if (m.v != null) { pw[p.team] += Math.max(0, m.v) * .35 / n * 8 / H.hz; if (H.S.mode === 'fight') { p.q = (p.q || 0) + m.v / H.hz * 2.2; if (p.q >= 1) { p.q = 0; throwIt(p); } } } },
      tick(dt) {
        pw = pw.map(v => v * Math.exp(-2.2 * dt)); hit = hit.map(v => Math.max(0, v - dt * 3));
        if (H.phase === 'go' && H.S.mode === 'rope') { vel = H.ease(vel, (pw[1] - pw[0]) * .55, dt, 3); pos = Math.max(-1, Math.min(1, pos + vel * dt * .8)); if (Math.abs(pos) >= 1) end(); }
        fly = fly.filter(f => { f.t += dt / f.d; if (f.t < 1) return true; if (H.phase === 'go') { sc[f.team] += Math.round(10 * f.w * 10 / Math.max(5, T(f.team).length)) / 10; hit[1 - f.team] = 1; if (Math.random() < .5) X.noise(.08, { f: 300, v: .2, type: 'lowpass' }); for (let i = 0; i < 4 && feathers.length < 120; i++) feathers.push({ x: f.bx, y: f.by, vx: (Math.random() - .5) * 260, vy: -Math.random() * 200, r: Math.random() * 6, l: 2 }); } return false; });
        feathers = feathers.filter(f => { f.vy += 160 * dt; f.vx *= .98; f.x += f.vx * dt; f.y += Math.min(f.vy, 70) * dt; f.r += dt * 2; return (f.l -= dt) > 0; });
      },
      draw(c, t) {
        const S = H.S, ph = H.phase;
        for (const i of [0, 1]) { const L = T(i), sl = slots(i); sl.forEach(([x, y], k) => { const p = L[k]; if (p) { const j = ph === 'go' ? Math.abs(Math.sin(t * 9 + k)) * 12 : Math.sin(t * 2 + k) * 3; c.save(); c.beginPath(); c.rect(x - 66, y - 100, 132, 142); c.clip(); D.face(c, p, x, y - 4 - j, 44); c.restore(); } D.box(c, x - 74, y + 30, 148, 42, 0, k % 2 ? C[i] : '#fff7e6', '#1d2b53', 5); if (p) D.text(c, p.name, x, y + 52, 25, k % 2 ? '#fff' : '#1d2b53', F, { max: 136, w: 400 }); }); if (L.length > 15) { D.box(c, i ? 1360 : 240, 1046, 320, 40, 0, '#1d2b53'); D.text(c, `і ще ${L.length - 15} у вікнах`, i ? 1520 : 400, 1067, 26, '#ffe9c9', F, { w: 400 }); } D.at(c, i ? 1600 : 320, 72, i ? .03 : -.03, 1, () => { D.box(c, -240, -46, 480, 92, 0, C[i], '#1d2b53', 7); D.text(c, nm(i).toUpperCase(), 0, 4, 60, '#fff', F, { max: 440 }); }); }
        const my = ph === 'lobby' ? 800 : 420, cx = 960 + pos * 260;
        if (ph === 'lobby') {
          D.text(c, 'БАЛКОН', 960, 120, 118, '#1d2b53', F, { max: 680 }); D.text(c, 'НА БАЛКОН', 960, 235, 104, '#e4002b', F, { max: 680 }); D.box(c, 752, 318, 416, 416, 0, '#1d2b53'); H.qr(c, 770, 336, 380, '#1d2b53', '#fff7e6'); D.para(c, 'Скануй код і займай балкон. Перетягнемо сусідів на свій бік.', 960, 850, 34, 560, '#1d2b53', 'Inter', { w: 800 });
        } else {
          D.box(c, 850, 28, 220, 120, 0, '#1d2b53'); D.text(c, ph === 'go' ? Math.ceil(H.left) : `${wins[0]}:${wins[1]}`, 960, 92, 92, '#ffe9c9', F);
          if (S.mode === 'rope') {
            const sag = 40 + Math.sin(t * 6) * 8; c.strokeStyle = '#1d2b53'; c.lineWidth = 9; c.beginPath(); c.moveTo(600, my - 30); c.quadraticCurveTo(cx, my + sag * 2, 1320, my - 30); c.stroke(); D.line(c, [960, my - 90, 960, my + 260], 'rgba(29,43,83,.35)', 5);
            D.at(c, cx, my + 28, Math.sin(t * 7) * .06 - vel * .7, 1.5, () => { D.path(c, 'M-90 -8H90L104 118L22 122L0 60L-22 122L-104 118Z', '#fff7e6', '#1d2b53', 7);[[-55, 30], [50, 40], [-60, 88], [66, 92], [0, 24]].forEach(q => D.dot(c, q[0], q[1], 12, '#e4002b')); D.box(c, -78, -28, 14, 40, 4, '#ffd23f', '#1d2b53', 4); D.box(c, 64, -28, 14, 40, 4, '#ffd23f', '#1d2b53', 4); });
            [0, 1].forEach(i => { const h = Math.min(1, pw[i] / 1.3) * 420; D.box(c, i ? 1262 : 618, 940 - h, 40, h, 0, C[i], '#1d2b53', 5); });
          } else { [0, 1].forEach(i => D.text(c, Math.round(sc[i]), i ? 1130 : 790, 260, 110 + hit[1 - i] * 24, C[i], F, { max: 300, s: '#fff7e6', lw: 16 })); }
          for (const f of fly) ammo(c, S.ammo, f.x + (f.bx - f.x) * f.t, f.y + (f.by - f.y) * f.t - Math.sin(f.t * 3.14) * f.up, f.r + f.t * 9, 1.25);
          for (const f of feathers) D.at(c, f.x, f.y, f.r, 1, () => D.path(c, 'M-16 0Q0 -10 16 0Q0 10 -16 0Z', '#fff', '#1d2b53', 2));
          if (ph === 'go' && S.mode === 'fight') { D.box(c, 850, 28, 220, 120, 0, '#1d2b53'); D.text(c, Math.ceil(H.left), 960, 92, 92, '#ffe9c9', F); }
          if (ph === 'fin') D.at(c, 960, 760, -.04, D.out(H.since() * 1.5), () => { D.box(c, -430, -120, 860, 240, 0, win < 0 ? '#1d2b53' : C[win], '#1d2b53', 10); D.text(c, win < 0 ? 'НІЧИЯ' : nm(win).toUpperCase(), 0, -26, 116, '#fff', F, { max: 780 }); D.text(c, win < 0 ? 'сусіди варті одне одного' : 'забирають двір собі', 0, 72, 42, '#ffe9c9', F, { w: 400 }); });
        }
      }
    };
  }
});
