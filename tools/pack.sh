#!/usr/bin/env bash
# EN: Builds the extension archive: dist/steamhunters-friends-autoupdater-<version>.zip
#   (for copying to another machine; dist/ is not tracked by git).
# RU: Собирает архив расширения: dist/steamhunters-friends-autoupdater-<version>.zip
#   (чтобы перенести на другую машину; dist/ не хранится в git).
set -euo pipefail
cd "$(dirname "$0")/.."
ver=$(python3 -c 'import json; print(json.load(open("chrome-extension/manifest.json"))["version"])')
out="dist/steamhunters-friends-autoupdater-${ver}.zip"
mkdir -p dist
rm -f "$out"
( cd chrome-extension && zip -qr -X "../$out" . -x '*.DS_Store' )
echo "built: $out"
