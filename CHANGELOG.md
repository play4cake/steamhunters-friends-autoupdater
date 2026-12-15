# Changelog

## 2.3.2 (2026-12-16)

- Fixed "unexpected response (HTTP 200)" on every profile: an update is now judged by the same rule as on
  the site (any successful response without an error), not only by JSON with `success: true`.
- A web page or broken JSON in place of the API response is still an error. The log entry now shows the
  response type and its first 150 characters.
- Friends with private game details are still requested in every round, so their stats load once they make
  them public. Until then they are counted and logged as 🔒 instead of ✓.
- The queue skips your own profile while its game details are private.

## 2.3.1 (2026-12-15)

- "Skip profiles updated within, h" is now limited to 24 hours (was 168). Values saved by
  2.3.0 above 24 are lowered to 24 automatically, in the queue and in the popup.

## 2.3.0 (2026-12-15)

First public release.

- Queue for your own profile and all SteamHunters friends, run in a pinned background tab: one request at
  a time, configurable delay, skip window and repeat.
- Automatic Update on profile pages you open, optionally limited to one SteamID64.
- Popup with progress, counters, Start, Resume, Pause, Stop and a log of the last 50 results.
- Pause and Stop are kept in a separate storage key written only by the popup, so the queue cannot
  override them.
- Only one queue tab works at a time. The owner tab sends a heartbeat every 30 s, also during long
  requests; a second tab stays on standby and takes over when the owner closes or is silent for 3 minutes.
- Automatic tab reloads for a fresh anti-forgery token are limited to two in 10 minutes; after that the
  queue pauses. Cloudflare challenges and sign-out pause the queue before any request is sent.
- An update counts as successful only when the response is JSON with `success: true`.
- Steam IDs from the page are checked against the 17-digit string format before they are used.
- Default skip window raised from 1 h to 24 h.

Earlier versions were private development builds and were not published.
