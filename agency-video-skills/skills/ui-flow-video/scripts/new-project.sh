#!/usr/bin/env bash
# Create a ui-flow-video project from this skill's template.
#
#   bash <skill>/scripts/new-project.sh ./my-walkthrough [--empty]
#
# --empty  leave out the example "Harvest" screens and start with a one-step flow.
# Copies files only. It does NOT install anything: run `npm install` yourself
# (downloads Remotion and React from the npm registry; Remotion fetches a headless
# Chrome on first render unless REMOTION_BROWSER_EXECUTABLE is set).
set -euo pipefail
dest="${1:?usage: new-project.sh <folder> [--empty]}"
empty="${2:-}"
here="$(cd "$(dirname "$0")/.." && pwd)"
if [ -e "$dest" ] && [ -n "$(ls -A "$dest" 2>/dev/null)" ]; then
  echo "refusing to overwrite non-empty folder: $dest" >&2
  exit 1
fi
mkdir -p "$dest/scripts"
cp -R "$here/template/." "$dest/"
cp "$here/scripts/prepare-screens.py" "$here/scripts/check-flow.mjs" "$here/scripts/stills.mjs" \
   "$here/scripts/contact-sheet.sh" "$dest/scripts/"
if [ "$empty" = "--empty" ]; then
  rm -f "$dest"/public/screens/*.png
  echo '{}' > "$dest/src/screens.generated.json"
  cat > "$dest/src/flow.json" <<'JSON'
{
  "meta": {"title": "Untitled walkthrough", "fps": 30, "format": "16:9", "pace": 1, "sceneTransition": 0.5},
  "theme": {"background": "#0e0f13", "background2": "#1f2333", "text": "#f5f5f7", "accent": "#5b8cff", "finish": true},
  "scenes": [
    {"device": {"type": "iphone"}, "captions": "side", "steps": [{"do": "show", "screen": "REPLACE-ME", "caption": {"title": "Title", "body": "One line on what the viewer sees."}}]}
  ]
}
JSON
fi
echo "Created $dest"
echo "Next:"
echo "  cd $dest && npm install"
echo "  put screen images in public/screens/  then: npm run screens"
echo "  edit src/flow.json, then: npm run check && npm run studio   (or: node scripts/stills.mjs --every 2)"
