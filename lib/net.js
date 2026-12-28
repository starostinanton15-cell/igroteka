/* Зв'язок екрана, телефонів і пульта: публічний MQTT, але все всередині зашифроване.
   Ключ кімнати живе лише в QR-коді, тому чужі не прочитають ні імен, ні фото. */
(function () {
  const qs = new URLSearchParams(location.search);
  const DEV = qs.get('broker');
  const BROKERS = DEV ? [DEV] : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081'];
  const ROOT = 'igroteka/v2/', PART = 30000;
  const rnd = n => { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; return [...crypto.getRandomValues(new Uint8Array(n))].map(x => a[x % a.length]).join(''); };
  const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const enc = new TextEncoder(), dec = new TextDecoder();

  // Повідомлення: JSON + (необов'язково) двійкові дані: фото, звук, відео
  function pack(o, bin) {
    const j = enc.encode(JSON.stringify(o)), b = bin ? new Uint8Array(bin) : new Uint8Array(0);
    const u = new Uint8Array(4 + j.length + b.length);
    new DataView(u.buffer).setUint32(0, j.length); u.set(j, 4); u.set(b, 4 + j.length); return u;
  }
  function unpack(u) {
    const n = new DataView(u.buffer, u.byteOffset).getUint32(0);
    const o = JSON.parse(dec.decode(u.subarray(4, 4 + n)));
    if (u.length > 4 + n) o.bin = u.slice(4 + n);
    return o;
  }

  class Net {
    constructor(room, key64, broker = 0) { this.room = room; this.key64 = key64; this.broker = broker; this.h = {}; this.parts = new Map(); this.q = Promise.resolve(); this.ok = false; this.tx = Promise.resolve(); }
    async open(subs, onMsg, onState) {
      this.key = await crypto.subtle.importKey('raw', unb64(this.key64), 'AES-GCM', false, ['encrypt', 'decrypt']);
      this.onMsg = onMsg; this.onState = onState || (() => {}); this.subs = subs;
      return this;
    }
    dial(idx, ms) {
      return new Promise(res => {
        const c = mqtt.connect(BROKERS[idx], { clientId: 'ig_' + rnd(12), clean: true, keepalive: 25, reconnectPeriod: 1500, connectTimeout: ms || 8000 });
        let done = false;
        const t = ms && setTimeout(() => { if (!done) { done = true; try { c.end(true); } catch (e) {} res(false); } }, ms);
        c.on('connect', () => {
          if (done && this.c !== c) return;
          c.subscribe(this.subs.map(s => ROOT + this.room + '/' + s), { qos: 1 }, () => { this.ok = true; this.onState(true); if (!done) { done = true; clearTimeout(t); this.c = c; this.broker = idx; res(true); } });
        });
        c.on('close', () => { if (this.c === c) { this.ok = false; this.onState(false); } });
        c.on('error', () => {});
        c.on('message', (t2, m) => { const sub = t2.slice(ROOT.length + this.room.length + 1); this.q = this.q.then(() => this.rx(sub, new Uint8Array(m))).catch(() => {}); });
        if (!ms) this.c = c;
      });
    }
    async any() { for (;;) { for (let i = 0; i < BROKERS.length; i++) if (await this.dial((this.broker + i) % BROKERS.length, 7000)) return; await new Promise(r => setTimeout(r, 2000)); } }
    async rx(sub, u) {
      // заголовок: 8 байт id, 2 номер частини, 2 усього частин
      const v = new DataView(u.buffer, u.byteOffset), n = v.getUint16(10), i = v.getUint16(8);
      let body = u.subarray(12);
      if (n > 1) {
        const id = sub + b64(u.subarray(0, 8)); let p = this.parts.get(id);
        if (!p) { p = { got: 0, a: [] }; this.parts.set(id, p); setTimeout(() => this.parts.delete(id), 90000); }
        if (!p.a[i]) { p.a[i] = body.slice(); p.got++; }
        if (p.got < n) return;
        this.parts.delete(id);
        const len = p.a.reduce((s, x) => s + x.length, 0); body = new Uint8Array(len); let o = 0; for (const x of p.a) { body.set(x, o); o += x.length; }
      }
      const d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: body.subarray(0, 12) }, this.key, body.subarray(12));
      this.onMsg(sub, unpack(new Uint8Array(d)));
    }
    send(sub, o, bin, fast) {
      const job = this.tx.then(async () => {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, pack(o, bin)));
        const all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12);
        const id = crypto.getRandomValues(new Uint8Array(8)), n = Math.ceil(all.length / PART), wait = [];
        for (let i = 0; i < n; i++) {
          const b = all.subarray(i * PART, (i + 1) * PART), u = new Uint8Array(12 + b.length), v = new DataView(u.buffer);
          u.set(id); v.setUint16(8, i); v.setUint16(10, n); u.set(b, 12);
          if (fast && !(this.c && this.c.connected)) return;
          wait.push(new Promise(r => this.c.publish(ROOT + this.room + '/' + sub, u, { qos: fast ? 0 : 1 }, r)));
        }
        return wait;
      }).catch(() => []);
      this.tx = job;
      return job.then(w => Promise.all(w || []));
    }
  }
  const newKey = () => b64(crypto.getRandomValues(new Uint8Array(16)));
  window.IG = window.IG || {};
  Object.assign(IG, { Net, rnd, newKey, qs, DEV, b64, unb64 });

  IG.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  IG.clean = (s, n) => String(s || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  IG.plural = (n, a, b, c) => { const x = n % 100, y = n % 10; return x > 10 && x < 20 ? c : y === 1 ? a : y > 1 && y < 5 ? b : c; };
  IG.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // Гучність 0..1
  IG.Mic = class {
    async start() {
      const AC = window.AudioContext || window.webkitAudioContext; this.ctx = this.ctx || new AC(); this.ctx.resume();
      const c = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: c }).catch(e => { if (e.name === 'NotAllowedError') throw e; return navigator.mediaDevices.getUserMedia({ audio: true }); });
      this.an = this.ctx.createAnalyser(); this.an.fftSize = 1024; this.ctx.createMediaStreamSource(this.stream).connect(this.an); this.buf = new Float32Array(1024); this.level = 0;
    }
    read() {
      if (!this.an) return 0; if (this.ctx.state === 'suspended') this.ctx.resume();
      this.an.getFloatTimeDomainData(this.buf); let s = 0; for (const x of this.buf) s += x * x;
      const v = Math.max(0, Math.min(1, (20 * Math.log10(Math.sqrt(s / 1024) || 1e-8) + 55) / 49));
      return this.level += (v - this.level) * (v > this.level ? .6 : .15);
    }
  };
})();
