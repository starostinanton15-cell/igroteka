// Telegram-бот ігротеки. Залежностей немає, потрібен Node 18+.
// Запуск: BOT_TOKEN=... node bot.js
const fs = require('fs'), path = require('path'), G = require('../lib/catalog.js');
const TOKEN = process.env.BOT_TOKEN, SITE = (process.env.SITE || 'https://starostinanton15-cell.github.io/igroteka/').replace(/\/?$/, '/');
const API = (process.env.TG_API || 'https://api.telegram.org') + '/bot' + TOKEN + '/', DB = process.env.DB || path.join(__dirname, 'events.json'), TZ = process.env.TZ_NAME || 'Europe/Kyiv';
if (!TOKEN) { console.error('Немає BOT_TOKEN. Візьми токен у @BotFather і запусти: BOT_TOKEN=... node bot.js'); process.exit(1); }

let db = { ev: [] }; try { db = JSON.parse(fs.readFileSync(DB, 'utf8')); } catch (e) {}
const save = () => { fs.writeFileSync(DB + '.tmp', JSON.stringify(db)); fs.renameSync(DB + '.tmp', DB); };
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
async function tg(m, b) { const r = await fetch(API + m, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }), j = await r.json(); if (!j.ok) { const e = new Error(m + ': ' + j.description); e.wait = j.parameters && j.parameters.retry_after; throw e; } return j.result; }
const kb = rows => ({ reply_markup: { inline_keyboard: rows } }), cb = (t, d) => ({ text: t, callback_data: d }), url = (t, u) => ({ text: t, url: SITE + u });
const send = (id, text, extra) => tg('sendMessage', { chat_id: id, text, parse_mode: 'HTML', link_preview_options: { is_disabled: true }, ...extra });

const CATS = [...new Set(G.map(g => g.cat))];
const menu = () => kb([[cb('Усі ігри', 'cats')], [cb('Підібрати гру', 'pick')], [url('Анкета для клієнта', 'anketa.html'), url('Таймінг події', 'taiming.html')], [cb('Мої події', 'ev')], [url('Каталог для клієнта', 'index.html?client=1')]]);
const cats = () => kb([...CATS.map((c, i) => [cb(`${c} (${G.filter(g => g.cat === c).length})`, 'c' + i)]), [cb('До меню', 'menu')]]);
const list = (L, back) => kb([...L.map(g => [cb(`${g.n}: ${g.tag}`, 'g' + g.id)]), [cb('Назад', back)]]);
const PICK = { young: ['Молодь і танці', ['gonka', 'balkon', 'klats', 'mem', 'kino', 'navpaky', 'avtomat']], wed: ['Весілля', ['holovnyi', 'vaha', 'servant', 'skrynky', 'yalynka', 'doshka', 'pinbol', 'lift']], corp: ['Корпоратив', ['konvert', 'gonka', 'balkon', 'lift', 'sad', 'kylym', 'ruky', 'efir']], fam: ['Родина, різний вік', ['liudy', 'holod', 'tramvai', 'muzei', 'bliashanky', 'rik']], kid: ['Діти', ['lag', 'mykolai', 'holod', 'mem', 'shchyt']] };
const HELP = 'Це ігротека для ведучих: 33 гри для великого екрана, у які гості грають зі своїх телефонів.\n\nОбери гру, відкрий посилання на ноутбуці біля екрана, а гості сканують код.';

async function card(id, gid) {
  const g = G.find(x => x.id === gid); if (!g) return;
  const cap = `<b>${esc(g.n)}</b>\n${esc(g.d)}\n\n${g.how.map((h, i) => `${i + 1}. ${esc(h)}`).join('\n')}\n\nГравців: ${esc(g.who)}\nЧас: ${esc(g.time)}`;
  const rows = [[url('Відкрити гру', g.u || `play.html?g=${g.id}`)], ...(g.u || /без телефонів|візит/.test(g.tag) ? [] : [[url('З тестовими гравцями', `play.html?g=${g.id}&bots=12`)]]), [cb('Інші ігри', 'c' + CATS.indexOf(g.cat)), cb('До меню', 'menu')]];
  try { await tg('sendPhoto', { chat_id: id, photo: SITE + `img/c/${g.id}.jpg`, caption: cap, parse_mode: 'HTML', ...kb(rows) }); } catch (e) { await send(id, cap, kb(rows)); }
}
// --- події з нагадуваннями: за тиждень, за день і в день події ---
const today = (add = 0) => new Date(Date.now() + add * 864e5).toLocaleDateString('sv', { timeZone: TZ });
const nice = d => d.split('-').reverse().join('.');
const events = id => { const L = db.ev.filter(e => e.u === id && e.d >= today()).sort((a, b) => a.d < b.d ? -1 : 1); return [L.length ? '<b>Твої події</b>\n\n' + L.map(e => `${nice(e.d)}  ${esc(e.t)}`).join('\n') : 'Подій поки немає.', kb([...L.map(e => [cb(`Видалити: ${nice(e.d)} ${e.t}`.slice(0, 60), 'x' + e.k)]), [cb('Додати подію', 'add')], [cb('До меню', 'menu')]])]; };
const wait = new Map();
function parse(t) { const m = t.trim().match(/^(\d{1,2})[./](\d{1,2})(?:[./](\d{4}))?\s+(.{2,80})$/s); if (!m) return; const [, d, mo, y, n] = m; let Y = +(y || today().slice(0, 4)); const f = q => `${q}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`; if (!y && f(Y) < today()) Y++; const s = f(Y), c = new Date(s + 'T12:00Z'); if (isNaN(c) || c.toISOString().slice(0, 10) !== s) return; return { d: s, t: n.replace(/\s+/g, ' ') }; }
async function remind() { const h = +new Date().toLocaleString('en', { timeZone: TZ, hour: '2-digit', hour12: false }); if (h < 10 || h > 21) return; for (const e of db.ev) for (const [k, add, w] of [['w', 7, 'За тиждень'], ['d', 1, 'Завтра'], ['t', 0, 'Сьогодні']]) if (e.d === today(add) && !(e.s || '').includes(k)) { e.s = (e.s || '') + k; save(); try { await send(e.u, `${w}: <b>${esc(e.t)}</b>, ${nice(e.d)}.\nПеревір екран, інтернет у залі та ігри.`, kb([[cb('Обрати ігри', 'cats')]])); } catch (x) { console.error(x.message); } } const old = db.ev.length; db.ev = db.ev.filter(e => e.d >= today(-30)); if (db.ev.length !== old) save(); }

