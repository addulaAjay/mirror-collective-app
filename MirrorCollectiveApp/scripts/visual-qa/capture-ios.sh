#!/usr/bin/env bash
# Capture the booted iOS simulator for a visual-QA state.
#
#   npm run qa:capture -- <slug> <state>
#
# Navigate the app to the exact state first (e.g. Q1 with nothing selected),
# then run this. Writes docs/visual-qa/<slug>/<state>-rn.png.
# The status bar is pinned to 9:41 / full battery so captures are comparable.
set -euo pipefail

SLUG="${1:-}"
STATE="${2:-default}"
if [[ -z "$SLUG" ]]; then
  echo "usage: npm run qa:capture -- <slug> <state>" >&2
  exit 1
fi
if [[ ! "$SLUG" =~ ^[a-z0-9][a-z0-9-]*$ || ! "$STATE" =~ ^[a-z0-9][a-z0-9-]*$ ]]; then
  echo "✗ slug and state must be kebab-case" >&2
  exit 1
fi

if ! xcrun simctl list devices booted | grep -q Booted; then
  echo "✗ no booted iOS simulator. Start one and run the app (npm run ios)." >&2
  exit 1
fi

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT_DIR="$ROOT/docs/visual-qa/$SLUG"
mkdir -p "$OUT_DIR"

xcrun simctl status_bar booted override \
  --time "9:41" --batteryState charged --batteryLevel 100 \
  --cellularBars 4 --wifiBars 3 >/dev/null 2>&1 || true
sleep 1 # the override takes a moment to render; capturing immediately shows the real clock

OUT="$OUT_DIR/$STATE-rn.png"
xcrun simctl io booted screenshot --type=png "$OUT" >/dev/null
# Store at 1x (same scale as the Figma references) so captures stay under the
# 500 KB asset budget in pre-commit. qa:compare resizes both sides anyway.
node -e "const s=require('sharp');const f=process.argv[1];s(f).metadata().then(m=>s(f).resize({width:Math.round(m.width/3)}).png({compressionLevel:9,palette:true,quality:90}).toBuffer()).then(b=>require('fs').writeFileSync(f,b))" "$OUT"
DEVICE="$(xcrun simctl list devices booted | grep Booted | head -1 | sed -E 's/^ *([^(]+) \(.*/\1/' | sed 's/ *$//')"
echo "✓ $OUT  ($DEVICE)"
echo "  next: npm run qa:compare -- $SLUG"
