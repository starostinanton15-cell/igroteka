/* Малювання сцен. Усе робоче поле 1920×1080. */
(function () {
  const D = IG.D = {};
  D.rnd = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  D.rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); };
  D.box = (c, x, y, w, h, r, f, s, lw) => { D.rr(c, x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = lw || 4; c.stroke(); } };
  D.dot = (c, x, y, r, f, s, lw) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = lw || 4; c.stroke(); } };
  D.poly = (c, p, f, s, lw, open) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); if (!open) c.closePath(); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = lw || 4; c.lineJoin = 'round'; c.stroke(); } };
  D.line = (c, p, s, lw) => { c.lineCap = 'round'; D.poly(c, p, null, s, lw, true); };
  D.text = (c, t, x, y, size, f, font, o = {}) => {
    c.save(); c.font = `${o.w || 900} ${size}px ${font || 'Inter'}`; c.textAlign = o.a || 'center'; c.textBaseline = o.b || 'middle'; c.translate(x, y); if (o.r) c.rotate(o.r);
    let k = 1; if (o.max) { const m = c.measureText(t).width; if (m > o.max) k = o.max / m; } c.scale(k, k);
    if (o.s) { c.strokeStyle = o.s; c.lineWidth = o.lw || size * .12; c.lineJoin = 'round'; c.strokeText(t, 0, 0); } c.fillStyle = f; c.fillText(t, 0, 0); c.restore();
  };
  // Абзац: сам переносить слова й зменшує кегль, щоб влізти у висоту
  D.para = (c, t, x, y, size, w, f, font, o = {}) => {
    const max = o.h || 1e9, lh = o.lh || 1.12; let L, s = size; t = String(t);
    for (; ; s *= .92) { c.font = `${o.w || 900} ${s}px ${font || 'Inter'}`; L = []; for (const q of t.split('\n')) { let l = ''; for (const k of q.split(' ')) { const n = l ? l + ' ' + k : k; if (l && c.measureText(n).width > w) { L.push(l); l = k; } else l = n; } L.push(l); } if (s < 14 || (L.length * s * lh <= max && L.every(l => c.measureText(l).width <= w * 1.01))) break; }
    const H = L.length * s * lh, y0 = o.b === 'top' ? y + s * lh / 2 : y - H / 2 + s * lh / 2; L.forEach((l, i) => D.text(c, l, x, y0 + i * s * lh, s, f, font, Object.assign({}, o, { max: null, b: 'middle' }))); return H;
  };
  D.at = (c, x, y, r, k, fn) => { c.save(); c.translate(x, y); if (r) c.rotate(r); if (k != null) c.scale(k, k); fn(c); c.restore(); };
  D.path = (c, d, f, s, lw) => { const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } if (s) { c.strokeStyle = s; c.lineWidth = lw || 4; c.lineJoin = c.lineCap = 'round'; c.stroke(p); } };
  D.out = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -10 * t) * Math.cos(t * 9);
  // Аркуш, на який лягають штрихи з телефону
  D.sheet = (w, h, paper) => { const k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d'); g.fillStyle = paper || '#fff'; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round'; return { cv: k, n: 0, add(st) { for (const s of (Array.isArray(st) ? st : []).slice(0, 60)) { if (!Array.isArray(s.p) || !/^#[0-9a-f]{3,6}$/i.test(s.c)) continue; const P = s.p.slice(0, 2000); if (s.n || !this.l) this.l = [P[0], P[1]]; g.strokeStyle = s.c; g.lineWidth = Math.min(.1, +s.w || .012) * w; g.beginPath(); g.moveTo(this.l[0] * w, this.l[1] * h); for (let i = 0; i < P.length; i += 2) g.lineTo(P[i] * w + .1, P[i + 1] * h); g.stroke(); this.l = P.slice(-2); this.n++; } }, jpg() { return Uint8Array.from(atob(k.toDataURL('image/jpeg', .88).split(',')[1]), x => x.charCodeAt(0)); } }; };
  D.fill = (c, f) => { c.fillStyle = f; c.fillRect(0, 0, 1920, 1080); };
  D.glow = (c, x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'transparent'); c.globalAlpha = a == null ? 1 : a; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.globalAlpha = 1; };
  D.cover = (c, im, x, y, w, h) => { const iw = im.videoWidth || im.width, ih = im.videoHeight || im.height; if (!iw) return; const k = Math.max(w / iw, h / ih), sw = w / k, sh = h / k; c.drawImage(im, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h); };
  // Обличчя гравця: селфі або намальована мордочка, у кожного своя
  D.face = (c, p, x, y, r, ring) => {
    c.save(); D.dot(c, x, y, r, p.color);
    if (p.img && p.img.width) { c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); D.cover(c, p.img, x - r, y - r, 2 * r, 2 * r); }
    else {
      const h = [...p.id].reduce((s, q) => (s * 31 + q.charCodeAt(0)) >>> 0, 7), e = h % 3, m = (h >> 3) % 4, k = '#16121f';
      for (const s of [-1, 1]) { if (e === 0) D.dot(c, x + s * r * .34, y - r * .15, r * .13, k); else if (e === 1) D.line(c, [x + s * r * .34 - r * .14, y - r * .1, x + s * r * .34, y - r * .26, x + s * r * .34 + r * .14, y - r * .1], k, r * .09); else { D.dot(c, x + s * r * .34, y - r * .15, r * .24, '#fff'); D.dot(c, x + s * r * .34 + r * .06, y - r * .12, r * .11, k); } }
      c.beginPath(); c.lineWidth = r * .09; c.strokeStyle = k; c.lineCap = 'round';
      if (m === 0) c.arc(x, y + r * .15, r * .4, .3, 2.84); else if (m === 1) { c.arc(x, y + r * .42, r * .19, 0, 7); c.fillStyle = k; c.fill(); } else if (m === 2) { c.arc(x, y + r * .2, r * .36, 0, Math.PI); c.closePath(); c.fillStyle = '#fff'; c.fill(); } else { c.moveTo(x - r * .3, y + r * .4); c.quadraticCurveTo(x, y + r * .5, x + r * .4, y + r * .22); } c.stroke();
    }
    c.restore(); if (ring) D.dot(c, x, y, r, null, ring, r * .1);
  };
  // Гості в лобі: обличчя самі меншають, щоб умістились усі. Поки нікого немає, на екрані нічого зайвого
  D.guests = (c, L, x, y, w, h, ring, o = {}) => {
    const n = L.length; if (!n) return; let r = o.r || 62, q, rows; for (; ; r *= .96) { q = Math.max(1, Math.floor(w / (r * 2.3))); rows = Math.ceil(n / q); if (rows * r * 2.3 <= h || r < 6) break; }
    L.forEach((p, i) => { p.inn = Math.min(1, (p.inn || 0) + .03); const k = Math.min(q, n), row = i / q | 0, cx = x + (o.mid ? (w - k * r * 2.3) / 2 : 0) + (i % q + .5) * r * 2.3; D.face(c, p, cx, y + (row + .5) * r * 2.3, Math.max(1, r * D.out(p.inn)), ring); });
  };
  D.toImg = async bin => { const b = new Blob([bin], { type: 'image/jpeg' }); return createImageBitmap(b); };
  // Папір/плівка: дрібне зерно, малюється один раз
  D.grain = (c, a) => { const n = document.createElement('canvas'); n.width = n.height = 220; const g = n.getContext('2d'), d = g.createImageData(220, 220); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = a * 255; } g.putImageData(d, 0, 0); c.fillStyle = c.createPattern(n, 'repeat'); c.fillRect(0, 0, 1920, 1080); };
})();
