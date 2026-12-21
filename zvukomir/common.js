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
    ny: { name: 'Чек премії', bg: '#1d4a3b', fg: '#f4f3ec', acc: '#f4f3ec', hot: '#c8102e',
      font: "'Handjet', sans-serif", body: "'Sofia Sans Extra Condensed', sans-serif" },
    bd: { name: 'Сейсмограф', bg: '#f6f7f1', fg: '#161616', acc: '#e4322b', hot: '#ffe600',
      font: "'Oi', sans-serif", body: "'Geologica', sans-serif" },
    gp: { name: 'УЗД', bg: '#000000', fg: '#e9e6de', acc: '#7fdbff', hot: '#e9e6de',
      font: "'Tektur', sans-serif", body: "'Tektur', sans-serif" },
    wd: { name: 'Гіркометр', bg: '#f3f5fa', fg: '#1c3f94', acc: '#1c3f94', hot: '#b3123f',
      font: "'Ruslan Display', serif", body: "'Bona Nova', serif" }
  };

  var FONTS_URL = 'https://fonts.googleapis.com/css2?family=Handjet:wght@400;700;800&family=Sofia+Sans+Extra+Condensed:wght@400;700;800&family=Oi&family=Geologica:wght@400;800;900&family=Tektur:wght@400;500&family=Bona+Nova:ital,wght@0,400;0,700;1,400&family=Ruslan+Display&display=swap';

  w.ZV = {
    BROKERS: BROKERS, TOPIC_ROOT: TOPIC_ROOT, rnd: rnd, roomCode: roomCode,
    DEV_BROKER: DEV_BROKER, connect: connect, connectAny: connectAny, Mic: Mic, THEMES: THEMES, FONTS_URL: FONTS_URL
  };
})(window);
