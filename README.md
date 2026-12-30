<p align="center"><img src="docs/banner.png" alt="SteamHunters Friends Auto Updater" width="100%"></p>

<p align="center"><a href="#english">🇬🇧 English</a> · <a href="#russian">🇷🇺 Русский</a></p>

<p align="center">
  <a href="https://github.com/play4cake/steamhunters-friends-autoupdater/releases/latest"><img src="https://img.shields.io/github/v/release/play4cake/steamhunters-friends-autoupdater?label=release&color=3fb950" alt="Latest release"></a>
  <img src="https://img.shields.io/badge/Chrome-110%2B-4285f4?logo=googlechrome&logoColor=white" alt="Chrome 110+">
  <img src="https://img.shields.io/badge/Manifest-V3-34a853" alt="Manifest V3">
  <img src="https://img.shields.io/badge/site-steamhunters.com-1b2838?logo=steam&logoColor=white" alt="steamhunters.com">
  <img src="https://img.shields.io/badge/tracking-none-brightgreen" alt="No tracking">
  <img src="https://img.shields.io/badge/license-MIT-lightgrey" alt="MIT">
</p>

<p align="center">
  <img src="docs/badges/friends-queue.svg" alt="A queue for you and all your friends">
  <img src="docs/badges/auto-repeat.svg" alt="Starts a new round by itself">
  <img src="docs/badges/local-only.svg" alt="Settings, queue and log stay in the browser">
  <img src="docs/badges/languages.svg" alt="Documentation in English and Russian">
</p>

<a id="contents"></a>

## 📖 Contents · Содержание

