/* Телефон гостя. Малює те, що каже екран залу, і відправляє відповіді. */
(function () {
  const [gid, room, key, b] = location.hash.slice(1).split('.'), esc = IG.esc, X = IG.sfx;
  const $ = s => document.querySelector(s); let net, def, me, view = null, joined = false, stop = [], sec, secI, wl;
  const LS = 'igp:' + room; try { me = JSON.parse(localStorage.getItem(LS)); } catch (e) {} me = me || { id: IG.rnd(12) };
  const saveMe = () => { try { localStorage.setItem(LS, JSON.stringify({ id: me.id, name: me.name, color: me.color, team: me.team, date: me.date })); localStorage.setItem('igname', me.name || ''); } catch (e) {} };
  const up = (o, bin) => net.send('h/' + me.id, Object.assign({ k: 'in' }, o), bin), fast = o => net.send('f/' + me.id, o, null, true);
  const buzz = n => navigator.vibrate && navigator.vibrate(n);
  const lock = async () => { try { wl = await navigator.wakeLock.request('screen'); } catch (e) {} };
  const main = h => { stop.forEach(f => f()); stop = []; clearInterval(secI); $('#m').innerHTML = h; $('#m').className = ''; scrollTo(0, 0); return $('#m'); };
  const head = v => (v.sec != null ? `<div class="sec">${v.sec}</div>` : '') + (v.h ? `<h1>${esc(v.h)}</h1>` : '') + (v.p ? `<p>${esc(v.p)}</p>` : '');
  const run = v => { if (v.sec == null) return; let s = v.sec, e = $('.sec'); secI = setInterval(() => { s--; if (e) e.textContent = Math.max(0, s); if (s <= 0) { clearInterval(secI); if (v.end) v.end(); } }, 1000); };
  const done = (h, p) => main(`<h1>${esc(h || 'Прийнято')}</h1><p>${esc(p || 'Дивись на екран.')}</p>`);
  const url = bin => { const u = URL.createObjectURL(new Blob([bin], { type: 'image/jpeg' })); setTimeout(() => stop.push(() => URL.revokeObjectURL(u))); return u; }; // після main(): вона гасить усе з попереднього екрана
  const shot = (src, max, q) => new Promise(r => { const w = src.videoWidth || src.naturalWidth, h = src.videoHeight || src.naturalHeight, k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = w * k; c.height = h * k; c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); c.toBlob(async bl => r(new Uint8Array(await bl.arrayBuffer())), 'image/jpeg', q || .8); });
  const fromFile = (f, max) => new Promise((r, j) => { const i = new Image(); i.onload = () => shot(i, max).then(r); i.onerror = j; i.src = URL.createObjectURL(f); });

  // Камера з запасним варіантом: якщо браузер не дає камеру, відкриється рідна камера телефону
  async function camera(box, o, cb) {
    let st, face = o.facing || 'user';
    const off = () => st && st.getTracks().forEach(t => t.stop()); stop.push(off);
    const file = `<label class="b2">${o.gallery ? 'Обрати з галереї' : 'Інша камера або файл'}<input type="file" accept="image/*" ${o.gallery ? '' : 'capture="user"'} hidden></label>`;
    const ask = bin => { off(); box.innerHTML = `<img class="shot" src="${url(bin)}"><div class="row"><button class="b2" id="re">Ще раз</button><button class="b" id="ok">Надіслати</button></div>`; box.querySelector('#re').onclick = () => camera(box, o, cb); box.querySelector('#ok').onclick = () => cb(bin); };
    const bind = () => box.querySelector('input[type=file]').onchange = async e => { try { if (e.target.files[0]) ask(await fromFile(e.target.files[0], o.max || 900)); } catch (x) { box.querySelector('.er').textContent = 'Цей файл не відкрився. Спробуй інше фото.'; } };
    if (o.gallery) { box.innerHTML = `${file}<p class="er"></p>`; box.querySelector('label').className = 'b'; return bind(); }
    const start = async () => {
      try { off(); st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: face, width: { ideal: 1280 } } }); box.innerHTML = `<video class="shot ${face === 'user' ? 'mir' : ''}" playsinline muted autoplay></video><div class="row"><button class="b2" id="fl">Повернути</button><button class="b" id="sn">Знімаю</button></div>${file}<p class="er"></p>`; const v = box.querySelector('video'); v.srcObject = st; box.querySelector('#sn').onclick = async () => { if (!v.videoWidth) return; buzz(40); ask(await shot(v, o.max || 900)); }; box.querySelector('#fl').onclick = () => { face = face === 'user' ? 'environment' : 'user'; start(); }; }
      catch (e) { box.innerHTML = `<p class="er">Браузер не дав камеру. Натисни кнопку нижче.</p>${file}`; box.querySelector('label').className = 'b'; }
      bind();
    }; start();
  }
  // Запис звуку або відео
  async function recorder(box, o, cb) {
    let st, rec, t0, iv; const off = () => { clearInterval(iv); st && st.getTracks().forEach(t => t.stop()); }; stop.push(off);
    const vid = o.video;
    try { st = await navigator.mediaDevices.getUserMedia(vid ? { video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } }, audio: true } : { audio: { echoCancellation: false, noiseSuppression: false } }); }
    catch (e) { box.innerHTML = `<p class="er">Без дозволу на ${vid ? 'камеру' : 'мікрофон'} не вийде. Дозволь його в налаштуваннях браузера й спробуй ще раз.</p><button class="b">Спробувати ще раз</button>`; box.querySelector('button').onclick = () => recorder(box, o, cb); return; }
    box.innerHTML = `${vid ? '<video class="shot mir" playsinline muted autoplay></video>' : ''}<div class="rec"><i></i></div><button class="b">Записати</button><p class="er">До ${o.max} с</p>`;
    if (vid) box.querySelector('video').srcObject = st; const bt = box.querySelector('button');
    bt.onclick = () => {
      if (rec && rec.state === 'recording') return rec.stop();
      const ty = (vid ? ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'] : ['audio/webm;codecs=opus', 'audio/mp4', '']).find(x => !x || MediaRecorder.isTypeSupported(x));
      rec = new MediaRecorder(st, Object.assign({ audioBitsPerSecond: 64000 }, vid ? { videoBitsPerSecond: 700000 } : {}, ty ? { mimeType: ty } : {})); const ch = []; rec.ondataavailable = e => ch.push(e.data);
      rec.onstop = () => { clearInterval(iv); const bl = new Blob(ch, { type: rec.mimeType }), u = URL.createObjectURL(bl); off(); box.innerHTML = `${vid ? `<video class="shot" src="${u}" playsinline controls></video>` : `<audio src="${u}" controls></audio>`}<div class="row"><button class="b2">Ще раз</button><button class="b">Надіслати</button></div>`; const [a, c] = box.querySelectorAll('button'); a.onclick = () => recorder(box, o, cb); c.onclick = async () => { c.disabled = true; c.textContent = 'Надсилаю…'; cb(new Uint8Array(await bl.arrayBuffer()), bl.type); }; if (o.auto) c.click(); };
      rec.start(); if (o.sync) o.sync(); t0 = Date.now(); buzz(40); bt.textContent = 'Стоп'; iv = setInterval(() => { const s = (Date.now() - t0) / 1000; box.querySelector('.rec i').style.width = Math.min(100, s / o.max * 100) + '%'; if (s >= o.max && rec.state === 'recording') rec.stop(); }, 80);
    };
  }

  // --- вхід ---
  function joinScreen() {
    const J = def.join || {}, el = main(`<div class="tt">${esc(def.name)}</div><input id="n" maxlength="16" placeholder="${esc(J.ph || "Твоє ім'я")}" autocomplete="given-name" value="${esc(me.name || localStorage.getItem('igname') || '')}">
      ${J.date ? `<div class="row"><select id="dd">${[...Array(31)].map((_, i) => `<option>${i + 1}</option>`).join('')}</select><select id="dm">${IG.MON.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('')}</select></div><p>День і місяць народження, рік не потрібен.</p>` : ''}
      <div id="sf"></div><button class="b" id="go">${esc(J.go || 'Я в грі')}</button><p class="er"></p>${J.selfie ? '<p class="sm">Ім\'я та фото побачить увесь зал на екрані.</p>' : ''}`);
    let pic = null; const sf = $('#sf');
    const selfie = () => { sf.innerHTML = `<button class="b2">${J.selfie === 'must' ? 'Зробити селфі' : 'Додати селфі'}</button>`; sf.firstChild.onclick = () => camera(sf, { max: 420 }, bin => { pic = bin; sf.innerHTML = `<img class="ava" src="${url(bin)}"><button class="b2">Перезняти</button>`; sf.lastChild.onclick = selfie; }); }; if (J.selfie) selfie();
    $('#go').onclick = async () => {
      const n = IG.clean($('#n').value, 16); const er = $('#m>.er'); if (!n) { er.textContent = "Напиши ім'я, щоб тебе впізнали на екрані."; $('#n').focus(); return; } if (J.selfie === 'must' && !pic) { er.textContent = 'Потрібне селфі: з ним ти зʼявишся на екрані.'; return; }
      me.name = n; me.pic = pic; if (J.date) me.date = [+$('#dd').value, +$('#dm').value]; X.init(); lock();
      if (J.mic) { try { me.mic = new IG.Mic(); await me.mic.start(); } catch (e) { me.mic = null; } }
      saveMe(); hello(); done('Заходимо…', '');
    };
  }
  const hello = () => { joined = true; net.send('h/' + me.id, { k: 'hi', name: me.name, date: me.date, team: me.team, color: me.color }, me.pic); };

  // --- те, що просить екран ---
  const V = {
    msg(v) { const m = main(`${v.pic ? `<img class="shot" src="${url(v.pic)}">` : ''}${v.bin ? `<img class="shot" src="${url(v.bin)}">` : ''}${head(v)}${v.big != null ? `<div class="big">${esc(v.big)}</div>` : ''}${v.save && v.bin ? `<a class="b" download="${esc(v.save)}.jpg" href="${url(v.bin)}">Зберегти собі</a>` : ''}`); if (v.c) m.style.setProperty('--me', v.c); if (v.buzz) buzz(v.buzz); },
    choice(v) {
      const m = main(`${head(v)}<div class="ch n${v.opts.length}">${v.opts.map((o, i) => `<button class="o" style="${o.c ? `--o:${o.c};--oi:${o.i || '#fff'}` : ''}" data-i="${i}"${o.off ? ' disabled' : ''}>${esc(o.l != null ? o.l : o)}</button>`).join('')}</div>${v.multi ? '<button class="b" id="ok">Готово</button>' : ''}`), pick = new Set(v.sel || []);
      const mark = () => m.querySelectorAll('.o').forEach((b, i) => b.classList.toggle('on', pick.has(i))); mark();
      m.querySelector('.ch').onclick = e => { const b = e.target.closest('.o'); if (!b) return; const i = +b.dataset.i; buzz(20); if (v.multi) { pick.has(i) ? pick.delete(i) : pick.size < (v.max || 99) && pick.add(i); return mark(); } up({ a: i }); if (v.live) { pick.clear(); pick.add(i); mark(); } else { m.querySelectorAll('.o').forEach(x => x.disabled = true); b.classList.add('on'); } };
      if (v.multi) $('#ok').onclick = () => { up({ a: [...pick] }); if (!v.live) done(v.ok); else { const o = $('#ok'); o.textContent = 'Збережено'; setTimeout(() => o.textContent = 'Готово', 1200); } };
    },
    rate(v) { const m = main(`${head(v)}<div class="ch rt">${[...Array(v.max)].map((_, i) => `<button class="o" data-i="${i + 1}">${i + 1}</button>`).join('')}</div>`); m.querySelector('.ch').onclick = e => { const b = e.target.closest('.o'); if (b) { up({ a: +b.dataset.i }); m.querySelectorAll('.o').forEach(x => { x.classList.toggle('on', x === b); if (!v.live) x.disabled = true; }); } }; },
    text(v) { const m = main(`${head(v)}<textarea id="x" rows="${v.max > 60 ? 4 : 2}" maxlength="${v.max || 60}" placeholder="${esc(v.ph || '')}"></textarea><button class="b" id="ok">${esc(v.btn || 'Надіслати')}</button><p class="er"></p>`), x = $('#x'); $('#ok').onclick = () => { const s = IG.clean(x.value, v.max || 60); if (!s) return x.focus(); up({ x: s }); if (v.many) { x.value = ''; m.querySelector('.er').textContent = v.ok || 'Надіслано. Можна ще.'; } else done(v.ok); }; },
    num(v) { main(`${head(v)}<input id="x" type="number" inputmode="numeric" min="${v.min || 0}" max="${v.max || 1e6}" placeholder="${esc(v.ph || '0')}"><button class="b" id="ok">Готово</button><p class="er"></p>`); $('#ok').onclick = () => { const n = Number($('#x').value); if ($('#x').value === '' || n < (v.min || 0) || n > (v.max || 1e6)) return $('.er').textContent = `Число від ${v.min || 0} до ${v.max || 1e6}.`; up({ x: n }); done(v.ok); }; },
    tap(v) { const m = main(`${head(v)}<button class="tap" ${v.c ? `style="background:${v.c}"` : ''}>${esc(v.l || 'ТИСНИ')}</button>`); let n = 0; const b = m.querySelector('.tap'); b.onpointerdown = e => { e.preventDefault(); n++; buzz(12); b.classList.add('dn'); setTimeout(() => b.classList.remove('dn'), 60); }; const t = setInterval(() => { if (n) { fast({ n: Math.min(n, 12) }); n = 0; } }, 1000 / v.hz); stop.push(() => clearInterval(t)); },
    mic(v) {
      const m = main(`${head(v)}<div class="mic"><i></i><b>0</b></div><p class="pl"></p>`), i = m.querySelector('i'), b = m.querySelector('.mic b');
      const go = () => { let pk = 0; const t = setInterval(() => { const l = me.mic.read(); pk = Math.max(pk, l); i.style.height = l * 100 + '%'; b.textContent = Math.round(l * 100); }, 50), s = setInterval(() => { fast({ v: +pk.toFixed(3) }); pk = me.mic.level; }, 1000 / v.hz); stop.push(() => { clearInterval(t); clearInterval(s); }); };
      if (me.mic) go(); else { const p = m.querySelector('.pl'); p.innerHTML = '<button class="b">Увімкнути мікрофон</button>'; p.firstChild.onclick = async () => { try { me.mic = new IG.Mic(); await me.mic.start(); p.textContent = ''; go(); } catch (e) { me.mic = null; p.innerHTML = 'Мікрофон заборонено. Дозволь його в налаштуваннях браузера, а поки тисни кнопку.<button class="tap">ШВИДШЕ</button>'; let n = 0; p.querySelector('.tap').onpointerdown = () => n++; const t = setInterval(() => { fast({ v: Math.min(1, n * v.hz / 9) }); n = 0; }, 1000 / v.hz); stop.push(() => clearInterval(t)); } }; }
    },
    pad(v) { const m = main(`${head(v)}<div class="pad">${['↑', '→', '↓', '←'].map((s, i) => `<button data-i="${i}" class="d${i}">${s}</button>`).join('')}</div>`); const go = d => { fast({ d }); buzz(12); }; m.querySelector('.pad').onpointerdown = e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); }; const k = e => { const d = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key); if (d >= 0) go(d); }; addEventListener('keydown', k); stop.push(() => removeEventListener('keydown', k)); },
    swipe(v) {
      let i = 0; const m = main(`${head(v)}<div id="cd"></div><div class="row"><button class="b2" id="no">${esc(v.no || 'Ні')}</button><button class="b" id="ye">${esc(v.yes || 'Так')}</button></div>`), cd = $('#cd'); let x0 = null;
      const show = () => { const it = v.items[i]; if (!it) return done(v.ok || 'Це всі', 'Дивись на екран.'); cd.innerHTML = `<div class="card">${it.img ? `<img src="data:image/jpeg;base64,${it.img}">` : `<div class="noimg" style="background:${it.c || ''}"></div>`}<b>${esc(it.l)}</b></div>`; };
      const go = y => { const it = v.items[i]; if (!it) return; up({ s: it.id, y }); buzz(20); const c = cd.firstChild; c.style.transition = '.2s'; c.style.transform = `translateX(${y ? 120 : -120}%) rotate(${y ? 20 : -20}deg)`; i++; setTimeout(show, 190); };
      $('#no').onclick = () => go(0); $('#ye').onclick = () => go(1); cd.onpointerdown = e => { x0 = e.clientX; cd.setPointerCapture(e.pointerId); }; cd.onpointermove = e => { if (x0 != null && cd.firstChild) cd.firstChild.style.transform = `translateX(${e.clientX - x0}px) rotate(${(e.clientX - x0) / 14}deg)`; }; cd.onpointerup = e => { const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 70) go(d > 0 ? 1 : 0); else if (cd.firstChild) cd.firstChild.style.transform = ''; }; show();
    },
    photo(v) { const m = main(`${head(v)}<div id="bx"></div>${v.cap ? `<input id="cp" maxlength="60" placeholder="${esc(v.cap)}">` : ''}`); camera($('#bx'), v, bin => { const cp = $('#cp'); up({ photo: 1, cap: cp ? IG.clean(cp.value, 60) : undefined }, bin); v.many ? again(v, 'Фото полетіло на екран') : done(v.ok || 'Фото полетіло на екран'); }); },
    video(v) { main(`${head(v)}<div id="bx"></div>`); recorder($('#bx'), { video: 1, max: v.len || 10 }, (bin, ty) => up({ video: 1, ty }, bin).then(() => v.many ? again(v, 'Відео надіслано') : done(v.ok || 'Відео надіслано'))); },
    media(v) { const m = main(`${head(v)}<button class="b" id="ph">Зняти фото</button><button class="b2" id="ga">Фото з галереї</button><button class="b2" id="vi">Відео до ${v.len || 10} с</button>`), v2 = Object.assign({}, v, { many: 1, back: v }); m.querySelector('#ph').onclick = () => V.photo(v2); m.querySelector('#ga').onclick = () => V.photo(Object.assign({}, v2, { gallery: 1 })); m.querySelector('#vi').onclick = () => V.video(v2); },
    rec(v) { main(`${head(v)}<div id="bx"></div>`); recorder($('#bx'), { max: v.len || 8, auto: v.auto, sync: () => up({ rs: 1 }) }, (bin, ty) => up({ audio: 1, ty }, bin).then(() => done(v.ok || 'Запис на екрані'))); },
    draw(v) {
      const cs = v.colors || ['#111'], m = main(`${head(v)}<canvas id="dw" width="800" height="${800 * (v.ratio || 1)}"></canvas><div class="pal">${cs.map((c, i) => `<button data-c="${i}" style="background:${c}"></button>`).join('')}<button data-w="1" class="wd">Товще</button></div>`), k = $('#dw'), g = k.getContext('2d'); g.fillStyle = v.paper || '#fff'; g.fillRect(0, 0, 800, k.height); g.lineCap = g.lineJoin = 'round';
      let ci = 0, w = .012, st = [], cur = null, lx, ly; const mk = () => m.querySelectorAll('[data-c]').forEach((b, i) => b.classList.toggle('on', i === ci)); mk();
      m.querySelector('.pal').onclick = e => { const d = e.target.dataset; if (d.c) { ci = +d.c; mk(); } if (d.w) { w = w > .02 ? .012 : .035; e.target.textContent = w > .02 ? 'Тонше' : 'Товще'; } };
      const pt = e => { const r = k.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; };
      const add = (x, y) => { g.strokeStyle = cs[ci]; g.lineWidth = w * 800; g.beginPath(); g.moveTo(lx * 800, ly * k.height); g.lineTo(x * 800, y * k.height); g.stroke(); lx = x; ly = y; cur.p.push(+x.toFixed(3), +y.toFixed(3)); };
      k.onpointerdown = e => { e.preventDefault(); k.setPointerCapture(e.pointerId);[lx, ly] = pt(e); cur = { c: cs[ci], w, n: 1, p: [+lx.toFixed(3), +ly.toFixed(3)] }; st.push(cur); add(lx + .001, ly); }; k.onpointermove = e => { if (!cur) return; const [x, y] = pt(e); if (Math.hypot(x - lx, y - ly) > .006) add(x, y); }; k.onpointerup = k.onpointercancel = () => { cur = null; };
      const t = setInterval(() => { if (!st.length) return; const s = st; st = []; if (cur) { cur = { c: cur.c, w: cur.w, n: 0, p: cur.p.slice(-2) }; st = [cur]; } const o = s.filter(q => q.p.length > 2 || q.n); if (o.length) up({ st: o }); if (st[0] && st[0].p.length <= 2) st[0].w = cur.w; }, 160); stop.push(() => { clearInterval(t); if (st.length && st.some(q => q.p.length > 2)) up({ st }); });
      if (v.can) { const b = document.createElement('button'); b.className = 'b'; b.textContent = 'Готово'; b.onclick = () => { up({ fin: 1 }); done(v.ok); }; m.append(b); }
    },
    light(v) {
      const m = main(`${head(v)}<p class="pl"></p>`); document.body.style.background = v.c; m.style.color = v.i || '#fff'; if (v.anim) document.body.classList.add('blink'); stop.push(() => { document.body.style.background = ''; document.body.classList.remove('blink'); m.style.color = ''; });
      if (v.sense) { motion(m, (a) => { mo = Math.max(mo, a); }); let mo = 0; const t = setInterval(() => { fast({ m: +Math.min(1, mo / 16).toFixed(2), v: me.mic ? +me.mic.read().toFixed(2) : 0 }); mo = 0; }, 1000 / v.hz); stop.push(() => clearInterval(t)); }
      if (v.tapToo) { let n = 0; const d = () => n++; document.body.addEventListener('pointerdown', d); const t = setInterval(() => { if (n) fast({ n }); n = 0; }, 1000 / v.hz); stop.push(() => { clearInterval(t); document.body.removeEventListener('pointerdown', d); }); }
    },
    // Полювання на подарунки: камера телефону, а подарунки «висять» у кімнаті навколо
    hunt(v) {
      const m = main(`${head(v)}<div class="hunt"><video playsinline muted autoplay></video><canvas></canvas><b></b></div><p class="pl"></p>`), bx = m.querySelector('.hunt'), vd = bx.querySelector('video'), cv = bx.querySelector('canvas'), g = cv.getContext('2d'), G = [...Array(v.n || 5)].map((_, i) => ({ a: (i * 360 / (v.n || 5) + 25 + Math.random() * 30) % 360, h: Math.random() * 40 - 20, c: ['#d8232f', '#1f7a4d', '#f0b429', '#2b6fdb', '#8d3fc4'][i % 5] })); let yaw = 0, y0 = null, got = 0, st, raf, drag = null;
      navigator.mediaDevices && navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(s => { st = s; vd.srcObject = s; }).catch(() => {}); const orient = () => { const f = e => { if (e.alpha == null) return; if (y0 == null) y0 = e.alpha; yaw = ((y0 - e.alpha) % 360 + 360) % 360; }; addEventListener('deviceorientation', f); stop.push(() => removeEventListener('deviceorientation', f)); }; const O = window.DeviceOrientationEvent; if (O && O.requestPermission) { m.querySelector('.pl').innerHTML = '<button class="b2">Дозволити рух телефону</button>'; m.querySelector('.pl button').onclick = async () => { try { if (await O.requestPermission() === 'granted') { orient(); m.querySelector('.pl').textContent = ''; } } catch (e) {} }; } else orient();
      const lab = () => bx.querySelector('b').textContent = `${got} з ${G.length}`; lab(); const pos = q => { const d = ((q.a - yaw + 540) % 360) - 180; return [cv.width / 2 + d / 32 * cv.width / 2, cv.height / 2 + q.h * 5 + Math.sin(performance.now() / 500 + q.a) * 8]; };
      const loop = () => { cv.width = bx.clientWidth; cv.height = bx.clientHeight; let near = null; for (const q of G) { if (q.got) continue; const [x, y] = pos(q); if (x < -80 || x > cv.width + 80) { const d = ((q.a - yaw + 540) % 360) - 180; if (!near || Math.abs(d) < Math.abs(near)) near = d; continue; } g.save(); g.translate(x, y); g.fillStyle = q.c; g.strokeStyle = '#fff'; g.lineWidth = 4; g.fillRect(-42, -34, 84, 72); g.strokeRect(-42, -34, 84, 72); g.fillStyle = '#fff'; g.fillRect(-8, -34, 16, 72); g.beginPath(); g.ellipse(-20, -44, 20, 11, .5, 0, 7); g.ellipse(20, -44, 20, 11, -.5, 0, 7); g.fill(); g.restore(); near = 0; } if (near) { g.fillStyle = '#fff'; g.font = '900 60px sans-serif'; g.textAlign = 'center'; g.fillText(near > 0 ? '→' : '←', near > 0 ? cv.width - 40 : 40, cv.height / 2); } raf = requestAnimationFrame(loop); }; loop();
      cv.onpointerdown = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; drag = [e.clientX, yaw]; for (const q of G) { const [a, b] = pos(q); if (!q.got && Math.hypot(a - x, b - y) < 70) { q.got = 1; got++; buzz([40, 30, 80]); X.ok(); lab(); up({ got }); if (got === G.length) { up({ all: 1 }); } return; } } }; cv.onpointermove = e => { if (drag) yaw = (drag[1] - (e.clientX - drag[0]) / 4 + 720) % 360; }; cv.onpointerup = () => drag = null; stop.push(() => { cancelAnimationFrame(raf); st && st.getTracks().forEach(t => t.stop()); });
    },
    shake(v) { const m = main(`${head(v)}<button class="tap">${esc(v.l || 'КИДАЙ')}</button><p class="pl"></p>`); let last = 0; const go = pw => { const t = Date.now(); if (t - last < (v.gap || 900)) return; last = t; buzz(60); fast({ throw: 1, pw }); if (v.one) done(v.ok); }; m.querySelector('.tap').onclick = () => go(.7); motion(m, a => { if (a > 14) go(Math.min(1, a / 32)); }); }
  };
  const again = (v, h) => { main(`<h1>${esc(h)}</h1><button class="b">Надіслати ще</button>`).querySelector('button').onclick = () => (V[(v.back || v).t])(v.back || v); };
  function motion(m, cb) { const on = () => { const f = e => { const a = e.acceleration && e.acceleration.x != null ? e.acceleration : null; if (a) cb(Math.hypot(a.x, a.y, a.z)); }; addEventListener('devicemotion', f); stop.push(() => removeEventListener('devicemotion', f)); }; const D = window.DeviceMotionEvent; if (D && D.requestPermission && !me.mot) { const p = m.querySelector('.pl'); p.innerHTML = '<button class="b2">Дозволити рух телефону</button>'; p.firstChild.onclick = async () => { try { if (await D.requestPermission() === 'granted') { me.mot = 1; p.textContent = ''; on(); } } catch (e) {} }; } else on(); }

  function onMsg(sub, v) {
    if (v.t === 'who') { if (joined) hello(); return; }
    if (!joined || !v.t) return;
    if (v.me) { Object.assign(me, v.me); document.documentElement.style.setProperty('--me', me.color); $('#who').textContent = me.name; saveMe(); }
    if (v.t === 'info') { const p = $('.pl'); if (p) p.textContent = v.x; if (v.buzz) buzz(v.buzz); return; }
    if (v.q != null) { if (view && v.q === view.q && !v.me) return; if (view && v.q === view.q) return; }
    view = v; if (V[v.t]) { V[v.t](v); $('#m').classList.add('v-' + v.t); run(v); }
  }
  IG.MON = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
  IG.game = async d => {
    def = d; document.title = d.name; const t = d.theme, st = document.createElement('style');
    st.textContent = `:root{--bg:${t.pbg || t.bg};--ink:${t.pink || t.ink};--btn:${t.btn};--bi:${t.bi};--acc:${t.acc || t.btn};--f:'${t.font}',Inter,sans-serif;--fb:'${t.body || 'Inter'}',Inter,sans-serif}${t.css || ''}${t.pcss || ''}`; document.head.append(st);
    document.body.innerHTML = `<div id="top"><span id="who"></span><span id="net">З'єднуюсь…</span></div><main id="m"></main>`;
    if (!room || !key) return main('<h1>Скануй код ще раз</h1><p>Посилання неповне. Наведи камеру на код на екрані.</p>');
    main(`<div class="tt">${esc(d.name)}</div><p>З'єднуюсь із залом…</p>`);
    net = await new IG.Net(room, key, +b || 0).open(['a', 'u/' + me.id], onMsg, ok => { $('#net').textContent = ok ? '' : "Зв'язок пропав, відновлюю…"; if (ok && joined) hello(); });
    await net.dial(+b || 0); if (me.name && me.color) hello(); else joinScreen();
    setInterval(() => joined && net.ok && net.send('h/' + me.id, { k: 'ping', q: view ? view.q : -1 }), 9000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && joined) { lock(); hello(); } });
  };
  const s = document.createElement('script'); s.src = `games/${(gid || '').replace(/[^a-z0-9]/g, '')}.js`; s.onerror = () => { document.body.textContent = 'Скануй код на екрані ще раз.'; }; document.head.append(s);
})();
