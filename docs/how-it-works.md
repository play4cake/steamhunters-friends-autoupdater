# How it works

Technical notes for developers. For installation and usage see the [README](../README.md).

## Files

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
```

## The site's update request

The update form on a SteamHunters profile page:

```html
<html data-steamid="7656…">
<form id="updateForm" data-api-url="steam-users/<steamid>/update" data-api-method="post" data-reload>
  <button type="submit" disabled data-enable-on-load>Update</button>
</form>
```

The button is enabled by the site after the page loads. A click sends
`POST https://steamhunters.com/api/steam-users/<steamid>/update` with the anti-forgery token
(`#antiForgeryToken input`) in a header and in the body. The site treats any 2xx response without an error
as success. The body can be JSON (`{ "success": true|false, "data": …, "error": { "message": … } }`), plain
text or empty. On success the site reloads the page.

## Queue (`runner.js`)

The queue runs only in the tab `https://steamhunters.com/#sh-autoupdate-runner`, opened by the popup.

1. Reads the signed-in Steam ID from the page (`sh.identity`).
2. Loads every page of `/profiles/<steamid>/friends?sort=updated` (100 profiles per page, 1.5 s apart, at
   most 100 pages) and parses the list embedded in the page: Steam ID, name, last update time, private game details. Your own
   profile is added if it is missing.
3. Orders the list: your profile first, then profiles never updated on SteamHunters, then the rest from
   the oldest update to the newest.
4. Skips profiles updated within the skip window, and your own profile while its game details are private.
   Then sends the update request for each remaining
   profile, waiting the configured delay after each one.

| Response | Behaviour |
| --- | --- |
| 2xx without an error | Counted as updated, or as private (🔒) if the friends list marks the profile as private |
| JSON with `success: false` or `error`, or an HTTP error | Counted as refused, the reason is written to the log |
| A web page or broken JSON | Counted as an error, the type and start of the response are written to the log |
| Three refusals or errors in a row | Waits 10 minutes, then continues |
| 429 Too Many Requests | Waits for `Retry-After` (10 minutes if absent) |
| 524 Cloudflare timeout | Up to three attempts, 5 s apart, as the site does; then counted as an error |
| 400 anti-forgery error | Reloads the tab for a fresh token, at most twice in 10 minutes; then pauses |
| Cloudflare challenge | Pauses until the user presses Resume |
| Signed out | Pauses until the user signs in and presses Resume |

Friends with private game details are requested like everyone else: the request is how the site finds out
that a profile has become public. The mark comes from the friends list loaded at the start of the round, so
a profile that has just become public is shown as 🔒 once more and as ✓ from the next round.

### State and commands

All state lives in `chrome.storage.local`:

| Key | Written by | Content |
| --- | --- | --- |
| `ctl` | popup only | `{ mode: "run" \| "pause" \| "stop" }`, the user's command |
| `queue` | queue tab (popup on Start and Stop) | status, list, position, counters, message |
| `runner` | queue tab | `{ owner, at }`, heartbeat of the tab that owns the queue |
| `settings` | popup | delays and switches |
| `log` | both scripts | last 50 results |

Because `ctl` is written only by the popup, the queue tab cannot override Pause or Stop. After Stop the
queue tab writes nothing more.

### One queue tab at a time

The owner tab sends a heartbeat every 30 seconds, including while a request is in progress. Another
queue tab stays on standby while the heartbeat is fresh. It takes over when the owner tab is closed or
reloaded (the owner releases the queue on `pagehide`) or has been silent for 3 minutes. A tab keeps its
identity across reloads through `sessionStorage`.

## Profiles you open (`content.js`)

On `/id/*` and `/profiles/*` pages with a 17-digit `data-steamid`, the script waits up to 15 seconds for
the Update button to be enabled and clicks it. Before clicking it stores the time in the tab's
`sessionStorage`. When the site reloads the page after a successful update, a marker younger than
10 minutes tells the script to record the success instead of clicking again. After a refusal the site
restores the button label without a reload, and the script records the refusal.

## Why not a server

Running the queue on a server was tested: requests from datacenter IP addresses receive a Cloudflare
challenge. The extension does not try to bypass it and works only inside the user's browser.