| 🇬🇧 English | 🇷🇺 Русский |
| --- | --- |
| [🏆 SteamHunters Friends Auto Updater](#english) | [🏆 SteamHunters Friends Auto Updater](#russian) |
| [✨ What it does](#en-what-it-does) | [✨ Что умеет](#ru-what-it-does) |
| [📦 Install](#en-install) | [📦 Установка](#ru-install) |
| [🚀 How to use](#en-how-to-use) | [🚀 Как пользоваться](#ru-how-to-use) |
| [⚙️ Settings](#en-settings) | [⚙️ Настройки](#ru-settings) |
| [❓ FAQ](#en-faq) | [❓ Вопросы](#ru-faq) |
| [🔒 Privacy](#en-privacy) | [🔒 Приватность](#ru-privacy) |
| [🛠️ For developers](#en-for-developers) | [🛠️ Для разработчиков](#ru-for-developers) |
| [⚠️ Disclaimer](#en-disclaimer) | [⚠️ Оговорка](#ru-disclaimer) |
| [📄 License](#en-license) | [📄 Лицензия](#ru-license) |

<a id="english"></a>

# 🏆 SteamHunters Friends Auto Updater

A Chrome extension that presses the **Update** button on [SteamHunters](https://steamhunters.com) for you.

Your profile and your friends' profiles stay up to date, and you don't have to open them one by one.

<a id="en-what-it-does"></a>
## ✨ What it does

- 👥 **Updates you and all your friends.** Press Start once, and the extension goes through your whole
  friends list in a background tab, one profile at a time.
- 🔁 **Repeats on its own.** When the list is done, it waits and starts again.
- 👆 **Updates profiles you open.** Open any profile on SteamHunters, and Update is pressed for you.
- 📋 **Shows what happened.** A small log shows the last 50 results: ✓ updated, 🔒 checked but private, ✕ refused, ! button not found.
- 🔒 **Stays in your browser.** It talks only to steamhunters.com. No servers, no tracking.

<p align="center"><img src="docs/how-it-works.png" alt="How the friends queue works: the popup gives commands, one pinned tab loads and sorts the friends, sends one update a minute, and every answer goes to the log" width="100%"></p>

<p align="center"><img src="docs/opened-profile.png" alt="An opened profile: Update is pressed, the site reloads the page, or refuses the update; a notice is shown each time" width="100%"></p>

<a id="en-install"></a>
## 📦 Install

You need Chrome 110 or newer and a SteamHunters account (sign in on the site through Steam).

1. ⬇️ Download the zip from [Releases](../../releases) and unpack it.
2. 🧩 Open `chrome://extensions` and turn on **Developer mode** (top right).
3. 📂 Click **Load unpacked** and pick the unpacked folder.
4. 📌 Pin the extension icon to the toolbar.

> Keep the folder where it is: Chrome loads the extension from it every time.

<a id="en-how-to-use"></a>
## 🚀 How to use

1. Click the extension icon.
2. Press **Start**.
3. That's it. A pinned SteamHunters tab opens in the background, and the queue runs there.

| Button | What it does |
| --- | --- |
| ▶️ Start | Starts a new round |
| ⏯️ Resume | Continues from where it stopped |
| ⏸️ Pause | Pauses after the current profile |
| ⏹️ Stop | Stops and resets the counters |
| 🗂️ tab | Shows the queue tab (and brings it back if it was closed) |

Counters: ✓ updated · 🔒 checked, but private · ✕ refused · ⤼ skipped (updated recently).

💡 **Tip:** in Chrome go to Settings → Performance → **Always keep these sites active** and add
`steamhunters.com`. Then Chrome won't put the queue tab to sleep.

<br clear="right">

<table>
  <tr>
    <th>Running</th>
    <th>Paused</th>
    <th>Between rounds</th>
  </tr>
  <tr>
    <td><img src="docs/popup-running.png" alt="Popup while the queue runs: 118 of 312 profiles done" width="260"></td>
    <td><img src="docs/popup-paused.png" alt="Popup on pause, with the Resume button" width="260"></td>
    <td><img src="docs/popup-waiting.png" alt="Popup between rounds: the next round starts at 15:20" width="260"></td>
  </tr>
</table>

<a id="en-settings"></a>
## ⚙️ Settings

The popup is in English, so the names below are the same as on the screen.

| Setting | Default | What it means |
| --- | --- | --- |
| ⏱️ Delay between profiles | 60 s | Pause between two updates |
| 🕒 Skip profiles updated within | 24 h | Recently updated profiles are skipped. 0 to 24 h; set 0 to update everyone |
| 🔁 Repeat | on | Start a new round when the list is done |
| 💤 Gap between rounds | 60 min | Break before the next round |
| 👆 Profiles I open | on | Press Update on any profile you open |
| 🎯 Only this SteamID64 | empty | Press Update only on this one profile |

With the default settings, 550 friends take about 9 hours, and each profile is updated about once a day.

<a id="en-faq"></a>
## ❓ FAQ

**Why does the queue skip my own profile?**
Your game details in Steam are private. Open Steam → Edit Profile → Privacy Settings and set
**Game details** to **Public**, then open your SteamHunters profile once so the site notices the change.

**Are private friends updated too?**
Yes. The queue checks them in every round and marks them 🔒. Once a friend makes their game details public,
the next update loads all their stats.

**The queue says "Cloudflare check" or "Paused".**
Click **tab**, wait until the site loads (sign in if needed), then press **Resume**.

**It says "queue tab not responding".**
Chrome closed or froze the tab. Click **tab**, and it will be reloaded.

**Nothing happens when I open a profile.**
Check that the **Profiles I open** switch is on, and that **Only this SteamID64** is not set to another
profile.

**Can I run it on two computers?**
Yes, but run the queue on one of them only. Otherwise every friend is updated twice.

<a id="en-privacy"></a>
## 🔒 Privacy

- The extension talks **only** to steamhunters.com.
- It doesn't read your cookies or your Steam password. Requests go out with your normal SteamHunters
  login, just like a click on the button.
- Settings, the queue and the log (with your friends' names and Steam IDs) are stored only in your
  browser. Remove the extension, and they are gone.

<a id="en-for-developers"></a>
## 🛠️ For developers

There is no build step: edit the files in `chrome-extension/`, then press the reload arrow on the
extension card in `chrome://extensions`.

- [How it works](docs/how-it-works.md): the site's update request, queue order, error handling.
- `tools/make-icons.py` draws the icons, `tools/pack.sh` builds the release zip.
- `tools/render-images.sh` and `tools/render-popup.sh` make the pictures in `docs/` (they need Chrome).
- Changes: [CHANGELOG.md](CHANGELOG.md). Security reports: [SECURITY.md](SECURITY.md).

<a id="en-disclaimer"></a>
## ⚠️ Disclaimer

This is an unofficial project. It is not connected to SteamHunters or Valve. Steam is a trademark of
Valve Corporation.

Every update is a request from your account. If the site starts refusing updates, make the delay longer.

<a id="en-license"></a>
## 📄 License

[MIT](LICENSE)

<p align="right"><a href="#contents">⬆️ Contents</a></p>

---

<a id="russian"></a>

# 🏆 SteamHunters Friends Auto Updater

Расширение для Chrome, которое само нажимает кнопку **Update** на сайте
[SteamHunters](https://steamhunters.com).

Твой профиль и профили друзей всегда свежие, и не нужно открывать их по одному.

<a id="ru-what-it-does"></a>
## ✨ Что умеет

- 👥 **Обновляет тебя и всех друзей.** Нажал «Start» один раз, и расширение проходит весь список друзей
  в фоновой вкладке, по одному профилю.
- 🔁 **Повторяет само.** Когда список пройден, ждёт и начинает заново.
- 👆 **Обновляет открытые профили.** Открыл любой профиль на SteamHunters, и Update нажмётся сам.
- 📋 **Показывает, что произошло.** В журнале последние 50 результатов: ✓ обновлён, 🔒 проверен, но закрыт, ✕ отказ, ! кнопка не найдена.
- 🔒 **Работает только в твоём браузере.** Обращается только к steamhunters.com. Никаких серверов и
  слежки.

<p align="center"><img src="docs/how-it-works.png" alt="Как работает очередь: окно расширения даёт команды, одна закреплённая вкладка загружает и сортирует друзей, шлёт одно обновление в минуту, каждый ответ попадает в журнал" width="100%"></p>

<p align="center"><img src="docs/opened-profile.png" alt="Открытый профиль: Update нажат, сайт перезагружает страницу или отказывает; каждый раз появляется уведомление" width="100%"></p>

<a id="ru-install"></a>
## 📦 Установка

Нужен Chrome 110 или новее и аккаунт SteamHunters (вход на сайт через Steam).

1. ⬇️ Скачай zip со страницы [Releases](../../releases) и распакуй.
2. 🧩 Открой `chrome://extensions` и включи **Режим разработчика** (справа вверху).
3. 📂 Нажми **Загрузить распакованное расширение** и выбери распакованную папку.
4. 📌 Закрепи значок расширения на панели.

> Не перемещай папку: Chrome каждый раз загружает расширение из неё.

<a id="ru-how-to-use"></a>
## 🚀 Как пользоваться

1. Нажми на значок расширения.
2. Нажми **Start**.
3. Готово. В фоне откроется закреплённая вкладка SteamHunters, очередь идёт в ней.

| Кнопка | Что делает |
| --- | --- |
| ▶️ Start | Запускает новый круг |
| ⏯️ Resume | Продолжает с того места, где остановилась |
| ⏸️ Pause | Ставит на паузу после текущего профиля |
| ⏹️ Stop | Останавливает и сбрасывает счётчики |
| 🗂️ tab | Показывает вкладку очереди (и открывает заново, если её закрыли) |

Счётчики: ✓ обновлено · 🔒 проверено, но профиль закрыт · ✕ отказ · ⤼ пропущено (недавно обновлялись).

💡 **Совет:** в Chrome открой Настройки → Производительность и добавь `steamhunters.com` в список сайтов,
которые всегда остаются активными. Тогда Chrome не усыпит вкладку очереди.

<br clear="right">

<table>
  <tr>
    <th>Работает</th>
    <th>Пауза</th>
    <th>Перерыв между кругами</th>
  </tr>
  <tr>
    <td><img src="docs/popup-running.png" alt="Окно, когда очередь идёт: пройдено 118 из 312 профилей" width="260"></td>
    <td><img src="docs/popup-paused.png" alt="Окно на паузе, с кнопкой Resume" width="260"></td>
    <td><img src="docs/popup-waiting.png" alt="Окно между кругами: следующий начнётся в 15:20" width="260"></td>
  </tr>
</table>

<a id="ru-settings"></a>
## ⚙️ Настройки

Окно расширения на английском, поэтому названия настроек ниже тоже на английском.

| Настройка | По умолчанию | Что значит |
| --- | --- | --- |
| ⏱️ Delay between profiles | 60 с | Пауза между двумя обновлениями |
| 🕒 Skip profiles updated within | 24 ч | Недавно обновлённые профили пропускаются. От 0 до 24 ч; 0 — обновлять всех |
| 🔁 Repeat | вкл | Начинать новый круг, когда список пройден |
| 💤 Gap between rounds | 60 мин | Перерыв перед следующим кругом |
| 👆 Profiles I open | вкл | Нажимать Update на любом открытом профиле |
| 🎯 Only this SteamID64 | пусто | Нажимать Update только на этом одном профиле |

С настройками по умолчанию 550 друзей проходятся примерно за 9 часов, а каждый профиль обновляется
примерно раз в сутки.

<a id="ru-faq"></a>
## ❓ Вопросы

**Почему очередь пропускает мой профиль?**
В Steam скрыта информация об играх. Открой Steam → Редактировать профиль → настройки приватности и
сделай информацию об играх открытой для всех. Потом один раз открой свой профиль на SteamHunters, чтобы
сайт заметил изменение.

**Закрытых друзей тоже обновляет?**
Да. Очередь проверяет их на каждом круге и помечает 🔒. Когда друг откроет информацию об играх, следующее
обновление подтянет всю его статистику.

**В очереди написано «Cloudflare check» или «Paused».**
Нажми **tab**, дождись загрузки сайта (если надо, войди), потом нажми **Resume**.

**Написано «queue tab not responding».**
Chrome закрыл или заморозил вкладку. Нажми **tab**, и она перезагрузится.

**Ничего не происходит, когда открываю профиль.**
Проверь, что переключатель **Profiles I open** включён и в **Only this SteamID64** не стоит другой
профиль.

**Можно запустить на двух компьютерах?**
Можно, но очередь запускай только на одном. Иначе каждого друга будет обновлять дважды.

<a id="ru-privacy"></a>
## 🔒 Приватность

- Расширение обращается **только** к steamhunters.com.
- Оно не читает куки и не знает пароль от Steam. Запросы уходят с твоим обычным входом на SteamHunters,
  как при нажатии на кнопку.
- Настройки, очередь и журнал (с никами и Steam ID друзей) хранятся только в твоём браузере. Удалишь
  расширение, и они удалятся вместе с ним.

<a id="ru-for-developers"></a>
## 🛠️ Для разработчиков

Сборки нет: правишь файлы в `chrome-extension/`, потом жмёшь круговую стрелку на карточке расширения в
`chrome://extensions`.

- [Как это работает](docs/how-it-works.md) (на английском): запрос обновления, порядок очереди, обработка
  ошибок.
- `tools/make-icons.py` рисует значки, `tools/pack.sh` собирает zip для релиза.
- `tools/render-images.sh` и `tools/render-popup.sh` делают картинки в `docs/` (нужен Chrome).
- Изменения: [CHANGELOG.md](CHANGELOG.md). Об уязвимостях: [SECURITY.md](SECURITY.md).

<a id="ru-disclaimer"></a>
## ⚠️ Оговорка

Это неофициальный проект, он не связан со SteamHunters и Valve. Steam — товарный знак Valve Corporation.

Каждое обновление — это запрос от твоего аккаунта. Если сайт начнёт отказывать, увеличь паузу.

<a id="ru-license"></a>
## 📄 Лицензия

[MIT](LICENSE)

<p align="right"><a href="#contents">⬆️ К содержанию</a></p>
