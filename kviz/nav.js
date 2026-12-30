/* Повернення в меню: зʼявляється, коли ведучий рухає мишкою, гості його не бачать */
(() => {
  const a = document.createElement('a'); a.href = '../index.html'; a.textContent = 'Усі ігри';
  a.style.cssText = 'position:fixed;left:18px;bottom:14px;z-index:30;padding:9px 18px;border-radius:99px;background:rgba(10,8,40,.62);color:#fff;font:600 16px Inter,system-ui,sans-serif;text-decoration:none;opacity:0;pointer-events:none;transition:opacity .3s;cursor:pointer';
  for (const e of ['pointerdown', 'pointerup', 'click', 'keydown']) a.addEventListener(e, x => x.stopPropagation());
  document.body.appendChild(a); let t;
  addEventListener('mousemove', () => { a.style.opacity = 1; a.style.pointerEvents = 'auto'; clearTimeout(t); t = setTimeout(() => { a.style.opacity = 0; a.style.pointerEvents = 'none'; }, 2600); });
})();
