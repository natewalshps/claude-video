# Getting screens and coordinates

## From Figma (manual export)

1. Select the frames for the flow. Export → PNG → **2x** (or 3x; but the same for every frame).
2. Long scrolling pages: export the frame at its full height (one tall PNG). In the flow, set
   `fixedTop` / `fixedBottom` for nav bars and tab bars that should stay pinned.
3. Overlays – choose one:
   - export the sheet / modal / drawer component as its own frame (transparent outside rounded corners), or
   - export the "sheet open" state frame and use `crop` to cut the sheet out of it.
4. Button states that change (like, toggle, added-to-cart): export the "after" frame and use `replace`.
5. Name frames meaningfully: `home`, `product`, `filter-sheet`. `prepare-screens.py --import` slugifies
   names and strips `@2x` / `@3x`.

**Coordinates**: the x/y you see in Figma's design panel for a layer inside the frame are design units.
Take the centre of the control: `x + width/2`, `y + height/2`.

## From Figma with the Figma MCP server (if connected)

- `get_metadata` on the frame → child layers with x, y, width, height: build a small table of
  tap targets before writing steps.
- `get_screenshot` on each frame → image to save into `public/screens/`.
- Only fetch the frames needed; the screens are client material, keep them in the project folder.

## From screenshots or a live prototype

- Phone screenshots are usually 3x (1179 px wide for a 393-pt iPhone). Set `device.exportScale: 3`
  if the first screen is not full width.
- For a web app, a full-page screenshot at a 1440 px wide viewport (1x) fits `macbook`/`browser`.
- Find coordinates by viewing the image (Read it) and measuring; divide pixel positions by the export
  scale. Verify with `node scripts/stills.mjs <time of the tap>`.

## From HTML you generate yourself

If you build mock screens as HTML (e.g. to illustrate a concept), render them to PNG with Playwright at
`deviceScaleFactor: 2` and query element positions with `getBoundingClientRect()` – exact coordinates
for free. `scripts/make-sample-screens.mjs` shows the pattern.

## Data hygiene

Screens often contain real names, emails, order numbers. Replace them with sample data in Figma before
export, or cover them with a `type` step's `mask`. Do not upload client screens to third-party tools
to process them.
