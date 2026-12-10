#!/bin/sh
# Re-renders the example image for every style into public/styles/<id>.jpg (macOS + Google Chrome).
# Needs the app running on http://localhost:3000 (npm start). Scenes are defined in public/stylepreview.js.
# To use a real photo for a style instead, just drop a file with the same name into public/styles/.
CH="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
OUT="$(dirname "$0")/../public/styles"; TMP="$(mktemp -d)"
for s in ${@:-modern minimalist scandinavian japandi industrial bohemian mid-century luxury traditional coastal farmhouse maximalist}; do
  "$CH" --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --hide-scrollbars \
    --force-device-scale-factor=2 --window-size=600,400 --virtual-time-budget=10000 \
    --screenshot="$TMP/$s.png" "http://localhost:3000/style-preview.html?style=$s" >/dev/null 2>&1
  sips -s format jpeg -s formatOptions 82 "$TMP/$s.png" --out "$OUT/$s.jpg" >/dev/null && echo "exported $s"
done
