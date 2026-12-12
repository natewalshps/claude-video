# flow.json reference

```jsonc
{
  "meta": {
    "title": "Harvest app walkthrough",
    "fps": 30,
    "format": "16:9",          // 16:9 | 9:16 | 1:1 | 4:5  (or width + height)
    "pace": 1,                 // multiplies default timings; 0.85 = snappier, 1.15 = calmer
    "sceneTransition": 0.6     // seconds of crossfade between scenes
  },
  "theme": {
    "background": "#0f1512", "background2": "#1d3327",   // gradient behind the device
    "text": "#f4f1ea", "mutedText": "#b9c2bc",
    "accent": "#4fbf85",       // ripples, highlights, step counter
    "fontFamily": "Brand Sans",
    "fonts": [{"family": "Brand Sans", "src": "fonts/BrandSans-Bold.woff2", "weight": 700}],
    "finish": true             // subtle grain + vignette
  },
  "music": {"src": "audio/bed.mp3", "volume": 0.2},     // optional, file you have rights to
  "scenes": [ /* title scenes and flow scenes, played in order */ ]
}
```

## Scenes

**Title scene** – `{"type": "title", "eyebrow": "...", "title": "...", "subtitle": "...", "logo": "brand/logo.svg", "duration": 3}`

**Flow scene**

```jsonc
{
  "id": "mobile",
  "device": {
    "type": "iphone",          // iphone | android | ipad | macbook | browser | none
    "color": "black",          // black | graphite | silver | white | any CSS colour
    "pointer": "touch",        // touch (finger dot) | cursor (arrow) | none. Default by device.
    "screen": {"width": 393, "height": 852},   // override design size (e.g. 430x932 for Pro Max)
    "exportScale": "auto",     // image px per design unit; auto = first screen width / screen width
    "statusBar": false,        // draw a generic 9:41 status bar if the exports lack one
    "url": "app.example.com",  // browser address bar
    "tilt": {"x": 8, "y": -14},// static 2.5D tilt (degrees)
    "entrance": "rise",        // rise | fade | none
    "frameImage": {            // optional licensed frame PNG with a transparent screen hole
      "src": "frames/phone.png", "width": 1419, "height": 2796,
      "screen": {"x": 72, "y": 69, "w": 1275, "h": 2658}
    }
  },
  "captions": "side",          // side | bottom | top | none  (side becomes bottom in portrait)
  "deviceSide": "left",
  "stepCounter": true,         // "02 — 06" above captions
  "screenOptions": {"home": {"fixedTop": 168, "fixedBottom": 83}},
  "steps": [ ... ]
}
```

Default design sizes: iphone 393×852 · android 412×915 · ipad 820×1180 · macbook 1440×900 · browser 1440×900.

## Steps

All positions are **design units** in the screen's coordinate system (Figma 1x).
`y` is a **viewport** position (what is visible now). `contentY` is a position on the full
scrollable frame; the engine subtracts the current scroll for you.

```jsonc
{"do": "show", "screen": "home", "caption": {"title": "Browse what's fresh", "body": "..."}}
{"do": "scroll", "to": 520}                         // or {"by": 300}; "gesture": false hides the finger
{"do": "tap", "x": 355, "contentY": 415}            // "long": true for a long-press ring
{"do": "push", "screen": "product", "transition": "slide"}   // slide | fade | fadeThrough | slideUp | none
{"do": "back"}
{"do": "replace", "screen": "home-liked", "transition": "crossfade"}  // state change / tab switch
{"do": "open", "kind": "sheet", "screen": "filter-sheet"}            // image of just the sheet
{"do": "open", "kind": "sheet", "screen": "home-filter-open", "crop": {"x": 0, "y": 382, "w": 393, "h": 470}}
                                                    // …or crop it out of a full "sheet open" frame
{"do": "open", "kind": "drawer", "screen": "menu", "from": "left"}
{"do": "open", "kind": "modal", "screen": "confirm"}                 // centred, scrim 0.45
{"do": "open", "kind": "popover", "screen": "menu-small", "at": {"x": 220, "y": 96}}
{"do": "open", "kind": "toast", "screen": "saved-toast", "autoDismiss": 1.4}
{"do": "open", "kind": "fullscreen", "screen": "camera"}             // full-screen modal slide-up
{"do": "dismiss"}                                   // {"all": true} closes every overlay
{"do": "type", "text": "blueberries", "x": 48, "y": 134, "fontSize": 16, "color": "#17201b",
  "mask": {"w": 300, "h": 24, "color": "#ffffff"}}  // mask hides a placeholder in the screenshot
{"do": "zoom", "scale": 1.7, "x": 196, "y": 470}    // {"do":"zoom","scale":1} to return
{"do": "highlight", "x": 16, "y": 300, "w": 300, "h": 140, "radius": 16, "label": "Farm story"}
{"do": "pointer", "x": 900, "y": 300}               // move cursor (desktop) without clicking
{"do": "wait", "duration": 1}
```

Common fields on every step: `duration` (animation seconds), `hold` (seconds after), `caption`
(string, `{title, body}` or `null` to clear), `sfx` (audio file in public/), `note` (ignored).

### Overlay placement defaults

| kind | position | animation | scrim |
|---|---|---|---|
| sheet | bottom, centred (top with `from: top`) | slide up, emphasized decel | 0.40 |
| drawer | left edge (`from: right` for right) | slide in | 0.40 |
| modal | centred | scale 0.94→1 + fade | 0.45 |
| popover | `at` / crop position | scale 0.9→1 from nearest corner | 0 |
| toast | top below status bar (`from: bottom`) | slide + fade, `autoDismiss` | 0 |
| fullscreen | full screen | slide up | 0 |

With `crop`, the overlay rests where it was in the source frame. Navigation (`push`/`back`/`replace`)
closes open overlays at the same time.

### Default timing (seconds: animation + hold)

show 0.5+1.0 · tap 0.9+0.15 · scroll 0.8–2.6 by distance +0.5 · push 0.6+0.9 · back 0.55+0.7 ·
replace 0.35+0.8 · sheet 0.5+1.1 · drawer 0.45+1.1 · modal 0.4+1.1 · popover 0.28+1.1 · dismiss 0.38+0.6 ·
type 0.07/char+0.6 · zoom 0.9+0.6 · highlight 0.5+1.3. Multiply with `meta.pace`.

## Compositions

- `UIFlow` – the video (size from `meta.format`, length from the steps).
- `ScreenOnly` – the first flow scene's screen alone at up to 2x design size, no device or captions.
  Feed this to the `device-mockup-3d` skill or another editor.
