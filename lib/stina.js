/* Меню бота: список ігор, натиснута розкривається на місці, екран бере її колір */
(() => {
  // тло, текст, кнопка «Грати», текст на ній
  const T = { mem: ['#d9231c', '#fff', '#0f0c0c', '#fff'], ozhylo: ['#fff', '#15110f', '#ff6a13', '#fff'], holovnyi: ['#05301c', '#fff6df', '#fff1cf', '#3a2205'], navpaky: ['#0a3f86', '#fff', '#ff4f8b', '#fff'], dida: ['#c9d0f4', '#1a1f55', '#e0182d', '#fff'], gonka: ['#150a33', '#fff', '#ff2fa0', '#fff'], zvukomir: ['#1c1050', '#fff', '#ffd23f', '#24123f'], kviz: ['#f3dcf3', '#35266f', '#5a3fe0', '#fff'] };
  // «Як грати» без голосу: пункти змінюються разом із кадрами відео
  const HOW = {
    mem: [[0, 'Повтори лице з мему'], [5.36, 'Гості сканують код'], [9.04, 'Гра обирає трьох'], [13.1, '30 секунд на фото'], [18.48, 'Зал кричить, хто схожий'], [22.27, 'Тисни на переможця'], [25.56, 'Можна грати']],
    holovnyi: [[0, 'Хто головний у парі?'], [2.6, 'Гості сканують код'], [6, 'І голосують за одного'], [9.6, 'Програв? Летиш у крем'], [11.8, 'Видно, що думає зал'], [15, 'Нове питання'], [17.4, 'Гра називає головного'], [20.6, 'Можна грати']],
    navpaky: [[0, 'Пісня задом наперед'], [2.8, 'Один співає в телефон'], [7.2, 'Гра крутить назад'], [9.6, 'Другий слухає навпаки'], [13.2, 'І повторює, що почув'], [16.4, 'Що це за пісня?'], [20, 'Вгадав, отримав бал'], [22.6, 'Можна грати']],
    ozhylo: [[0, 'Каракулі оживають'], [2.6, 'Гості малюють'], [8.2, 'Зал бачить кожну лінію'], [10.6, 'Натисни на малюнок'], [14.8, 'Він обростає хутром'], [17.4, 'І вистрибує на екран'], [19.6, 'Наприкінці всі разом'], [23.6, 'Можна грати']],
    gonka: [[0, 'Хто крикне найгучніше'], [2.6, 'Гості сканують код'], [5.6, 'Три, два, один'], [8.2, 'Кричать у телефон'], [12.8, 'Крик розганяє машину'], [17.2, 'Трійка найгучніших']],
    zvukomir: [[0, 'Чиє бажання найгучніше'], [2.6, 'Впиши бажання'], [5.9, 'Зал кричить п’ять секунд'], [8.1, 'Ялинка росте від крику'], [13.3, 'Наступне бажання'], [16.3, 'Переможе найгучніше']],
    dida: [[0, 'Діди з усього світу'], [2.6, 'Ім’я діда і три країни'], [5.8, 'Зал показує на пальцях'], [9.8, 'Правильна країна'], [14.4, 'Наступний дід'], [16.8, 'І так 13 країн']],
    kviz: [[0, 'Хто знає вас найкраще'], [2.6, 'Гості сканують код'], [6, 'Питання на екрані'], [8.4, 'Відповідають у телефоні'], [12.6, 'Швидшим більше балів'], [15.8, 'Видно, хто попереду'], [18.8, 'Трійка найкращих']] };
  const $ = (s, e = document) => e.querySelector(s), G = Object.keys(T).map(id => CATALOG.find(g => g.id === id)).filter(Boolean), by = id => G.find(g => g.id === id);
  const list = $('#list'), page = $('#page'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const link = g => new URL(g.u || 'play.html?g=' + g.id, window.IG_SITE || location.href).href;
  const laptop = () => matchMedia('(min-width:900px) and (pointer:fine)').matches;
  const who = g => (/\d/.test(g.who) ? g.who + ' гостей' : 'будь-який зал') + ', ' + g.time.replace(' ', '\u00a0');
  const fact = g => /[?!]$/.test(g.n) ? g.n + ' ' + who(g)[0].toUpperCase() + who(g).slice(1) : g.n + ', ' + who(g);
  const scr = g => `<span class="scr"><img src="img/c/${g.id}.jpg" alt="${g.n}"><video src="img/v/${g.id}.mp4" muted playsinline preload="auto" aria-hidden="true"></video></span>`;
  // Прийменник не лишається сам у кінці рядка
  const nb = s => s.replace(/(^|\s)(\S{1,2}) /g, '$1$2\u00a0');
  let cur;

  // Заставка, потім короткий запис гри, і знову
  function clip(root) {
    const s = $('.scr', root), v = $('video', s); if (calm || !v) return;
    const go = () => setTimeout(() => { if (!s.isConnected) return; v.currentTime = 0; v.play().then(() => s.classList.add('pl')).catch(() => {}); }, 1300);
    v.onended = () => { s.classList.remove('pl'); go(); }; go();
  }
  function open(id, first) {
    const g = by(id), t = T[id], old = $(`[data-id="${id}"]`, list), y = old ? old.getBoundingClientRect().top : 0; cur = id;
    ['--bg', '--ink', '--on', '--onk'].forEach((k, i) => document.documentElement.style.setProperty(k, t[i])); $('meta[name=theme-color]').content = t[0];
    try { window.Telegram.WebApp.setHeaderColor(t[0]); } catch (e) {}
    list.innerHTML = G.map(q => q.id !== id ? `<button class="row" data-id="${q.id}"><img src="img/c/${q.id}.jpg" alt=""><span><b>${q.n}</b><span>${nb(q.s)}</span></span></button>` : `<section class="op in" data-id="${id}">${scr(q)}<h2>${nb(q.s)}</h2><p>${fact(q)}</p><div class="bs"><button class="b" data-how>Як грати</button><button class="b go" data-go>Грати</button></div></section>`).join('');
    const op = $('.op', list); clip(op); ready(g); if (first) return;
    // Натиснута гра лишається під пальцем, а потім плавно стає так, щоб її було видно всю
    const top = () => op.offsetTop; scrollTo({ top: top() - y, behavior: 'instant' });
    scrollTo({ top: Math.max(0, top() - Math.max(16, Math.min(102, innerHeight - op.offsetHeight - 40))), behavior: calm ? 'instant' : 'smooth' });
    $('[data-go]', op).focus({ preventScroll: true });
  }
  const up = () => { if (!page.open) { page.showModal(); history.pushState({ p: 1 }, ''); } page.scrollTop = 0; };
  const fill = html => { page.innerHTML = `<div class="pg"><button class="x" data-x>Назад</button>${html}</div>`; };
  const show = html => { fill(html); up(); if ($('.scr', page)) clip(page); };
  // Пояснення готуємо ще коли гру розкрили, щоб після натискання голос пішов одразу
  let voiced = '';
  function ready(g) {
    voiced = ''; if (!HOW[g.id]) { page.innerHTML = ''; return; }
    fill(`<div class="vd" data-pause><video src="img/h/${g.id}.mp4" poster="img/c/${g.id}.jpg" muted playsinline preload="auto"></video><span class="pb" aria-hidden="true"></span></div><div class="sg">${HOW[g.id].map((q, i) => `<button data-k="${i}" aria-label="${q[1]}"><i></i></button>`).join('')}</div><div class="t"><h1 class="wd" aria-live="polite"></h1></div><div class="dn"><button class="b go" data-go>Грати</button></div>`); voiced = g.id;
    const v = $('video', page), C = HOW[g.id], B = [...page.querySelectorAll('.sg i')], w = $('.wd', page), vd = $('.vd', page); let k = -1;
    const step = () => { let n = 0; while (n + 1 < C.length && v.currentTime >= C[n + 1][0] - .05) n++; B.forEach((b, i) => { const z = C[i + 1] ? C[i + 1][0] : v.duration || C[i][0] + 3; b.style.transform = `scaleX(${i < n ? 1 : i > n ? 0 : Math.min(1, Math.max(0, (v.currentTime - C[i][0]) / (z - C[i][0])))})`; }); if (n !== k) { k = n; w.textContent = nb(C[n][1]); w.classList.remove('in'); void w.offsetWidth; w.classList.add('in'); } };
    const run = () => { if (!v.isConnected || v.paused) return; step(); requestAnimationFrame(run); };
    v.onplay = () => { vd.classList.remove('ps'); run(); }; v.onpause = v.onended = () => vd.classList.add('ps'); v.onseeked = step; step();
  }
  function how(g) {
    if (voiced !== g.id) ready(g);
    if (!voiced) { show(`${scr(g)}<div class="t"><h1>${nb(g.s)}</h1><ol>${g.how.map(x => `<li>${nb(x)}</li>`).join('')}</ol></div><div class="dn"><button class="b go" data-go>Грати</button></div>`); return; }
    const v = $('video', page); $('.op video', list)?.pause(); v.currentTime = 0; v.play().catch(() => $('.vd', page).classList.add('ps'));
    if (document.startViewTransition && !calm) { const s = $('.op .scr', list), d = $('.vd', page); s.style.viewTransitionName = 'kadr'; document.startViewTransition(() => { s.style.viewTransitionName = ''; d.style.viewTransitionName = 'kadr'; up(); }).finished.finally(() => { d.style.viewTransitionName = ''; }); } else up();
  }
  // Грати треба на великому екрані: з ноутбука відкриваємо одразу, з телефона питаємо, куди
  function play(g) {
    $('.vd video', page)?.pause();
    if (laptop()) { window.open(link(g), '_blank'); return; }
    show(`<span class="scr"><img src="img/c/${g.id}.jpg" alt="${g.n}"></span><div class="t"><h1>Відкрий на великому екрані</h1></div><button class="b go sm" data-send>Надіслати на ноутбук</button><a class="b" href="${link(g)}">Відкрити тут</a>`);
  }
  async function send(g) {
    if (navigator.share) { try { await navigator.share({ title: g.n, text: g.n + '. Відкрий на ноутбуці:', url: link(g) }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(link(g)); say('Посилання скопійовано. Відкрий його на ноутбуці.'); } catch (e) { say(link(g)); }
  }
  let st; const say = t => { const p = $('#say'); (page.open ? page : document.body).append(p); p.textContent = t; clearTimeout(st); st = setTimeout(() => { p.textContent = ''; }, 5000); };
  const tap = e => {
    const b = e.target.closest('button,.scr,.vd'); if (!b) return; const g = by(cur), d = b.dataset;
    if (b.classList.contains('row')) open(d.id); else if ('go' in d) play(g); else if ('send' in d) send(g); else if ('x' in d) history.back(); else if ('pause' in d) { const v = $('video', page); v.ended || v.paused ? v.play() : v.pause(); } else if (d.k) { const v = $('video', page); v.currentTime = HOW[cur][d.k][0]; v.play(); } else if ('how' in d || (b.classList.contains('scr') && !page.open)) how(g);
  };
  list.onclick = page.onclick = tap;
  addEventListener('popstate', () => { const s = $('#say'); document.body.append(s); if (page.open) page.close(); ready(by(cur)); const v = $('.op video', list); if (v && v.paused && $('.op .scr', list).classList.contains('pl')) v.play().catch(() => {}); });
  page.addEventListener('cancel', e => { e.preventDefault(); history.back(); });
  open(G[0].id, true);
})();
