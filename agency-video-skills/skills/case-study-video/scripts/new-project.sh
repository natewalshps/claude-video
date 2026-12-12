#!/usr/bin/env bash
# Create a case-study-video project from this skill's template.
#
#   bash <skill>/scripts/new-project.sh ./northwind-case-study [--empty]
#
# --empty  start from a 3-scene skeleton instead of the fictional "Northwind × Harvest" example.
# Copies files only. It does NOT install anything: run `npm install` yourself (downloads Remotion
# and React from the npm registry; Remotion fetches a headless Chrome on first render unless
# REMOTION_BROWSER_EXECUTABLE points at one you already have).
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
for f in prepare-screens.py stills.mjs contact-sheet.sh check-storyboard.mjs voiceover.py leave-behind.mjs images-to-pdf.py; do
  cp "$here/scripts/$f" "$dest/scripts/"
done
if [ "$empty" = "--empty" ]; then
  rm -rf "$dest"/public/screens/* "$dest"/public/media/* "$dest"/public/logos/* "$dest"/public/brand/*
  echo '{}' > "$dest/src/screens.generated.json"
  cat > "$dest/src/storyboard.json" <<'JSON'
{
  "meta": {"title": "Client – case study", "fps": 30, "format": "16:9", "pace": 1, "transition": "fade", "transitionDuration": 0.5, "subtitles": false},
  "brand": {"background": "#0e0f13", "background2": "#1f2333", "surface": "#181b24", "text": "#f5f5f7", "mutedText": "#a9adbb", "accent": "#5b8cff", "finish": true},
  "scenes": [
    {"type": "title", "eyebrow": "Case study", "title": "Project title", "subtitle": "One line on what we did for whom"},
    {"type": "statement", "eyebrow": "The challenge", "text": "One sentence that states the problem in the client's words.", "highlight": []},
    {"type": "end", "title": "Thank you"}
  ]
}
JSON
fi
echo "Created $dest"
echo "Next:  cd $dest && npm install"
echo "       edit src/storyboard.json · npm run check · npm run studio  (or: npm run stills)"
