<p align="center"><img src="docs/banner.png" alt="SteamHunters Friends Auto Updater" width="100%"></p>

<p align="center"><b>English</b> · <a href="README.ru.md">Русский</a></p>

# 🏆 SteamHunters Friends Auto Updater

A Chrome extension that presses the **Update** button on [SteamHunters](https://steamhunters.com) for you.

Your profile and your friends' profiles stay up to date, and you don't have to open them one by one.

## ✨ What it does

- 👥 **Updates you and all your friends.** Press Start once, and the extension goes through your whole
  friends list in a background tab, one profile at a time.
- 🔁 **Repeats on its own.** When the list is done, it waits and starts again.
- 👆 **Updates profiles you open.** Open any profile on SteamHunters, and Update is pressed for you.
- 📋 **Shows what happened.** A small log shows the last 50 results: ✓ updated, ✕ refused.
- 🔒 **Stays in your browser.** It talks only to steamhunters.com. No servers, no tracking.

## 📦 Install

You need Chrome 110 or newer and a SteamHunters account (sign in on the site through Steam).

1. ⬇️ Download the zip from [Releases](../../releases) and unpack it.
2. 🧩 Open `chrome://extensions` and turn on **Developer mode** (top right).
3. 📂 Click **Load unpacked** and pick the unpacked folder.
4. 📌 Pin the extension icon to the toolbar.

> Keep the folder where it is: Chrome loads the extension from it every time.

## 🚀 How to use

<img src="docs/popup.png" alt="Extension popup" width="320" align="right">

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

Counters: ✓ updated · ✕ refused · ⤼ skipped (updated recently).

💡 **Tip:** in Chrome go to Settings → Performance → **Always keep these sites active** and add
`steamhunters.com`. Then Chrome won't put the queue tab to sleep.

<br clear="right">

## ⚙️ Settings

| Setting | Default | What it means |
| --- | --- | --- |
| ⏱️ Delay between profiles | 60 s | Pause between two updates |
| 🕒 Skip profiles updated within | 24 h | Recently updated profiles are skipped. 0 to 24 h; set 0 to update everyone |
| 🔁 Repeat | on | Start a new round when the list is done |
| 💤 Gap between rounds | 60 min | Break before the next round |
| 👆 Profiles I open | on | Press Update on any profile you open |
| 🎯 Only this SteamID64 | empty | Press Update only on this one profile |

With the default settings, 550 friends take about 9 hours, and each profile is updated about once a day.

## ❓ FAQ

**Why is my own profile marked ✕?**
Your game details in Steam are private. Open Steam → Edit Profile → Privacy Settings and set
**Game details** to **Public**.

**Are private friends updated too?**
Yes. They stay in the queue, because they may become public later. While they are private, the site may
refuse them.

**The queue says "Cloudflare check" or "Paused".**
Click **tab**, wait until the site loads (sign in if needed), then press **Resume**.

**It says "queue tab not responding".**
Chrome closed or froze the tab. Click **tab**, and it will be reloaded.

**Nothing happens when I open a profile.**
Check that the **Profiles I open** switch is on, and that **Only this SteamID64** is not set to another
profile.

**Can I run it on two computers?**
Yes, but run the queue on one of them only. Otherwise every friend is updated twice.

## 🔒 Privacy

- The extension talks **only** to steamhunters.com.
- It doesn't read your cookies or your Steam password. Requests go out with your normal SteamHunters
  login, just like a click on the button.
- Settings, the queue and the log (with your friends' names and Steam IDs) are stored only in your
  browser. Remove the extension, and they are gone.

## 🛠️ For developers

There is no build step: edit the files in `chrome-extension/`, then press the reload arrow on the
extension card in `chrome://extensions`.

- [How it works](docs/how-it-works.md): the site's update request, queue order, error handling.
- `tools/make-icons.py` draws the icons, `tools/pack.sh` builds the release zip.
- Changes: [CHANGELOG.md](CHANGELOG.md). Security reports: [SECURITY.md](SECURITY.md).

## ⚠️ Disclaimer

This is an unofficial project. It is not connected to SteamHunters or Valve. Steam is a trademark of
Valve Corporation.

Every update is a request from your account. If the site starts refusing updates, make the delay longer.

## 📄 License

[MIT](LICENSE)
