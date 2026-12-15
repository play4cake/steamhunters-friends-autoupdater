<p align="center"><img src="docs/banner.png" alt="SteamHunters Friends Auto Updater" width="100%"></p>

# SteamHunters Friends Auto Updater

A Chrome extension for [SteamHunters](https://steamhunters.com) that presses the profile Update button for
you, so achievement data is refreshed from Steam without opening each profile by hand.

It works in two ways. A queue updates your own profile and every profile on your SteamHunters friends
list, one at a time, in a pinned background tab, and can repeat on a schedule. On profile pages you open,
it presses Update automatically. A log in the popup keeps the last 50 results.

Requests are sent from your browser with your existing SteamHunters session, using the same API request
as the site's Update button.

## Installation

Requirements:

- Chrome 110 or newer. Other Chromium-based browsers of the same version (Edge, Brave) should work but
  are not tested.
- A SteamHunters account, signed in through Steam.

Steps:

1. Download `steamhunters-friends-autoupdater-<version>.zip` from [Releases](../../releases) and unpack it,
   or clone this repository.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the folder that contains `manifest.json` (`chrome-extension/` in a
   clone).
4. Pin the extension to the toolbar.

Chrome loads the extension from that folder on every start, so keep the folder in place. To update,
replace the files in the same folder and click the reload arrow on the extension card. Settings, queue
progress and the log are kept as long as the folder path does not change.

## Usage

<img src="docs/popup.png" alt="Extension popup" width="360" align="right">

Open the popup from the toolbar icon.

### Me + all friends

**Start** opens a pinned tab at `https://steamhunters.com/#sh-autoupdate-runner` in the background. The
queue runs in that tab while Chrome is open.

| Button | Action |
| --- | --- |
| Start | Begins a new round |
| Resume | Continues a paused round from the same position |
| Pause | Stops after the request in progress |
| Stop | Ends the round and resets the counters |
| tab | Shows the queue tab, reopens it if it was closed, reloads it if it stopped responding |

The status line shows the current step. Counters: ✓ updated, ✕ refused or failed, ⤼ skipped because the
profile was updated recently.

Profiles with private game details stay in the queue, because they may become public later. Their
updates may be refused while they are private.

Chrome may discard a background tab to save memory. To prevent that, add `steamhunters.com` under
**Settings → Performance → Always keep these sites active**.

### Profiles I open

With the switch on, the extension waits for the site to enable Update on a profile page and presses it.
This happens on every page load that shows the profile update form, so opening the same profile again
sends another update. A short notice in the bottom right corner reports the result.

Choose **Only this SteamID64** and enter a 17-digit ID to limit this to one profile. With that option
selected and no valid ID entered, nothing is pressed.

### Log

The log shows the last 50 results from both modes, newest first, with links to the profiles. For queue
entries, hovering shows the reason the site gave for a refusal.

<br clear="right">

## Settings

| Setting | Default | Range | Description |
| --- | --- | --- | --- |
| Delay between profiles | 60 s | 10 to 3600 | Pause after each update request |
| Skip profiles updated within | 24 h | 0 to 168 | Profiles updated more recently are skipped. 0 updates every profile |
| Repeat | on | | Start a new round when the list is finished |
| Gap between rounds | 60 min | 5 to 1440 | Wait before the next round |
| Profiles I open | on | | Press Update on profile pages you open |
| Only this SteamID64 | empty | 17 digits | Limit the previous option to one profile |

With a 60 s delay, 550 profiles take about 9 hours. With the 24 h skip window, each profile is updated at
most about once a day, however often rounds repeat.

## How it works

### Queue

1. Reads the signed-in Steam ID from the page (`sh.identity`).
2. Loads every page of `/profiles/<steamid>/friends?sort=updated` (100 profiles per page, 1.5 s apart)
   and parses the list embedded in the page: Steam ID, name, last update time. If your own profile is not
   in that list, it is added.
3. Orders the list: your profile first, then profiles never updated on SteamHunters, then the rest from
   the oldest update to the newest.
4. For each profile sends `POST /api/steam-users/<steamid>/update` with the anti-forgery token from the
   page, the same request the Update button sends.

| Response | Behaviour |
| --- | --- |
| JSON with `success: true` | Counted as updated |
| JSON with `success: false`, or an HTTP error | Counted as refused, the reason is written to the log |
| Any other response | Counted as an error |
| Three refusals or errors in a row | Waits 10 minutes, then continues |
| 429 Too Many Requests | Waits for `Retry-After` (10 minutes if absent) |
| 524 Cloudflare timeout | Up to three attempts, 5 s apart, as the site does; then counted as an error |
| 400 anti-forgery error | Reloads the tab for a fresh token, at most twice in 10 minutes; then pauses |
| Cloudflare challenge | Pauses. Open the tab, let the check pass, press Resume |
| Signed out | Pauses. Sign in in that tab, press Resume |

Pause and Stop are stored separately from the queue state and are written only by the popup, so the
queue tab cannot override them. The queue tab sends a heartbeat every 30 seconds, also during a long
request. A second queue tab stays on standby while the first one is alive and takes over only after the
first is closed or has been silent for 3 minutes.

### Profiles I open

The update form on a profile page looks like this:

```html
<html data-steamid="7656…">
<form id="updateForm" data-api-url="steam-users/<steamid>/update" data-api-method="post" data-reload>
  <button type="submit" disabled data-enable-on-load>Update</button>
</form>
```

The site enables the button after the page loads. The extension waits up to 15 seconds for that and then
clicks. After a successful update the site reloads the page. A marker in the tab's `sessionStorage`,
valid for 10 minutes, tells the extension to record the success instead of clicking again. After a
refusal the site restores the button label without reloading, and the extension records the refusal.

### Why not a server

Running the queue on a server was tested: requests from datacenter IP addresses receive a Cloudflare
challenge. The extension does not try to bypass it and works only inside your own browser.

## Permissions and privacy

| Permission | Used for |
| --- | --- |
| `storage` | Settings, queue state and the log |
| Host access to `https://steamhunters.com/*` | Content scripts on the site and finding the queue tab |

The extension talks only to steamhunters.com and contains no external code. It does not read cookies or
your Steam credentials; the browser attaches your SteamHunters session to the requests. The anti-forgery
token is read from the page for each request and is not saved.

The queue and the log store your friends' names and Steam IDs in `chrome.storage.local` in your browser
profile. Nothing leaves your computer except the requests to steamhunters.com. Removing the extension
deletes the stored data.

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| "Manifest file is missing or unreadable" | Select the folder that contains `manifest.json` |
| ✕ on your own profile | Your Steam game details are private. In Steam: Edit Profile → Privacy Settings → Game details: Public |
| "queue tab not responding" | The tab was closed or discarded by Chrome. Press tab |
| Paused with a Cloudflare message | Open the tab, wait until the site loads, press Resume |
| Paused with "reloading did not help" | You were signed out. Sign in in the queue tab, press Resume |
| Nothing happens on a profile page | The switch is off, or Only this SteamID64 holds a different or incomplete ID |
| Tab title starts with "SH queue (standby)" | Another queue tab is running. Close the extra tab |

Console messages are prefixed with `[sh-autoupdate]` on profile pages and `[sh-runner]` in the queue tab
(F12 → Console).

## Development

```text
chrome-extension/
  manifest.json         Manifest V3
  content.js            presses Update on profile pages
  runner.js             queue, active only in the #sh-autoupdate-runner tab
  popup.html/.css/.js   toolbar popup
  icons/                16, 32, 48 and 128 px
tools/
  make-icons.py         renders the icons (Python 3, Pillow)
  pack.sh               builds dist/steamhunters-friends-autoupdater-<version>.zip
docs/                   images used in this README
```

There is no build step. Edit the files, then click the reload arrow on the extension card in
`chrome://extensions`.

Release history: [CHANGELOG.md](CHANGELOG.md).

## Disclaimer

This is an unofficial project, not affiliated with or endorsed by SteamHunters or Valve Corporation.
Steam is a trademark of Valve Corporation.

Every update is a request sent from your account. A large friends list with a short delay produces
hundreds of requests a day. If the site starts refusing updates, raise the delay or the skip window.

## License

[MIT](LICENSE)
