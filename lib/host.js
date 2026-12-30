/* Екран залу: кімната, гравці, годинник, пульт, налаштування. Сама гра лежить у games/<id>.js */
(function () {
  const $ = s => document.querySelector(s), D = IG.D, X = IG.sfx, esc = IG.esc;
  const COL = ['#ff5a4f', '#ffb300', '#36c26e', '#2f9bff', '#b06bff', '#ff6fb5', '#17c3c3', '#c8d62b', '#ff8a3d', '#8fa3ff', '#e8483f', '#4fd1a5'];
  // --- сховище (налаштування з фото, стіна знімків) ---
  const db = new Promise(r => { const q = indexedDB.open('igroteka', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => r(q.result); q.onerror = () => r(null); });
  const kv = IG.kv = {
    async get(k) { const d = await db; if (!d) return; return new Promise(r => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(); }); },
    async set(k, v) { const d = await db; if (!d) return; return new Promise(r => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = t.onerror = () => r(); }); },
    async del(k) { const d = await db; if (d) d.transaction('kv', 'readwrite').objectStore('kv').delete(k); }
  };
  const gid = IG.qs.get('g');
  const H = IG.H = { players: [], phase: 'lobby', S: {}, clock: 0, left: 0, paused: false, hz: 8, W: 1920, HH: 1080 };
  let def, G, cv, c, bg, seq = 0, curView = { t: 'msg', h: 'Зачекай хвилинку' }, tasks = [], tm = null, ctl = [], mod = [], net, rnet, remotes = 0, last = 0;

  // --- гравці ---
  const find = id => H.players.find(p => p.id === id);
  H.list = () => H.players.filter(p => !p.gone);
  H.n = () => H.list().length;
  H.byIdx = i => H.players.find(p => p.i === i);
  H.ranked = k => H.list().slice().sort((a, b) => (b[k || 'score'] || 0) - (a[k || 'score'] || 0));
  let pi = 0;
  async function join(id, m, bot) {
    let p = find(id); const fresh = !p;
    if (!p) { if (H.players.length >= 500) return; p = { id, i: pi++, color: COL[H.players.length % COL.length], score: 0, seq: -1, t0: H.clock }; H.players.push(p); }
    p.name = IG.clean(m.name, 16) || 'Гість'; p.gone = false; p.bot = !!bot; p.seen = Date.now();
    if (m.date) p.date = m.date; if (m.team != null) p.team = m.team; if (m.color && /^#[0-9a-f]{6}$/i.test(m.color)) p.color = m.color;
    if (m.bin) { p.pic = m.bin; try { p.img = await D.toImg(m.bin); } catch (e) {} }
    H.hz = Math.max(2, Math.min(8, Math.floor(500 / Math.max(1, H.n()))));
    if (G.join) G.join(p, fresh); if (fresh) X.pop();
    push(p, true); save(); refresh();
  }
  H.kick = p => { H.to(p, { t: 'msg', h: 'Дякуємо за гру', p: 'Тебе відключили від кімнати.' }); p.gone = true; H.players = H.players.filter(q => q !== p); if (G.leave) G.leave(p); save(); refresh(); };
  const save = () => { try { sessionStorage.setItem('ig:' + gid, JSON.stringify({ room: net.room, key: net.key64, r2: rnet.room, k2: rnet.key64, b: net.broker, pl: H.players.filter(p => !p.bot).map(p => ({ id: p.id, i: p.i, name: p.name, color: p.color, score: p.score, team: p.team, date: p.date })) })); } catch (e) {} };

  // --- що бачить телефон ---
  const wire = v => { const o = Object.assign({}, v, { q: seq, hz: H.hz }); delete o.bin; if (H.tleft != null && v.timer) o.sec = Math.ceil(H.left); return o; };
  H.phone = v => { seq++; curView = v; for (const p of H.players) { p.view = null; if (p.bot) botView(p, v); } if (net && net.c) net.send('a', wire(v), v.bin); };
  H.to = (p, v) => { if (!p) return; seq++; p.view = v; p.vq = seq; if (p.bot) return botView(p, v); if (net && net.c) net.send('u/' + p.id, wire(v), v.bin); };
  const push = (p, force) => { const v = p.view || curView; if (p.bot) return botView(p, v); if (force) net.send('u/' + p.id, Object.assign(wire(v), { me: { name: p.name, color: p.color, team: p.team } }), v.bin); };

  H.info = (p, x, bz) => { if (!p.bot && net && net.c) net.send('u/' + p.id, { t: 'info', x, buzz: bz }, null, true); };

  // --- годинник, який уміє стояти на паузі ---
  H.after = (ms, fn) => { const t = { at: H.clock + ms / 1000, fn }; tasks.push(t); return t; };
  H.clear = () => { tasks = []; tm = null; H.left = 0; H.tleft = null; };
  H.timer = (sec, end, each) => { tm = { end, each, s: Math.ceil(sec) }; H.left = sec; H.tleft = sec; };
  H.stopTimer = () => { tm = null; H.tleft = null; };
  function step() {
    const now = performance.now(), dt = Math.min(1.2, (now - last) / 1000); last = now; if (H.paused) return 0;
    H.clock += dt;
    for (const t of tasks.slice()) if (H.clock >= t.at && tasks.includes(t)) { tasks.splice(tasks.indexOf(t), 1); t.fn(); }
    if (tm) { H.left = Math.max(0, H.left - dt); const s = Math.ceil(H.left); if (s !== tm.s) { tm.s = s; if (s <= 5 && s > 0) X.tick(); if (tm.each) tm.each(s); } if (H.left <= 0) { const e = tm.end; tm = null; H.tleft = null; e && e(); } }
    if (G.tick) G.tick(dt); return dt;
  }
  H.ease = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-(k || 6) * dt));

  // --- фази й кнопки ведучого ---
  H.set = (ph, buttons) => { H.phase = ph; H.t0 = H.clock; H.controls(buttons || []); document.body.dataset.phase = ph; };
  H.since = () => H.clock - (H.t0 || 0);
  H.controls = b => {
    ctl = b.slice();
    if (H.phase !== 'lobby') { ctl.push({ id: '_pause', l: H.paused ? 'Продовжити' : 'Пауза' }); ctl.push({ id: '_lobby', l: 'У лобі' }); }
    refresh();
  };
  H.lobby = () => { H.clear(); H.paused = false; H.set('lobby', G.lobbyControls ? G.lobbyControls() : [{ id: 'start', l: def.startLabel || 'Почати', main: 1 }]); if (G.lobby) G.lobby(); H.phone(G.lobbyView ? G.lobbyView() : { t: 'msg', h: 'Ти в грі', p: 'Дивись на екран. Скоро почнемо.', me: 1 }); };
  H.press = (id, arg) => {
    X.init();
    if (id === '_pause') { H.paused = !H.paused; if (H.paused) { if (net) net.send('a', { t: 'msg', h: 'Пауза', p: 'Ведучий зупинив гру на хвилинку.', q: ++seq }); } else H.players.forEach(p => push(p, true)); H.controls(ctl.filter(x => x.id[0] !== '_')); return; }
    if (id === '_lobby') return H.lobby();
    if (H.paused) return; if (id === 'start' && H.phase === 'lobby' && def.min && H.n() < def.min) return H.toast(`Потрібно щонайменше ${def.min} ${IG.plural(def.min, 'гравець', 'гравці', 'гравців')}`);
    G.press && G.press(id, arg);
  };
  H.note = s => { H._note = s; refresh(); };
  H.toast = s => { const e = $('#toast'); e.textContent = s; e.className = 'on'; clearTimeout(H._tt); H._tt = setTimeout(() => e.className = '', 3200); };

  // --- модерація ---
  // item: {id, by, text?, img?, bin?, ok(text), no()}
  H.moderate = it => { it.id = IG.rnd(6); mod.push(it); X.click(); if (remotes) sendMod(it); refresh(); };
  const sendMod = it => rnet.send('m', { id: it.id, by: it.by, text: it.text, video: it.video, add: 1 }, it.thumb || (it.video ? null : it.bin));
  const modAct = (id, yes, text) => { const i = mod.findIndex(x => x.id === id); if (i < 0) return; const it = mod.splice(i, 1)[0]; yes ? it.ok(text != null ? IG.clean(text, 300) : it.text) : it.no && it.no(); if (remotes) rnet.send('m', { id, del: 1 }); refresh(); };
  H.modCount = () => mod.length;

  // --- службова панель і пульт ---
  let rt; function refresh() { clearTimeout(rt); rt = setTimeout(refresh2, 30); }
  function refresh2() {
    if (!def) return;
    document.body.classList.toggle('few', H.phase === 'lobby' && H.n() < (def.min || 0));
    const bar = $('#bar'); bar.innerHTML = ctl.filter(b => !b.r).map(b => `<button data-c="${b.id}" class="${b.main ? 'b' : 'b2'}">${esc(b.l)}</button>`).join('');
    $('#modn').textContent = mod.length || ''; $('#mod').innerHTML = mod.length ? mod.map(m => `<div class="mi" data-m="${m.id}">${m.bin && !m.video ? `<img src="${m.url || (m.url = URL.createObjectURL(new Blob([m.bin])))}">` : ''}<div><b>${esc(m.by)}</b>${m.text != null ? `<textarea>${esc(m.text)}</textarea>` : m.video ? '<i>відео</i>' : ''}</div><button data-y>Показати</button><button data-n>Прибрати</button></div>`).join('') : '<p>Нових повідомлень немає.</p>';
    $('#plist').innerHTML = H.list().map(p => `<span style="--c:${p.color}">${esc(p.name)}<button data-k="${p.i}" title="Прибрати">×</button></span>`).join('') || '<p>Поки нікого.</p>';
    if (rnet && rnet.c && remotes) rnet.send('c', { g: def.name, ph: H.phase, ctl, note: H._note || '', n: H.n(), pl: H.list().slice(0, 200).map(p => [p.i, p.name, p.color]) });
  }
  H.refresh = refresh;

  // --- QR ---
  let qrm, qrw;
  const link = (pg, h) => { const u = new URL(pg, location.href); u.search = IG.DEV ? '?broker=' + encodeURIComponent(IG.DEV) : ''; u.hash = h; return u.href; };
  const mk = s => { const q = qrcode(0, 'M'); q.addData(s); q.make(); return q; };
  H.joinUrl = () => link('p.html', [gid, net.room, net.key64, net.broker].join('.'));
  H.pultUrl = () => link('pult.html', [gid, rnet.room, rnet.key64, rnet.broker].join('.'));
  const drawQr = (c, q, x, y, s, dark, light) => { const n = q.getModuleCount(), k = s / (n + 4); if (light) { c.fillStyle = light; c.fillRect(x, y, s, s); } c.fillStyle = dark || '#000'; for (let r = 0; r < n; r++) for (let i = 0; i < n; i++) if (q.isDark(r, i)) c.fillRect(x + (i + 2) * k, y + (r + 2) * k, k + .6, k + .6); };
  H.qr = (c, x, y, s, dark, light) => { if (net && net.ok && qrm) drawQr(c, qrm, x, y, s, dark, light || '#fff'); else { c.fillStyle = light || '#fff'; c.fillRect(x, y, s, s); D.text(c, "З'єднуюсь…", x + s / 2, y + s / 2, s * .09, dark || '#000', 'Inter', { w: 700 }); } };
  const qrSvg = s => { const q = mk(s), n = q.getModuleCount(); let d = ''; for (let r = 0; r < n; r++) for (let i = 0; i < n; i++) if (q.isDark(r, i)) d += `M${i + 2} ${r + 2}h1v1h-1z`; return `<svg viewBox="0 0 ${n + 4} ${n + 4}"><path fill="#fff" d="M0 0h${n + 4}v${n + 4}H0z"/><path d="${d}"/></svg>`; };

  // --- картинки з налаштувань ---
  const ic = {}; H.img = src => { if (!src) return null; if (!ic[src]) { const i = new Image(); i.src = src; ic[src] = i; } return ic[src].complete && ic[src].naturalWidth ? ic[src] : null; };

  // --- тестові гравці ---
  const BN = ['Оля', 'Богдан', 'Катя', 'Тарас', 'Іра', 'Макс', 'Соня', 'Юрко', 'Настя', 'Денис', 'Леся', 'Влад', 'Аліна', 'Ромко', 'Даша', 'Ігор', 'Віка', 'Степан', 'Юля', 'Артем'];
  let bn = 0;
  H.bots = n => { const J = def.join || {}; for (let i = 0; i < n; i++) { const k = bn++; join('bot' + IG.rnd(6), { name: BN[k % BN.length] + (k >= BN.length ? ' ' + (1 + k / BN.length | 0) : ''), date: J.date ? [1 + Math.random() * 28 | 0, 1 + Math.random() * 12 | 0] : null, team: J.teams ? k % (typeof J.teams === 'function' ? J.teams(H) : J.teams).length : null }, true); } };
  const botPic = async (p, w = 640, h = 480) => { const k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d'), a = Math.random() * 360 | 0; g.fillStyle = `hsl(${a},45%,55%)`; g.fillRect(0, 0, w, h); g.fillStyle = `hsl(${a + 40},50%,40%)`; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 40 + Math.random() * 90, 0, 7); g.fill(); } D.face(g, Object.assign({}, p, { img: null }), w / 2, h / 2, h * .32); return new Uint8Array(await (await new Promise(r => k.toBlob(r, 'image/jpeg', .8))).arrayBuffer()); };
  H.botPic = botPic;
  function botView(p, v) {
    p.bv = v; clearTimeout(p.bt); const wait = (v.sec ? v.sec * .55 : 3) * 1000 * Math.random() + 500;
    const say = (m, d) => p.bt = setTimeout(() => { if (p.bv === v && !p.gone && !H.paused) input(p, m); else if (p.bv === v && H.paused) say(m, 900); }, d == null ? wait : d);
    if (v.t === 'choice') say({ a: v.multi ? IG.shuffle(v.opts.map((_, i) => i)).slice(0, 1 + Math.random() * 3 | 0) : Math.random() * v.opts.length | 0 });
    else if (v.t === 'rate') say({ a: 1 + Math.random() * v.max | 0 });
    else if (v.t === 'text') say({ x: v.demo ? v.demo[Math.random() * v.demo.length | 0] : 'Вітаю!' });
    else if (v.t === 'num') say({ x: Math.round((v.min || 0) + Math.random() * ((v.max || 100) - (v.min || 0))) });
    else if (v.t === 'rec') p.bt = setTimeout(() => { if (p.bv !== v) return; input(p, { rs: 1 }); p.bt = setTimeout(() => p.bv === v && input(p, { audio: 1, bin: botWav(v.len || 4), ty: 'audio/wav' }), (v.len || 4) * 1000); }, 900);
    else if (v.t === 'swipe') { let i = 0; const go = () => { if (p.bv !== v || i >= v.items.length) return; input(p, { s: v.items[i].id, y: Math.random() < .55 ? 1 : 0 }); i++; p.bt = setTimeout(go, 500 + Math.random() * 900); }; p.bt = setTimeout(go, 800); }
    else if (v.t === 'photo' || v.t === 'media') p.bt = setTimeout(async () => { const b = await botPic(p); if (p.bv === v) input(p, { photo: 1, bin: b, cap: v.cap ? 'Обіймаю всіх!' : undefined }); }, wait);
  }
  const botWav = sec => { const r = 8000, n = sec * r | 0, b = new DataView(new ArrayBuffer(44 + n * 2)), s = (o, t) => [...t].forEach((x, i) => b.setUint8(o + i, x.charCodeAt(0))); s(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, r, true); b.setUint32(28, r * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, n * 2, true); const f = 180 + Math.random() * 200; for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, Math.sin(i / r * 6.283 * f * (1 + .3 * Math.sin(i / r * 9))) * 9000 * Math.abs(Math.sin(i / r * 5)), true); return new Uint8Array(b.buffer); };
  H.audio = async bin => X.init().decodeAudioData(bin.slice().buffer);
  H.playBuf = (b, done) => { const s = X.init().createBufferSource(); s.buffer = b; s.connect(X.out); s.start(); if (done) s.onended = done; return s; };
  function botTick() {
    if (H.paused) return; const t = performance.now() / 1000;
    for (const p of H.players) if (p.bot && p.bv) { const v = p.bv, z = p.i * 1.7;
      if (v.t === 'mic') fast(p, { v: Math.max(0, .5 + .3 * Math.sin(t * (1 + p.i % 5 * .13) + z) + .2 * Math.random()) });
      else if (v.t === 'tap') fast(p, { n: Math.random() * 2.4 | 0 });
      else if (v.t === 'pad') { if (Math.random() < .1) fast(p, { d: Math.random() * 4 | 0 }); }
      else if (v.t === 'light' && v.sense) fast(p, { m: Math.random() * .8, v: Math.random() * .8 });
      else if (v.t === 'shake') { if (Math.random() < .06) fast(p, { throw: 1, pw: .4 + Math.random() * .6 }); }
      else if (v.t === 'draw') { p.dx = p.dx || [.5, .5, 0]; const d = p.dx; const pts = []; for (let i = 0; i < 4; i++) { d[2] += (Math.random() - .45) * 1.5; d[0] = Math.max(.08, Math.min(.92, d[0] + Math.cos(d[2]) * .035)); d[1] = Math.max(.08, Math.min(.92, d[1] + Math.sin(d[2]) * .035)); pts.push(d[0], d[1]); } if (Math.random() < .04) { p.dc = Math.random() * 6 | 0; p.nw = 1; } fast(p, { st: [{ c: v.colors ? v.colors[(p.dc || 0) % v.colors.length] : '#111', w: .012, n: p.nw || p.dv !== v ? 1 : 0, p: pts }] }); p.nw = 0; p.dv = v; }
    }
  }

  // --- вхідні повідомлення ---
  const input = (p, m) => { if (H.paused) return; G.input && G.input(p, m); };
  const fast = (p, m) => { if (!H.paused && G.fast) G.fast(p, m); };
  function onMsg(sub, m) {
    const [k, id] = sub.split('/'); if (!/^[a-z0-9]{4,20}$/.test(id || '')) return;
    if (k === 'f') { const p = find(id); if (p) { p.seen = Date.now(); fast(p, m); } return; }
    if (m.k === 'hi') return join(id, m);
    const p = find(id); if (!p) return net.send('u/' + id, { t: 'who' });
    p.seen = Date.now();
    if (m.k === 'ping') { const want = p.view ? p.vq : null; if (!H.paused && m.q !== seq && (want == null || m.q < want)) push(p, true); return; }
    if (m.k === 'in') m.st ? fast(p, m) : input(p, m);
  }
  function onRemote(sub, m) {
    if (m.k === 'hi') { remotes++; refresh(); mod.forEach(sendMod); }
    else if (m.k === 'press') H.press(String(m.id), m.arg); else if (m.k === 'mod') modAct(m.id, m.yes, m.text);
    else if (m.k === 'kick') { const p = H.byIdx(m.i); if (p) H.kick(p); }
  }

  // --- налаштування ---
  const fld = (f, v, path) => {
    const id = `data-f="${path}"`;
    if (f.t === 'num') return `<label>${esc(f.l)}<input type="number" ${id} min="${f.min ?? 0}" max="${f.max ?? 9999}" value="${esc(v)}"></label>`;
    if (f.t === 'pass') return `<label>${esc(f.l)}<input type="password" autocomplete="off" ${id} maxlength="200" value="${esc(v)}"></label>`;
    if (f.t === 'bool') return `<label class="ck"><input type="checkbox" ${id} ${v ? 'checked' : ''}><span>${esc(f.l)}</span></label>`;
    if (f.t === 'sel') return `<label>${esc(f.l)}<select ${id}>${f.o.map(o => `<option value="${esc(o[0])}" ${o[0] === v ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label>`;
    if (f.t === 'pics') return `<div class="pk"><b>${esc(f.l)}</b>${f.o.map(o => `<label><input type="radio" name="${path}" ${id} value="${esc(o[0])}" ${o[0] === v ? 'checked' : ''}><img src="${esc(o[1])}" alt=""></label>`).join('')}</div>`;
    if (f.t === 'area') return `<label>${esc(f.l)}<textarea ${id} rows="${f.rows || 5}">${esc((v || []).join('\n'))}</textarea></label>`;
    if (f.t === 'img') return `<label class="im">${esc(f.l)}<input type="file" accept="image/*" ${id}>${v ? `<img src="${v}"><button data-rm="${path}">Прибрати фото</button>` : ''}</label>`;
    if (f.t === 'imgs') return `<label class="im">${esc(f.l)}<input type="file" accept="image/*" multiple ${id}></label>${(v || []).length ? `<div class="pk">${v.map((x, i) => `<div><img src="${x}" alt=""><button data-del="${path}.${i}">Прибрати</button></div>`).join('')}</div>` : ''}`;
    if (f.t === 'snd') return `<label class="im">${esc(f.l)}<input type="file" accept="audio/*" ${id}>${v ? `<em>${esc(v.n)}</em><button data-rm="${path}">Прибрати трек</button>` : ''}</label>`;
    if (f.t === 'rows') return `<fieldset><legend>${esc(f.l)}</legend>${(v || []).map((r, i) => `<div class="rw"><em>${i + 1}</em><div>${f.f.map(g => fld(g, r[g.k], `${path}.${i}.${g.k}`)).join('')}</div><button data-del="${path}.${i}">Видалити</button></div>`).join('')}<button data-add="${path}">Додати</button></fieldset>`;
    return `<label>${esc(f.l)}<input ${id} maxlength="${f.max || 80}" value="${esc(v)}"></label>`;
  };
  const dflt = () => Object.fromEntries((def.settings || []).map(f => [f.k, structuredClone(f.d)]));
  const at = (path) => { const a = path.split('.'); let o = H.S; while (a.length > 1) o = o[a.shift()]; return [o, a[0]]; };
  const fdef = path => { const a = path.split('.'), f = def.settings.find(x => x.k === a[0]); return a.length > 1 ? f.f.find(x => x.k === a[2]) : f; };
  const persist = () => { kv.set('set:' + gid, H.S); if (G.settings) G.settings(); if (H.phase === 'lobby') { if (G.lobby) G.lobby(); } H.redraw(); };
  function openSet() {
    const f = $('#set'); f.innerHTML = `<h3>Налаштування</h3>${(def.settings || []).map(x => fld(x, H.S[x.k], x.k)).join('') || '<p>Тут налаштовувати нічого.</p>'}<h3>Wi-Fi залу</h3><label>Назва мережі<input id="wn" value="${esc(localStorage.igWn || '')}"></label><label>Пароль<input id="wp" value="${esc(localStorage.igWp || '')}"></label><button data-reset>Повернути як було</button>`;
  }
  // Маленьке квадратне фото гравця для телефонів (base64)
  H.thumb = (p, s = 200) => { if (p.th && p.thi === p.img) return p.th; const k = document.createElement('canvas'); k.width = k.height = s; const g = k.getContext('2d'); if (p.img) D.cover(g, p.img, 0, 0, s, s); else { g.fillStyle = '#fff'; g.fillRect(0, 0, s, s); D.face(g, p, s / 2, s / 2, s * .42); } p.thi = p.img; return p.th = k.toDataURL('image/jpeg', .7).split(',')[1]; };
  H.jpeg = (w, h, fn) => { const k = document.createElement('canvas'); k.width = w; k.height = h; fn(k.getContext('2d')); return Uint8Array.from(atob(k.toDataURL('image/jpeg', .86).split(',')[1]), x => x.charCodeAt(0)); };
  H.pick = (l, list, pre) => H.controls([...list.slice(0, 60).map(p => ({ id: pre + p.i, l: p.name })), { id: pre + '-', l }]);
  // Стіна: фото, відео й тексти гостей, що переживають перезавантаження сторінки
  H.wall = key => {
    const W = { items: [], key: 'wall:' + gid + ':' + key };
    const prep = async it => { if (it.bin && !it.video) try { it.img = await D.toImg(it.bin); } catch (e) { it.bad = 1; } if (it.video && it.bin) { const v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.src = URL.createObjectURL(new Blob([it.bin], { type: it.ty || 'video/mp4' })); v.play().catch(() => {}); it.img = v; } it.t = H.clock; return it; };
    let tt; W.save = () => { clearTimeout(tt); tt = setTimeout(() => kv.set(W.key, W.items.map(({ img, t, ...r }) => r)), 400); };
    W.add = async o => { const it = await prep(Object.assign({ id: IG.rnd(6) }, o)); if (it.bad) return null; W.items.push(it); W.save(); return it; };
    W.load = async () => { for (const o of await kv.get(W.key) || []) { const it = await prep(o); if (!it.bad) { it.t = -9; W.items.push(it); } } };
    W.clear = () => { W.items.length = 0; W.save(); }; W.del = it => { const i = W.items.indexOf(it); if (i >= 0) W.items.splice(i, 1); W.save(); };
    W.zip = () => { const f = W.items.filter(i => i.bin).map((i, n) => [`${String(n + 1).padStart(3, '0')}-${(i.by || 'gist').replace(/[^\wа-яіїєґ -]/gi, '')}.${i.video ? (/mp4/.test(i.ty) ? 'mp4' : 'webm') : 'jpg'}`, i.bin]); if (!f.length) return H.toast('Поки нема чого зберігати'); const a = document.createElement('a'); a.href = URL.createObjectURL(zip(f)); a.download = gid + '.zip'; a.click(); };
    return W;
  };
  const crcT = [...Array(256)].map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const zip = files => { const e = new TextEncoder(), out = [], cd = []; let off = 0; for (const [name, d] of files) { const n = e.encode(name); let crc = ~0; for (const x of d) crc = crcT[(crc ^ x) & 255] ^ (crc >>> 8); crc = ~crc >>> 0; const h = new DataView(new ArrayBuffer(30)), q = new DataView(new ArrayBuffer(46)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true); q.setUint32(0, 0x02014b50, true); q.setUint16(4, 20, true); q.setUint16(6, 20, true); q.setUint16(8, 0x800, true); q.setUint32(16, crc, true); q.setUint32(20, d.length, true); q.setUint32(24, d.length, true); q.setUint16(28, n.length, true); q.setUint32(42, off, true); out.push(h, n, d); cd.push(q, n); off += 30 + n.length + d.length; } const L = cd.reduce((s, x) => s + (x.byteLength), 0), z = new DataView(new ArrayBuffer(22)); z.setUint32(0, 0x06054b50, true); z.setUint16(8, files.length, true); z.setUint16(10, files.length, true); z.setUint32(12, L, true); z.setUint32(16, off, true); return new Blob([...out, ...cd, z], { type: 'application/zip' }); };
  // Менша чіткість екрана для слабкого ноутбука; координати в іграх лишаються ті самі
  H.q = 1; H.scale = q => { H.q = q; cv.width = Math.round(H.W * q); cv.height = Math.round(H.HH * q); cv.style.width = H.W + 'px'; cv.style.height = H.HH + 'px'; };
  H.redraw = () => { if (G.bg) { const k = bg.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, H.W, H.HH); G.bg(k); } };
  const readFile = (file, max) => new Promise(r => { const im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), q = document.createElement('canvas'); q.width = im.width * k; q.height = im.height * k; q.getContext('2d').drawImage(im, 0, 0, q.width, q.height); r(q.toDataURL('image/jpeg', .85)); }; im.onerror = () => r(null); im.src = URL.createObjectURL(file); });

  // --- запуск ---
  const css = t => `:root{--bg:${t.bg};--ink:${t.ink};--btn:${t.btn};--bi:${t.bi};--acc:${t.acc || t.btn};--f:'${t.font}',Inter,sans-serif;--fb:'${t.body || 'Inter'}',Inter,sans-serif}${t.css || ''}`;
  IG.themeCss = css;
  IG.boot = async d => {
    def = d; document.title = d.name + ' · Ігротека'; const st = document.createElement('style'); st.textContent = css(d.theme); document.head.append(st);
    document.body.innerHTML = `<div id="st"><canvas id="cv" width="1920" height="1080"></canvas><div id="dom"></div><div id="bar"></div></div><div id="toast"></div>
      <nav id="nav"><a href="index.html">Усі ігри</a><button data-p="set">Налаштування</button><button data-p="pult">Пульт</button><button data-p="test">Гравці</button><button data-p="mod">Модерація <b id="modn"></b></button><button data-p="wifi">Wi-Fi</button><button id="fs">Повний екран</button><button id="snd">Звук є</button></nav>
      <aside id="p"><button id="x">Закрити</button><div id="set"></div><div id="pult"></div><div id="test"><h3>Гравці</h3><div id="plist"></div><h3>Перевірити без гостей</h3><p>Тестові гравці самі відповідають і грають.</p><button data-bots="1">+1</button><button data-bots="5">+5</button><button data-bots="20">+20</button><button data-bots="0">Прибрати тестових</button></div><div id="mod"></div><div id="wifi"></div></aside>`;
    cv = $('#cv'); c = cv.getContext('2d'); bg = document.createElement('canvas'); if (d.portrait) { H.W = 1080; H.HH = 1920; $('#st').style.cssText = 'width:1080px;height:1920px'; document.body.classList.add('pt'); } cv.width = bg.width = H.W; cv.height = bg.height = H.HH;
    const fit = () => { const k = Math.min(innerWidth / H.W, innerHeight / H.HH); $('#st').style.transform = `translate(${(innerWidth - H.W * k) / 2}px,${(innerHeight - H.HH * k) / 2}px) scale(${k})`; }; addEventListener('resize', fit); fit();
    document.body.style.background = d.theme.bg;
    H.S = Object.assign(dflt(), await kv.get('set:' + gid) || {});
    if (IG.DEV && IG.qs.get('set')) Object.assign(H.S, JSON.parse(IG.qs.get('set')));
    G = H.G = d.make(H);
    const fam = [...new Set([d.theme.font, d.theme.body || 'Inter', 'Inter', ...(d.fonts || [])])]; await Promise.all(fam.map(f => document.fonts.load(`900 40px '${f}'`, 'АБґїabc123').catch(() => {})));
    let sv = null; try { sv = JSON.parse(sessionStorage.getItem('ig:' + gid)); } catch (e) {}
    net = await new IG.Net(sv ? sv.room : IG.rnd(8), sv ? sv.key : IG.newKey(), sv ? sv.b : +IG.qs.get('b') || 0).open(['h/+', 'f/+'], onMsg, ok => { $('#nav').classList.toggle('off', !ok); });
    rnet = await new IG.Net(sv ? sv.r2 : IG.rnd(8), sv ? sv.k2 : IG.newKey(), 0).open(['r/+'], onRemote);
    if (sv) { sv.pl.forEach(p => H.players.push(Object.assign({ seq: -1, t0: 0, seen: 0 }, p))); pi = Math.max(-1, ...H.players.map(p => p.i)) + 1; H.players.forEach(p => G.join && G.join(p, true)); }
    if (G.init) await G.init();
    H.redraw(); H.lobby(); if (+IG.qs.get('bots')) H.bots(Math.min(60, +IG.qs.get('bots'))); last = performance.now();
    const loop = () => { const dt = step(); c.setTransform(H.q, 0, 0, H.q, 0, 0); c.globalAlpha = 1; c.drawImage(bg, 0, 0); G.draw(c, H.clock, dt); if (H.paused) { c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, 0, H.W, H.HH); D.text(c, 'ПАУЗА', H.W / 2, H.HH / 2, 190, '#fff', d.theme.font); } requestAnimationFrame(loop); };
    requestAnimationFrame(loop); setInterval(() => { if (document.hidden) step(); }, 250); setInterval(botTick, 150);
    net.any().then(async () => { rnet.broker = net.broker; save(); qrm = mk(H.joinUrl()); if (!(await rnet.dial(net.broker, 9000))) rnet.any().then(refresh); if (sv) { remotes = 1; refresh(); } $('#pult').dataset.ok = 1; window.READY = 1; });

    // події сторінки
    let idle; const wake = () => { document.body.classList.add('mv'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.remove('mv'), 2600); }; addEventListener('mousemove', wake); addEventListener('touchstart', wake); wake();
    addEventListener('pointerdown', () => X.init(), true);
    cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); if (G.click) G.click((e.clientX - r.left) / r.width * H.W, (e.clientY - r.top) / r.height * H.HH); });
    $('#bar').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { X.init(); X.click(); H.press(b.dataset.c); } };
    addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; X.init(); if (G.key && G.key(e) === true) return e.preventDefault(); if (e.code === 'Space' || e.code === 'PageDown' || e.code === 'ArrowRight') { e.preventDefault(); const b = ctl.find(x => x.main); if (b) H.press(b.id); } if (e.code === 'Escape') $('#p').className = ''; if (e.code === 'KeyP') H.press('_pause'); });
    const open = k => { $('#p').className = 'on ' + k; if (k === 'set') openSet(); if (k === 'pult') $('#pult').innerHTML = `<h3>Пульт ведучого</h3><p>Скануй своїм телефоном. Гостям цей код не показуй.</p>${qrSvg(H.pultUrl())}<a target="_blank" href="${H.pultUrl()}">Відкрити пульт в окремому вікні</a><p>Клавіші: пробіл це головна кнопка, P це пауза.</p>`; if (k === 'wifi') { const n = localStorage.igWn, q = s => s.replace(/([\\;,:"])/g, '\\$1'); $('#wifi').innerHTML = `<h3>Wi-Fi залу</h3>` + (n ? qrSvg(`WIFI:T:${localStorage.igWp ? 'WPA' : 'nopass'};S:${q(n)};P:${q(localStorage.igWp || '')};;`) + `<p>${esc(n)}</p>` : '<p>Впиши назву мережі й пароль у налаштуваннях, і тут буде QR для гостей.</p>'); } };
    $('#nav').onclick = e => { const b = e.target.closest('[data-p]'); if (b) open(b.dataset.p); };
    $('#x').onclick = () => { $('#p').className = ''; };
    $('#fs').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    $('#snd').onclick = e => { X.mute = !X.mute; e.target.textContent = X.mute ? 'Звук вимк.' : 'Звук є'; };
    $('#p').addEventListener('click', e => {
      const t = e.target, q = t.dataset; if (q.bots != null) { +q.bots ? H.bots(+q.bots) : H.players.filter(p => p.bot).forEach(H.kick); }
      if (q.k != null) { const p = H.byIdx(+q.k); if (p) H.kick(p); }
      const m = t.closest('[data-m]'); if (m && ('y' in q || 'n' in q)) { const ta = m.querySelector('textarea'); modAct(m.dataset.m, 'y' in q, ta && ta.value); }
      if (q.add) { e.preventDefault(); const f = fdef(q.add); H.S[q.add].push(Object.fromEntries(f.f.map(x => [x.k, x.d ?? '']))); persist(); openSet(); }
      if (q.del) { const [o, i] = at(q.del); o.splice(+i, 1); persist(); openSet(); }
      if (q.rm) { e.preventDefault(); const [o, i] = at(q.rm); o[i] = ''; persist(); openSet(); }
      if ('reset' in q) { H.S = dflt(); persist(); openSet(); }
    });
    $('#p').addEventListener('change', async e => {
      const t = e.target; if (t.id === 'wn') localStorage.igWn = t.value; if (t.id === 'wp') localStorage.igWp = t.value;
      if (!t.dataset.f) return; const f = fdef(t.dataset.f), [o, k] = at(t.dataset.f);
      if (f.t === 'num') o[k] = Math.max(f.min ?? 0, Math.min(f.max ?? 9999, +t.value || 0)); else if (f.t === 'bool') o[k] = t.checked; else if (f.t === 'area') o[k] = t.value.split('\n').map(s => s.trim()).filter(Boolean);
      else if (f.t === 'imgs') { const bad = []; for (const x of [...t.files]) { const d = await readFile(x, 1000); d ? o[k].push(d) : bad.push(x.name); } if (bad.length) H.toast('Не відкрились: ' + bad.join(', ')); openSet(); }
      else if (f.t === 'snd') { const x = t.files[0]; if (x) o[k] = { n: x.name.slice(0, 80), ty: x.type, b: await x.arrayBuffer() }; openSet(); } else if (f.t === 'img') { if (t.files[0]) o[k] = await readFile(t.files[0], 1200); openSet(); } else o[k] = t.value;
      persist();
    });
  };
  const s = document.createElement('script'); s.src = `games/${(gid || '').replace(/[^a-z0-9]/g, '')}.js`; s.onerror = () => { document.body.innerHTML = '<p style="font:700 24px Inter;padding:40px">Такої гри немає. <a href="index.html">Усі ігри</a></p>'; };
  IG.game = d => IG.boot(d); addEventListener('DOMContentLoaded', () => document.head.append(s));
})();
