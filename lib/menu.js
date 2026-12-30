/* Меню ігротеки: обкладинки, сторінка гри, вибір великого екрана */
(() => {
  const $ = s => document.querySelector(s), client = new URLSearchParams(location.search).has('client'), by = id => CATALOG.find(g => g.id === id);
  const link = id => new URL(by(id).u || 'play.html?g=' + id, location.href).href;
  // На ноутбуці великий екран уже тут, тому «ГРАТИ» запускає гру без запитань
  const laptop = () => matchMedia('(min-width:900px) and (pointer:fine)').matches;
  const EV = [['', 'Усі ' + CATALOG.length], ['w', 'Весілля'], ['b', 'День народження'], ['c', 'Корпоратив'], ['k', 'Дитяче свято']];
  const list = $('#list'), tabs = $('#tabs'), game = $('#game'), where = $('#where');
  if (client) document.body.classList.add('client');

  list.innerHTML = CATALOG.map((g, i) => `<article class="card" data-id="${g.id}" style="--c:${g.c}"><img src="img/c/${g.id}.jpg" alt="${g.n}" width="1074" height="604" ${i > 5 ? 'loading="lazy"' : ''}><p>${g.s}</p><div><button class="pd how">${client ? 'Подивитись' : 'Як грати'}</button><a class="pd on go host" href="${link(g.id)}" aria-label="Грати: ${g.n}">ГРАТИ</a></div></article>`).join('');
  tabs.innerHTML = EV.map(([k, n]) => `<button class="pd" data-e="${k}">${n}</button>`).join('');

  // Подію пам'ятаємо, щоб не обирати її щоразу
  function pick(e) {
    if (!EV.some(x => x[0] === e)) e = '';
    try { localStorage.igEvent = e; } catch (x) {}
    [...tabs.children].forEach(b => { const on = b.dataset.e === e; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    [...list.children].forEach(c => { c.hidden = !!e && !by(c.dataset.id).ev.includes(e); });
  }
  tabs.onclick = e => { const b = e.target.closest('button'); if (b) { pick(b.dataset.e); scrollTo(0, 0); b.scrollIntoView({ inline: 'center', block: 'nearest' }); } };
  let was = ''; try { was = localStorage.igEvent || ''; } catch (x) {} pick(was);

  let tick;
  function openGame(id) {
    const g = by(id); if (!g) return;
    const steps = (client ? [] : ['Відкрий гру на великому екрані.']).concat(g.how); let k = 0;
    game.style.setProperty('--c', g.c); where.style.setProperty('--c', g.c);
    game.innerHTML = `<div class="in"><img src="img/c/${g.id}.jpg" alt="${g.n}"><div class="step" aria-live="polite"></div><div class="dots">${steps.map((_, i) => `<button class="pd" data-k="${i}" aria-label="Крок ${i + 1}">${i + 1}</button>`).join('')}</div><p class="meta">Гравців: ${g.who}. Час: ${g.time}.</p><p class="hall host">Скажи залу: «${g.say}»</p><a class="pd on big host" href="${link(id)}" data-play>ГРАТИ</a><button class="x" data-close>Закрити</button></div>`;
    const show = i => { k = i; game.querySelector('.step').textContent = steps[k]; game.querySelectorAll('.dots .pd').forEach((d, j) => d.classList.toggle('on', j === k)); };
    const run = () => { clearInterval(tick); tick = setInterval(() => show((k + 1) % steps.length), 3200); };
    show(0); run();
    game.onclick = e => { const t = e.target.closest('button,a'); if (!t) return; if (t.dataset.k) { show(+t.dataset.k); clearInterval(tick); } else if ('play' in t.dataset) { if (!laptop()) { e.preventDefault(); play(id); } } else history.back(); };
    if (!game.open) game.showModal(); game.scrollTop = 0;
  }

  function play(id) {
    const g = by(id); where.style.setProperty('--c', g.c);
    where.innerHTML = `<div class="in"><h2>Де великий екран?</h2><button class="pd on" data-send><svg width="112" height="73" viewBox="0 0 120 78" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round" aria-hidden="true"><path d="M20 6h80v52H20zM4 71h112" stroke-linecap="round"/></svg><b>Ноутбук</b>Надішли собі посилання</button><a class="pd" href="${link(id)}" data-here><svg width="42" height="68" viewBox="0 0 46 74" fill="none" stroke="currentColor" stroke-width="6" aria-hidden="true"><rect x="4" y="4" width="38" height="66" rx="7"/><path d="M18 60h10" stroke-linecap="round"/></svg><b>Цей телефон</b>Якщо він підключений до телевізора</a><button class="x">Назад</button></div>`;
    where.onclick = async e => {
      const t = e.target.closest('button'); if (!t) return;
      if ('send' in t.dataset) {
        if (navigator.share) { try { await navigator.share({ title: g.n, text: `${g.n}. Відкрий на ноутбуці:`, url: link(id) }); return; } catch (x) { if (x.name === 'AbortError') return; } }
        try { await navigator.clipboard.writeText(link(id)); say('Посилання скопійовано. Відкрий його на ноутбуці.'); } catch (x) { say(link(id)); }
      } else where.close();
    };
    where.showModal();
  }
  let st; const say = t => { const p = $('#say'); (where.open ? where : document.body).append(p); p.textContent = t; clearTimeout(st); st = setTimeout(() => { p.textContent = ''; }, 6000); };

  // Адреса index.html#gonka відкриває гру одразу, а «назад» повертає в меню
  const route = () => { const id = location.hash.slice(1); if (by(id)) openGame(id); else { clearInterval(tick); if (where.open) where.close(); if (game.open) game.close(); } };
  list.onclick = e => { const c = e.target.closest('.card'); if (!c) return; if (e.target.closest('.go')) { if (!laptop()) { e.preventDefault(); play(c.dataset.id); } } else if (e.target.closest('button,img')) location.hash = c.dataset.id; };
  game.addEventListener('cancel', e => { e.preventDefault(); history.back(); });
  if (by(location.hash.slice(1))) { const h = location.hash; history.replaceState(null, '', location.pathname + location.search); history.pushState(null, '', h); }
  addEventListener('hashchange', route); addEventListener('popstate', route); route();
})();
