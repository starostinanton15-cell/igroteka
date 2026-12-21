/* Звукомір бажань — спільний код для екрана ведучого та телефона */
(function (w) {
  'use strict';

  // Публічні MQTT-брокери (WebSocket по TLS). Якщо перший недоступний, ведучий бере наступний
  // і передає його номер у посиланні QR (параметр b).
  var BROKERS = [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://test.mosquitto.org:8081'
  ];
  // Для тестів: ?broker=ws://... підміняє список брокерів
  var DEV_BROKER = new URLSearchParams(location.search).get('broker');
  if (DEV_BROKER) BROKERS = [DEV_BROKER];
  var TOPIC_ROOT = 'igroteka/zvukomir/v1/';

  function rnd(n) {
    var s = '', a = 'abcdefghijkmnpqrstuvwxyz23456789';
    for (var i = 0; i < n; i++) s += a[Math.floor(Math.random() * a.length)];
    return s;
  }

  function roomCode() {
    var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    for (var i = 0; i < 5; i++) s += a[Math.floor(Math.random() * a.length)];
    return s;
  }

  // Підключення до брокера з номером idx. cb(err, client)
  function connect(idx, cb) {
    var url = BROKERS[idx] || BROKERS[0];
    var done = false;
    var client = w.mqtt.connect(url, {
      clientId: 'zv_' + rnd(10),
      keepalive: 30,
      reconnectPeriod: 2000,
      connectTimeout: 8000,
      clean: true
    });
    var t = setTimeout(function () {
      if (!done) { done = true; try { client.end(true); } catch (e) {} cb(new Error('timeout')); }
    }, 9000);
    client.once('connect', function () {
      if (done) return;
      done = true; clearTimeout(t); cb(null, client);
    });
  }

  // Ведучий: пробує брокери по черзі. cb(err, client, idx)
  function connectAny(cb, start) {
    var i = start || 0;
    (function next() {
      if (i >= BROKERS.length) return cb(new Error('no broker'));
      var cur = i;
      connect(cur, function (err, c) {
        if (err) { i++; next(); } else cb(null, c, cur);
      });
    })();
  }

  // ===== Мікрофон: рівень гучності 0..1 =====
  // dBFS -58 → 0, -6 → 1. Автопідсилення вимкнене, щоб крик реально відрізнявся від шепоту.
  function Mic() {
    this.level = 0; this.raw = 0; this.ok = false;
    this._buf = null; this._an = null; this._ctx = null; this.stream = null;
  }
  Mic.prototype.start = function () {
    var self = this;
    var AC = w.AudioContext || w.webkitAudioContext;
    self._ctx = new AC();
    var c = { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } };
    return navigator.mediaDevices.getUserMedia(c).catch(function () {
      return navigator.mediaDevices.getUserMedia({ audio: true });
    }).then(function (stream) {
      self.stream = stream;
      var src = self._ctx.createMediaStreamSource(stream);
      var an = self._ctx.createAnalyser();
      an.fftSize = 1024;
      src.connect(an);
      self._an = an;
      self._buf = new Float32Array(an.fftSize);
      self.ok = true;
      if (self._ctx.state === 'suspended') self._ctx.resume();
      return self;
    });
  };
  Mic.prototype.read = function () {
    if (!this.ok) return 0;
    if (this._ctx.state === 'suspended') this._ctx.resume();
    var b = this._buf;
    if (this._an.getFloatTimeDomainData) this._an.getFloatTimeDomainData(b);
    var s = 0;
    for (var i = 0; i < b.length; i++) s += b[i] * b[i];
    var rms = Math.sqrt(s / b.length) || 1e-8;
    var db = 20 * Math.log10(rms);
    var v = (db + 58) / 52;
    v = Math.max(0, Math.min(1, v));
    this.raw = v;
    // швидка атака, повільний спад
    this.level = v > this.level ? this.level + (v - this.level) * 0.6 : this.level + (v - this.level) * 0.12;
    return this.level;
  };

  // Кольори й шрифти тем для телефона (екран ведучого має повні стилі у index.html)
  var THEMES = {
    ny: { name: 'Новорічний корпоратив', bg: '#0d1530', fg: '#f3e6c4', acc: '#d9a441', hot: '#e2483d',
      font: "'Dela Gothic One', sans-serif", body: "'IBM Plex Mono', monospace" },
    bd: { name: 'День народження', bg: '#ffd9c2', fg: '#2a1240', acc: '#ff4f6d', hot: '#7b2ff7',
      font: "'Rubik Mono One', sans-serif", body: "'Rubik', sans-serif" },
    gp: { name: 'Гендер-паті', bg: '#f7f1e8', fg: '#2c2a3a', acc: '#f28bb3', hot: '#6aa9f4',
      font: "'Yeseva One', serif", body: "'Comfortaa', sans-serif" },
    wd: { name: 'Весілля', bg: '#f4ede1', fg: '#3b2a1e', acc: '#b8893b', hot: '#8a2f3c',
      font: "'Cormorant Garamond', serif", body: "'Cormorant Garamond', serif" }
  };

  var FONTS_URL = 'https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=IBM+Plex+Mono:wght@400;600&family=Rubik+Mono+One&family=Rubik:wght@400;700;900&family=Yeseva+One&family=Comfortaa:wght@400;700&family=Cormorant+Garamond:ital,wght@0,500;0,700;1,500&family=Marck+Script&display=swap';

  w.ZV = {
    BROKERS: BROKERS, TOPIC_ROOT: TOPIC_ROOT, rnd: rnd, roomCode: roomCode,
    DEV_BROKER: DEV_BROKER, connect: connect, connectAny: connectAny, Mic: Mic, THEMES: THEMES, FONTS_URL: FONTS_URL
  };
})(window);
