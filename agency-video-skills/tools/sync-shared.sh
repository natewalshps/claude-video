#!/usr/bin/env bash
# Maintainers: the UI-flow engine and the generic scripts live in ui-flow-video and are copied
# into case-study-video so each skill folder stays self-contained (installable on its own).
# Run this after changing anything in ui-flow-video/template/src/flow or the shared scripts.
set -euo pipefail
P="$(cd "$(dirname "$0")/.." && pwd)"
U="$P/skills/ui-flow-video"
C="$P/skills/case-study-video"
for f in types.ts devices.ts timeline.ts ScreenView.tsx Viewport.tsx DeviceFrame.tsx Chrome.tsx FlowScene.tsx; do
  cp "$U/template/src/flow/$f" "$C/template/src/flow/$f"
done
for f in prepare-screens.py stills.mjs contact-sheet.sh; do
  cp "$U/scripts/$f" "$C/scripts/$f"
done
cp "$U/template/tsconfig.json" "$U/template/remotion.config.ts" "$C/template/"
echo "synced flow engine + shared scripts into case-study-video"
