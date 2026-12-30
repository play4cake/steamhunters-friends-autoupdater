#!/usr/bin/env bash
# EN: Takes pictures of the real popup (chrome-extension/popup.html) with example data: docs/popup-*.png
#   Usage: tools/render-popup.sh   (needs google-chrome or chromium; no network, the site is not opened)
#   A small stand-in for chrome.storage, chrome.tabs and chrome.runtime gives the popup made-up profiles.
# RU: Снимает настоящее окно расширения (chrome-extension/popup.html) с примерами данных: docs/popup-*.png
#   Запуск: tools/render-popup.sh   (нужен google-chrome или chromium; без сети, сайт не открывается)
#   Маленькая замена chrome.storage, chrome.tabs и chrome.runtime даёт окну придуманные профили.
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME="$(command -v google-chrome || command -v chromium || command -v chromium-browser)"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
ver="$(sed -n 's/.*"version": "\([^"]*\)".*/\1/p' chrome-extension/manifest.json | head -1)"

# EN: usage: shot <name> <height> <storage as a JavaScript object>
# RU: вызов: shot <имя> <высота> <хранилище как объект JavaScript>
shot() {
  rm -rf "$tmp/ext"; cp -r chrome-extension "$tmp/ext"
  cat > "$tmp/ext/stub.js" <<STUB
const at = (h, m) => new Date().setHours(h, m, 0, 0);
Date.now = () => at(14, 32);
const names = ['pixel_ranger', 'Mira', 'achievement_andy', 'nightowl', 'kz_runner', 'Lumen', 'Tavi', 'old_captain'];
const entry = (i, h, m, result, src = 'queue') => ({ ts: at(h, m), steamid: '7656119800000000' + i, name: names[i], result, src });
const items = Array.from({ length: 312 }, () => ({}));
const data = $3;
window.chrome = {
  runtime: { getManifest: () => ({ version: '$ver' }) },
  storage: { local: { get: async () => data, set: async () => {} }, onChanged: { addListener() {} } },
  tabs: { query: async () => [] }, windows: {},
};
STUB
  sed -i 's#<script src="popup.js">#<script src="stub.js"></script>&#' "$tmp/ext/popup.html"
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-prefers-reduced-motion --force-device-scale-factor=2 \
    --user-data-dir="$tmp/profile" --virtual-time-budget=2000 --screenshot="$PWD/docs/popup-$1.png" \
    --window-size="360,$2" "file://$tmp/ext/popup.html" >/dev/null 2>&1
  echo "popup-$1.png 360x$2 @2x"
}

shot running 560 "{ ctl: { mode: 'run' }, runner: { at: at(14, 32) },
  queue: { status: 'running', message: 'updating pixel_ranger', items, index: 118, stats: { ok: 97, private: 12, refused: 2, error: 1, skipped: 6 } },
  log: [entry(1, 14, 31, 'ok'), entry(2, 14, 30, 'private'), entry(3, 14, 29, 'ok'), entry(4, 14, 28, 'refused'), entry(5, 14, 27, 'ok'), entry(6, 14, 26, 'ok')] }"
shot paused 560 "{ ctl: { mode: 'pause' }, runner: { at: at(14, 32) },
  queue: { status: 'running', message: 'updated Mira', items, index: 205, stats: { ok: 171, private: 21, refused: 3, skipped: 10 } },
  log: [entry(1, 14, 31, 'ok'), entry(7, 14, 30, 'ok'), entry(0, 14, 29, 'private'), entry(3, 14, 28, 'ok'), entry(5, 14, 27, 'ok'), entry(4, 14, 26, 'ok')] }"
shot waiting 560 "{ ctl: { mode: 'run' }, runner: { at: at(14, 32) },
  queue: { status: 'waiting', message: 'round finished, next in 60 min', nextAt: at(15, 20), items: [], index: 0, stats: { ok: 268, private: 27, refused: 4, skipped: 13 } },
  log: [entry(6, 14, 25, 'ok', 'page'), entry(5, 14, 20, 'ok'), entry(2, 14, 19, 'private'), entry(7, 14, 18, 'ok'), entry(0, 14, 17, 'ok'), entry(4, 14, 16, 'refused')] }"
