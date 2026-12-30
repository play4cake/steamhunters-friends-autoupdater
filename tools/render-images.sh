#!/usr/bin/env bash
# EN: Renders docs/*.svg to PNG with headless Chrome (no network, local fonts only).
#   Usage: tools/render-images.sh [name ...]   (needs google-chrome or chromium)
#     without names every docs/*.svg is rendered; "terminal-setup" renders only docs/terminal-setup.svg
#   Animated SVGs (docs/terminal-setup.svg) are rendered with prefers-reduced-motion: the PNG shows the last frame.
#   docs/badges/*.svg are used as SVG and are not rendered.
# RU: Рисует PNG из docs/*.svg в Chrome без окна (без сети, только местные шрифты).
#   Запуск: tools/render-images.sh [имя ...]   (нужен google-chrome или chromium)
#     без имён рисуются все docs/*.svg; с "terminal-setup" рисуется только docs/terminal-setup.svg
#   Анимированные SVG (docs/terminal-setup.svg) рисуются с prefers-reduced-motion: в PNG попадает последний кадр.
#   docs/badges/*.svg используются как SVG и не рисуются.
set -euo pipefail
cd "$(dirname "$0")/../docs"
CHROME="$(command -v google-chrome || command -v chromium || command -v chromium-browser)"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
if (( $# )); then files=("${@/%/.svg}"); else files=(*.svg); fi
for f in "${files[@]}"; do
  w=$(grep -o 'width="[0-9]*"' "$f" | head -1 | tr -dc 0-9)
  h=$(grep -o 'height="[0-9]*"' "$f" | head -1 | tr -dc 0-9)
  printf '<html><body style="margin:0;background:transparent">%s</body></html>' "$(cat "$f")" > "$tmp/p.html"
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-prefers-reduced-motion --default-background-color=00000000 \
    --user-data-dir="$tmp/profile" --screenshot="$PWD/${f%.svg}.png" --window-size="$w,$h" "file://$tmp/p.html" >/dev/null 2>&1
  echo "${f%.svg}.png ${w}x${h}"
done
