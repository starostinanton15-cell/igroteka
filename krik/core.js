/* Гонки на крик — спільне ядро: транспорт, теми, малювання машинок.
   Використовується і екраном ведучого (index.html), і телефоном (play.html). */
(function () {
  const K = (window.K = {});

  /* ---------- Транспорт: публічний MQTT по WSS ---------- */
  K.BROKERS = [
    { n: 'EMQX', u: 'wss://broker.emqx.io:8084/mqtt' },
    { n: 'HiveMQ', u: 'wss://broker.hivemq.com:8884/mqtt' },
    { n: 'Mosquitto', u: 'wss://test.mosquitto.org:8081' }
  ];
  K.base = (code) => 'igroteka/krik/v1/' + code;

  const ALPHA = 'abcdefghijkmnpqrstuvwxyz23456789';
  K.uid = (n = 8) => {
    const r = crypto.getRandomValues(new Uint8Array(n));
    let s = '';
    for (const x of r) s += ALPHA[x % ALPHA.length];
    return s;
  };
  K.newCode = () => {
    const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const r = crypto.getRandomValues(new Uint8Array(4));
    let s = '';
    for (const x of r) s += a[x % a.length];
    return s;
  };
  K.store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  K.cleanText = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
  K.cleanName = (s) => K.cleanText(s, 16);

  const dec = new TextDecoder();
  K.connect = function (brokerIdx, code, subs, onMsg, onStatus) {
    const b = K.BROKERS[brokerIdx] || K.BROKERS[0];
    const base = K.base(code);
    const c = window.mqtt.connect(b.u, {
      clientId: 'krik_' + K.uid(10), clean: true, keepalive: 30,
      reconnectPeriod: 2500, connectTimeout: 8000
    });
    const st = (s) => onStatus && onStatus(s);
    c.on('connect', () => { st('on'); c.subscribe(subs.map((s) => base + '/' + s), { qos: 0 }); });
    c.on('reconnect', () => st('re'));
    c.on('offline', () => st('off'));
    c.on('error', () => st('err'));
    c.on('message', (t, m) => {
      let d;
      try { d = JSON.parse(typeof m === 'string' ? m : dec.decode(m)); } catch (e) { return; }
      if (d && typeof d === 'object') onMsg(t.slice(base.length + 1), d);
    });
    return {
      pub(sub, obj, retain) { if (c.connected) c.publish(base + '/' + sub, JSON.stringify(obj), { qos: 0, retain: !!retain }); },
      end() { try { c.end(true); } catch (e) {} },
      get ok() { return c.connected; }
    };
  };

  /* ---------- Теми ---------- */
  K.THEMES = {
    classic: {
      name: 'Гонка', title: 'Гонка на крик', car: 'car', track: 'asphalt',
      font: '"Russo One"', bg: '#1f1f21', ink: '#f4f1ea', acc: '#ffd400', sup: '#ff3b30', panel: '#2c2c2f',
      cars: ['#ffd400', '#ff3b30', '#2ec4ff', '#f4f1ea', '#3ddc84', '#ff8a00', '#ff5fa2', '#9fb3c8'],
      mode: 'solo', teams: [['Червоні', '#ff3b30'], ['Жовті', '#ffd400'], ['Сині', '#2ec4ff'], ['Білі', '#f4f1ea']],
      cta: 'КРИЧИ!'
    },
    birthday: {
      name: 'День народження', title: 'Хто голосніше, той перший до торта', car: 'cupcake', track: 'party',
      font: '"Dela Gothic One"', bg: '#ff5a43', ink: '#2b120d', acc: '#ffd23f', sup: '#3a1d17', panel: '#ff7c66',
      cars: ['#ffd23f', '#5fe0c0', '#fff4e0', '#2ec4ff', '#ff9fb2', '#ffa62b', '#b6ff5c', '#3a1d17'],
      mode: 'solo', teams: [['Іменинник', '#ffd23f'], ['Гості', '#5fe0c0'], ['Друзі', '#2ec4ff'], ['Рідні', '#ff9fb2']],
      cta: 'ГОЛОСНІШЕ!'
    },
    gender: {
      name: 'Гендер-паті', title: 'Хто ж у нас буде?', car: 'stroller', track: 'nursery',
      font: '"Comfortaa"', bg: '#fff6ea', ink: '#2b2340', acc: '#ff7fb0', sup: '#6fb6ff', panel: '#ffffff',
      cars: ['#6fb6ff', '#ff7fb0', '#ffd36e', '#8be0c8', '#ffb38a', '#a7c7ff', '#ffc2da', '#c8e68a'],
      mode: 'team', teams: [['Хлопчик', '#6fb6ff'], ['Дівчинка', '#ff7fb0']],
      cta: 'КРИЧИ!'
    },
    newyear: {
      name: 'Новорічний корпоратив', title: 'Новорічні перегони на санях', car: 'sled', track: 'snow',
      font: '"Rubik Mono One"', bg: '#0d2b24', ink: '#f2f7f4', acc: '#ffcc4d', sup: '#e8282e', panel: '#14382f',
      cars: ['#e8282e', '#ffcc4d', '#e9f4ff', '#38c172', '#57b8ff', '#ff8a3d', '#ff6f91', '#b7e4c7'],
      mode: 'team', teams: [['Відділ продажів', '#e8282e'], ['Бухгалтерія', '#ffcc4d'], ['ІТ', '#57b8ff'], ['Офіс', '#38c172']],
      cta: 'ГОЛОСНІШЕ!'
    },
    wedding: {
      name: 'Весілля', title: 'Весільний кортеж', car: 'vintage', track: 'ribbon',
      font: '"Yeseva One"', bg: '#5a0f2a', ink: '#fbf3e6', acc: '#ecd5a3', sup: '#f2b8c6', panel: '#6e1835',
      cars: ['#fbf3e6', '#ecd5a3', '#f2b8c6', '#c9d6c3', '#a8c5e2', '#e8c07d', '#d9d9d9', '#ffffff'],
      mode: 'team', teams: [['Сторона нареченого', '#a8c5e2'], ['Сторона нареченої', '#f2b8c6']],
      cta: 'ГІРКО!'
    }
  };
  K.applyTheme = function (th, root = document.documentElement) {
    const s = root.style;
    s.setProperty('--bg', th.bg); s.setProperty('--ink', th.ink); s.setProperty('--acc', th.acc);
    s.setProperty('--sup', th.sup); s.setProperty('--panel', th.panel); s.setProperty('--fontT', th.font + ', "Golos Text", system-ui, sans-serif');
    const m = document.querySelector('meta[name=theme-color]');
    if (m) m.content = th.bg;
  };

  /* ---------- Малювання ---------- */
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function wheel(c, cx, cy, r, ang, tire, hub) {
    c.fillStyle = tire; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
    c.fillStyle = hub; c.beginPath(); c.arc(cx, cy, r * 0.5, 0, 7); c.fill();
    c.strokeStyle = tire; c.lineWidth = Math.max(1, r * 0.14);
    for (let k = 0; k < 3; k++) {
      const a = ang + k * 2.094;
      c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5); c.stroke();
    }
  }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  K.shade = shade;

  // Пил/дим/конфетті позаду машинки — сила залежить від гучності
  function trail(c, x, y, s, v, t, kind, col) {
    const n = Math.round(2 + v * 6);
    for (let i = 0; i < n; i++) {
      const ph = (t * (2 + v * 4) + i / n) % 1;
      const px = x - ph * s * (0.6 + v * 0.9);
      const py = y - s * 0.12 - Math.sin(i * 7.3 + t * 3) * s * 0.06 * (1 + v);
      const r = s * (0.04 + ph * 0.07) * (0.6 + v);
      c.globalAlpha = (1 - ph) * (0.25 + v * 0.6);
      if (kind === 'confetti') {
        c.fillStyle = ['#ffd23f', '#5fe0c0', '#fff4e0', '#2ec4ff'][i % 4];
        c.save(); c.translate(px, py); c.rotate(i + t * 6); c.fillRect(-r, -r * 0.4, r * 2, r * 0.8); c.restore();
      } else if (kind === 'snow') {
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(px, py, r * 0.7, 0, 7); c.fill();
      } else if (kind === 'petal') {
        c.fillStyle = i % 2 ? '#f2b8c6' : '#fbf3e6';
        c.save(); c.translate(px, py); c.rotate(i * 1.7 + t * 2); c.beginPath(); c.ellipse(0, 0, r, r * 0.55, 0, 0, 7); c.fill(); c.restore();
      } else if (kind === 'bubble') {
        c.strokeStyle = col; c.lineWidth = Math.max(1, s * 0.012); c.beginPath(); c.arc(px, py - s * 0.1, r, 0, 7); c.stroke();
      } else {
        c.fillStyle = '#bdbdbd'; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill();
      }
    }
    c.globalAlpha = 1;
  }

  // (x, y) — точка на землі під центром машинки; s — довжина машинки
  const CARS = {
    car(c, x, y, s, col, t, v, spin) {
      trail(c, x - s * 0.5, y, s, v, t, 'smoke');
      const h = s * 0.26, wr = s * 0.13, by = y - wr - h * 0.55;
      c.fillStyle = shade(col, -0.25);
      rr(c, x - s * 0.22, by - h * 0.75, s * 0.42, h * 0.95, h * 0.4); c.fill();
      c.fillStyle = 'rgba(180,220,255,.85)';
      rr(c, x - s * 0.15, by - h * 0.6, s * 0.3, h * 0.5, h * 0.2); c.fill();
      c.fillStyle = col; rr(c, x - s * 0.5, by, s, h, h * 0.45); c.fill();
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x - s * 0.46, by + h * 0.55, s * 0.92, h * 0.12);
      c.fillStyle = '#fff6b0'; rr(c, x + s * 0.43, by + h * 0.18, s * 0.06, h * 0.25, 2); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x, by + h * 0.42, h * 0.26, 0, 7); c.fill();
      wheel(c, x - s * 0.3, y - wr, wr, spin, '#151515', '#c8c8c8');
      wheel(c, x + s * 0.3, y - wr, wr, spin, '#151515', '#c8c8c8');
    },
    cupcake(c, x, y, s, col, t, v, spin) {
      trail(c, x - s * 0.45, y, s, v, t, 'confetti');
      const wr = s * 0.1;
      wheel(c, x - s * 0.25, y - wr, wr, spin, '#3a1d17', '#ffd23f');
      wheel(c, x + s * 0.25, y - wr, wr, spin, '#3a1d17', '#ffd23f');
      const top = y - wr * 1.4 - s * 0.36, bot = y - wr * 1.4;
      c.fillStyle = col; c.beginPath();
      c.moveTo(x - s * 0.4, top); c.lineTo(x + s * 0.4, top); c.lineTo(x + s * 0.32, bot); c.lineTo(x - s * 0.32, bot); c.closePath(); c.fill();
      c.strokeStyle = shade(col, -0.2); c.lineWidth = Math.max(1, s * 0.025);
      for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(x + i * s * 0.1, top); c.lineTo(x + i * s * 0.085, bot); c.stroke(); }
      c.fillStyle = '#fff1f4';
      const fy = top;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x - s * 0.3 + i * s * 0.2, fy - s * 0.02, s * 0.13, Math.PI, 0); c.fill(); }
      c.beginPath(); c.arc(x, fy - s * 0.1, s * 0.2, Math.PI, 0); c.fill();
      const sp = ['#ff5a43', '#2ec4ff', '#5fe0c0', '#ffd23f'];
      for (let i = 0; i < 7; i++) { c.fillStyle = sp[i % 4]; c.fillRect(x - s * 0.3 + i * s * 0.09, fy - s * (0.06 + (i % 3) * 0.05), s * 0.035, s * 0.015); }
      c.fillStyle = '#ffd23f'; c.fillRect(x - s * 0.025, fy - s * 0.48, s * 0.05, s * 0.2);
      const fl = s * (0.07 + v * 0.16) * (1 + Math.sin(t * 20) * 0.08);
      c.fillStyle = '#ff8a00'; c.beginPath(); c.ellipse(x, fy - s * 0.48 - fl * 0.6, fl * 0.35, fl * 0.7, 0, 0, 7); c.fill();
      c.fillStyle = '#fff3a0'; c.beginPath(); c.ellipse(x, fy - s * 0.48 - fl * 0.45, fl * 0.16, fl * 0.38, 0, 0, 7); c.fill();
    },
    stroller(c, x, y, s, col, t, v, spin) {
      trail(c, x - s * 0.45, y, s, v, t, 'bubble', col);
      const rw = s * 0.16, fw = s * 0.11;
      c.strokeStyle = '#2b2340'; c.lineWidth = Math.max(1.5, s * 0.025);
      c.beginPath(); c.moveTo(x - s * 0.28, y - rw); c.lineTo(x - s * 0.05, y - s * 0.42); c.lineTo(x + s * 0.3, y - fw); c.stroke();
      c.beginPath(); c.moveTo(x - s * 0.34, y - s * 0.42); c.lineTo(x - s * 0.5, y - s * 0.72); c.lineTo(x - s * 0.58, y - s * 0.72); c.stroke();
      const cy = y - s * 0.44;
      c.fillStyle = col; c.beginPath(); c.moveTo(x - s * 0.36, cy); c.arc(x, cy, s * 0.36, 0, Math.PI); c.closePath();
      c.beginPath(); c.arc(x, cy, s * 0.36, 0, Math.PI); c.closePath(); c.fill();
      c.fillStyle = shade(col, -0.22); c.beginPath(); c.moveTo(x, cy); c.arc(x, cy, s * 0.36, Math.PI, Math.PI * 1.5); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(1, s * 0.02);
      c.beginPath(); c.arc(x, cy, s * 0.28, Math.PI * 1.05, Math.PI * 1.45); c.stroke();
      wheel(c, x - s * 0.26, y - rw, rw, spin, '#2b2340', '#fff');
      wheel(c, x + s * 0.3, y - fw, fw, spin, '#2b2340', '#fff');
      const bx = x - s * 0.62 - Math.sin(t * 2.2) * s * 0.05, byy = y - s * 1.15 - v * s * 0.15;
      c.strokeStyle = 'rgba(43,35,64,.5)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(x - s * 0.56, y - s * 0.72); c.quadraticCurveTo(x - s * 0.7, y - s * 0.9, bx, byy + s * 0.17); c.stroke();
      c.fillStyle = col; c.beginPath(); c.ellipse(bx, byy, s * 0.13, s * 0.17, 0.2, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(bx - s * 0.04, byy - s * 0.06, s * 0.03, s * 0.05, 0.3, 0, 7); c.fill();
    },
    sled(c, x, y, s, col, t, v) {
      trail(c, x - s * 0.5, y, s, v, t, 'snow');
      c.strokeStyle = '#ffcc4d'; c.lineWidth = Math.max(2, s * 0.04); c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - s * 0.5, y - s * 0.03); c.lineTo(x + s * 0.38, y - s * 0.03);
      c.quadraticCurveTo(x + s * 0.55, y - s * 0.03, x + s * 0.52, y - s * 0.2); c.stroke();
      c.lineWidth = Math.max(1.5, s * 0.025);
      for (const k of [-0.3, 0, 0.28]) { c.beginPath(); c.moveTo(x + s * k, y - s * 0.03); c.lineTo(x + s * k, y - s * 0.14); c.stroke(); }
      c.fillStyle = col; c.beginPath();
      c.moveTo(x - s * 0.46, y - s * 0.14); c.lineTo(x + s * 0.4, y - s * 0.14); c.quadraticCurveTo(x + s * 0.48, y - s * 0.36, x + s * 0.3, y - s * 0.38);
      c.lineTo(x - s * 0.3, y - s * 0.38); c.quadraticCurveTo(x - s * 0.5, y - s * 0.5, x - s * 0.46, y - s * 0.14); c.fill();
      c.fillStyle = '#ffcc4d'; c.fillRect(x - s * 0.42, y - s * 0.24, s * 0.8, s * 0.035);
      c.fillStyle = '#8a5a35'; c.beginPath(); c.ellipse(x - s * 0.12, y - s * 0.5, s * 0.2, s * 0.17, 0, 0, 7); c.fill();
      c.fillStyle = '#e8282e'; c.fillRect(x + s * 0.04, y - s * 0.62, s * 0.2, s * 0.22);
      c.fillStyle = '#ffcc4d'; c.fillRect(x + s * 0.125, y - s * 0.62, s * 0.03, s * 0.22);
      c.fillStyle = '#38c172'; c.fillRect(x - s * 0.36, y - s * 0.56, s * 0.14, s * 0.16);
      c.lineCap = 'butt';
    },
    vintage(c, x, y, s, col, t, v, spin) {
      // бляшанки на мотузках позаду
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        const cx = x - s * (0.68 + i * 0.13), cy = y - s * 0.05 - Math.abs(Math.sin(t * (8 + v * 10) + i * 2)) * s * 0.08 * (0.3 + v);
        c.beginPath(); c.moveTo(x - s * 0.48, y - s * 0.2); c.lineTo(cx, cy - s * 0.04); c.stroke();
        c.fillStyle = '#cfcfcf'; rr(c, cx - s * 0.035, cy - s * 0.07, s * 0.07, s * 0.08, 2); c.fill();
      }
      trail(c, x - s * 0.5, y, s, v, t, 'petal');
      const wr = s * 0.14;
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(x - s * 0.5, y - wr * 0.9); c.lineTo(x - s * 0.5, y - s * 0.3); c.quadraticCurveTo(x - s * 0.45, y - s * 0.36, x - s * 0.3, y - s * 0.36);
      c.lineTo(x - s * 0.22, y - s * 0.56); c.lineTo(x + s * 0.06, y - s * 0.56); c.lineTo(x + s * 0.12, y - s * 0.34);
      c.lineTo(x + s * 0.44, y - s * 0.32); c.quadraticCurveTo(x + s * 0.52, y - s * 0.3, x + s * 0.5, y - wr * 0.9); c.closePath(); c.fill();
      c.fillStyle = 'rgba(30,10,20,.45)';
      c.beginPath(); c.moveTo(x - s * 0.18, y - s * 0.52); c.lineTo(x + s * 0.03, y - s * 0.52); c.lineTo(x + s * 0.08, y - s * 0.37); c.lineTo(x - s * 0.24, y - s * 0.37); c.closePath(); c.fill();
      c.strokeStyle = shade(col, -0.35); c.lineWidth = Math.max(1.5, s * 0.03);
      c.beginPath(); c.arc(x - s * 0.3, y - wr, wr * 1.35, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
      c.beginPath(); c.arc(x + s * 0.3, y - wr, wr * 1.35, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
      // бант на капоті
      c.fillStyle = '#fff';
      const bx = x + s * 0.3, by = y - s * 0.36;
      c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - s * 0.08, by - s * 0.07); c.lineTo(bx - s * 0.08, by + s * 0.03); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + s * 0.08, by - s * 0.07); c.lineTo(bx + s * 0.08, by + s * 0.03); c.closePath(); c.fill();
      c.fillStyle = '#ecd5a3'; c.fillRect(x + s * 0.46, y - s * 0.27, s * 0.05, s * 0.06);
      wheel(c, x - s * 0.3, y - wr, wr, spin, '#1c1013', '#fbf3e6');
      wheel(c, x + s * 0.3, y - wr, wr, spin, '#1c1013', '#fbf3e6');
    }
  };
  K.drawCar = (kind, c, x, y, s, col, t, v, spin) => (CARS[kind] || CARS.car)(c, x, y, s, col, t, v || 0, spin || 0);

  // Псевдовипадкові числа для статичних декорацій треку
  function rnd(seed) { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }

  // Трек: фон, доріжки, старт і фініш
  K.drawTrack = function (th, c, W, H, lanes, sx, fx, t) {
    const L = lanes.length || 1;
    const top = lanes.y0, lh = lanes.h;
    c.fillStyle = th.bg; c.fillRect(0, 0, W, H);
    const kind = th.track;
    const R = rnd(7);
    for (let i = 0; i < L; i++) {
      const y = top + i * lh;
      if (kind === 'asphalt') {
        c.fillStyle = i % 2 ? '#29292c' : '#252527'; c.fillRect(0, y, W, lh);
      } else if (kind === 'party') {
        c.fillStyle = i % 2 ? '#ff6a52' : '#ff5a43'; c.fillRect(0, y, W, lh);
      } else if (kind === 'nursery') {
        c.fillStyle = lanes.tint ? lanes.tint[i] : (i % 2 ? '#e9f3ff' : '#ffeaf3'); c.fillRect(0, y, W, lh);
      } else if (kind === 'snow') {
        c.fillStyle = i % 2 ? '#dbe9ef' : '#e8f2f5'; c.fillRect(0, y, W, lh);
        c.fillStyle = 'rgba(120,160,175,.18)';
        for (let k = 0; k < 6; k++) c.fillRect(R() * W, y + lh * (0.3 + R() * 0.6), W * 0.08 + R() * W * 0.1, 2);
      } else if (kind === 'ribbon') {
        c.fillStyle = i % 2 ? '#64122f' : '#5a0f2a'; c.fillRect(0, y, W, lh);
      }
      // розділювачі
      c.strokeStyle = kind === 'asphalt' ? 'rgba(255,255,255,.35)' : kind === 'party' ? 'rgba(58,29,23,.25)' :
        kind === 'nursery' ? 'rgba(43,35,64,.12)' : kind === 'snow' ? 'rgba(13,43,36,.15)' : 'rgba(236,213,163,.35)';
      c.lineWidth = 2;
      if (kind === 'asphalt') c.setLineDash([18, 14]);
      c.beginPath(); c.moveTo(0, y + lh); c.lineTo(W, y + lh); c.stroke();
      c.setLineDash([]);
    }
    // декор, однаковий щокадру
    const R2 = rnd(42);
    if (kind === 'party') {
      for (let k = 0; k < 70; k++) {
        c.fillStyle = ['#ffd23f', '#5fe0c0', '#fff4e0', '#3a1d17'][k % 4];
        c.globalAlpha = 0.35;
        const px = R2() * W, py = top + R2() * lh * L;
        c.save(); c.translate(px, py); c.rotate(R2() * 6); c.fillRect(-5, -2, 10, 4); c.restore();
      }
      c.globalAlpha = 1;
    } else if (kind === 'ribbon') {
      for (let k = 0; k < 40; k++) {
        c.fillStyle = k % 2 ? 'rgba(242,184,198,.25)' : 'rgba(251,243,230,.18)';
        c.beginPath(); c.ellipse(R2() * W, top + R2() * lh * L, 6, 3.5, R2() * 6, 0, 7); c.fill();
      }
    } else if (kind === 'nursery') {
      for (let k = 0; k < 26; k++) {
        c.fillStyle = k % 2 ? 'rgba(111,182,255,.18)' : 'rgba(255,127,176,.18)';
        const px = R2() * W, py = top + R2() * lh * L, r = 4 + R2() * 6;
        c.beginPath(); c.arc(px, py, r, 0, 7); c.fill();
      }
    }
    // старт
    c.fillStyle = kind === 'asphalt' ? '#f4f1ea' : kind === 'party' ? '#3a1d17' : kind === 'nursery' ? '#2b2340' : kind === 'snow' ? '#0d2b24' : '#ecd5a3';
    c.globalAlpha = 0.6; c.fillRect(sx - 2, top, 4, lh * L); c.globalAlpha = 1;
    // фініш
    const fw = Math.max(14, W * 0.018), sq = fw / 2;
    const fc = kind === 'asphalt' ? ['#111', '#f4f1ea'] : kind === 'party' ? ['#3a1d17', '#ffd23f'] : kind === 'nursery' ? ['#6fb6ff', '#ff7fb0'] :
      kind === 'snow' ? ['#e8282e', '#ffffff'] : ['#fbf3e6', '#ecd5a3'];
    for (let yy = top, r = 0; yy < top + lh * L; yy += sq, r++) {
      for (let cc = 0; cc < 2; cc++) {
        c.fillStyle = fc[(r + cc) % 2];
        c.fillRect(fx + cc * sq, yy, sq, Math.min(sq, top + lh * L - yy));
      }
    }
  };

  // Сніг для новорічної теми (поверх треку)
  const flakes = [];
  K.drawSnow = function (c, W, H, t) {
    if (!flakes.length) for (let i = 0; i < 90; i++) flakes.push([Math.random(), Math.random(), 1 + Math.random() * 2.5, Math.random() * 6]);
    c.fillStyle = 'rgba(255,255,255,.85)';
    for (const f of flakes) {
      const y = ((f[1] + t * 0.03 * f[2]) % 1) * H, x = (f[0] * W + Math.sin(t + f[3]) * 14) % W;
      c.beginPath(); c.arc(x, y, f[2], 0, 7); c.fill();
    }
  };
})();
