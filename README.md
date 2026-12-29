# Ігротека

30 ігор для великого екрана й телефонів гостей. Сайт статичний: GitHub Pages віддає файли, а екран і телефони спілкуються через публічний MQTT. Повідомлення зашифровані (AES-GCM), ключ кімнати є лише в QR-коді.

- `index.html` каталог, `play.html?g=<гра>` екран залу, `p.html` телефон гостя, `pult.html` пульт ведучого
- `lib/menu.js`, `lib/menu.css`, `img/c/` меню та обкладинки
- `games/<гра>.js` одна гра: тема, налаштування, правила, малювання
- `lib/` спільна основа, `lib/catalog.js` список ігор для сайту й бота
- `anketa.html` анкета для клієнта, `taiming.html` план події
- `bot/bot.js` Telegram-бот: `BOT_TOKEN=... node bot/bot.js` (Node 18+, без залежностей)

Перевірка без гостей: `play.html?g=gonka&bots=12`.
Шрифти: SIL Open Font License 1.1. mqtt.js і qrcode-generator: MIT.