async function text(m) {
  const id = m.chat.id, t = (m.text || '').trim(); if (m.chat.type !== 'private') return;
  if (/^\/(start|menu)/.test(t)) { wait.delete(id); const a = t.split(' ')[1]; if (a && G.some(g => g.id === a)) return card(id, a); return send(id, HELP, menu()); }
  if (/^\/(igry|catalog)/.test(t)) return send(id, 'Що граємо?', cats());
  if (/^\/podii/.test(t)) return send(id, ...events(id));
  if (/^\/anketa/.test(t)) return send(id, 'Обери подію, скопіюй посилання й надішли клієнтові.', kb([[url('Анкета для клієнта', 'anketa.html')]]));
  if (/^\/taiming/.test(t)) return send(id, 'Склади план вечора і поділися з клієнтом та діджеєм.', kb([[url('Таймінг події', 'taiming.html')]]));
  if (wait.has(id)) { const e = parse(t); if (!e) return send(id, 'Не зрозумів дату. Напиши так: 14.02 Весілля Олі й Тараса'); if (db.ev.filter(q => q.u === id).length >= 100) return send(id, 'Забагато подій. Видали старі.'); wait.delete(id); db.ev.push({ k: Date.now().toString(36), u: id, ...e }); save(); await send(id, `Записав: ${nice(e.d)}, ${esc(e.t)}. Нагадаю за тиждень, за день і в день події.`); return send(id, ...events(id)); }
  const q = t.toLowerCase(), L = q.length > 2 ? G.filter(g => (g.n + ' ' + g.tag + ' ' + g.d).toLowerCase().includes(q)) : []; return L.length ? send(id, 'Ось що знайшов:', list(L.slice(0, 12), 'cats')) : send(id, 'Обери в меню або напиши слово з назви гри.', menu());
}
async function press(q) {
  const id = q.message && q.message.chat.id, d = q.data || ''; tg('answerCallbackQuery', { callback_query_id: q.id }).catch(() => {}); if (!id) return;
  if (d === 'menu') return send(id, HELP, menu()); if (d === 'cats') return send(id, 'Що граємо?', cats());
  if (/^c\d+$/.test(d) && CATS[+d.slice(1)]) { const c = CATS[+d.slice(1)]; return send(id, `<b>${c}</b>`, list(G.filter(g => g.cat === c), 'cats')); }
  if (d === 'pick') return send(id, 'Хто сьогодні в залі?', kb([...Object.entries(PICK).map(([k, v]) => [cb(v[0], 'p' + k)]), [cb('До меню', 'menu')]])); if (d[0] === 'p' && PICK[d.slice(1)]) { const p = PICK[d.slice(1)]; return send(id, `<b>${p[0]}</b>`, list(p[1].map(x => G.find(g => g.id === x)), 'pick')); }
  if (d === 'ev') return send(id, ...events(id)); if (d === 'add') { wait.set(id, 1); return send(id, 'Напиши дату й назву одним рядком. Наприклад: 14.02 Весілля Олі й Тараса'); }
  if (d[0] === 'x') { db.ev = db.ev.filter(e => !(e.u === id && e.k === d.slice(1))); save(); return send(id, ...events(id)); }
  if (d[0] === 'g') return card(id, d.slice(1));
}
(async () => {
  await tg('setMyCommands', { commands: [['start', 'Меню'], ['igry', 'Усі ігри'], ['podii', 'Мої події'], ['anketa', 'Анкета для клієнта'], ['taiming', 'Таймінг події']].map(([command, description]) => ({ command, description })) });
  console.log('Бот працює'); setInterval(() => remind().catch(e => console.error(e.message)), 6e5); remind().catch(() => {});
  for (let off = 0; ;) { try { for (const u of await tg('getUpdates', { offset: off, timeout: 50, allowed_updates: ['message', 'callback_query'] })) { off = u.update_id + 1; try { if (u.message) await text(u.message); if (u.callback_query) await press(u.callback_query); } catch (e) { console.error(e.message); } } } catch (e) { console.error(e.message); await new Promise(r => setTimeout(r, (e.wait || 4) * 1000)); } }
})().catch(e => { console.error('Не вдалося запустити:', e.message); process.exit(1); });
