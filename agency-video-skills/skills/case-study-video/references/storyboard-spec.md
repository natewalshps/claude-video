# storyboard.json reference

```jsonc
{
  "meta": {
    "title": "Northwind × Harvest – case study",
    "client": "Northwind Grocers",
    "fps": 30,
    "format": "16:9",            // 16:9 | 9:16 | 1:1 | 4:5
    "pace": 1,                   // multiplies default durations
    "transition": "fade",        // fade | slide | wipe | none
    "transitionDuration": 0.5,
    "subtitles": false,          // burn in each scene's voiceover.text
    "confidential": "Confidential – prepared for Northwind"   // corner label (optional)
  },
  "brand": {
    "background": "#0f1512", "background2": "#1d3327", "surface": "#17221c",
    "text": "#f4f1ea", "mutedText": "#aab5ae",
    "accent": "#4fbf85",         // the one hero colour
    "accent2": "#2d6b4a",        // optional, non-highlighted chart bars
    "fontFamily": "Brand Sans",
    "fonts": [{"family": "Brand Sans", "src": "fonts/BrandSans-Regular.woff2", "weight": 400},
              {"family": "Brand Sans", "src": "fonts/BrandSans-Bold.woff2", "weight": 700}],
    "logo": "brand/agency.svg", "clientLogo": "brand/client.svg",
    "finish": true               // grain + vignette
  },
  "music": {"src": "audio/bed.mp3", "volume": 0.22, "duckUnderVoice": true},
  "scenes": [ ... ]
}
```

Paths are relative to `public/`. Fonts are loaded from local files only (no web-font requests).

## Common scene fields

```jsonc
{
  "duration": 5,                 // seconds; omit for a sensible default from the content
  "voiceover": {"src": "vo/03-problem.wav", "text": "…", "duration": 5.3, "delay": 0.4},
  "chapter": "The challenge",    // chapter marker / PDF page name (defaults from the title)
  "notes": "Presenter: pause here for questions"
}
```

A scene is stretched to `delay + voiceover.duration + 0.8 s` when the voice is longer.

## Scene types

```jsonc
{"type": "title", "eyebrow": "Case study · 2026", "title": "…", "subtitle": "…", "date": "June 2026"}
{"type": "chapter", "number": 1, "title": "The challenge", "kicker": "optional one-liner"}
{"type": "statement", "eyebrow": "What we heard", "text": "Customers … 68% of baskets …", "highlight": ["68%"]}
{"type": "bullets", "eyebrow": "Principles", "title": "What guided the design", "items": ["…", "…", "…"]}
{"type": "process", "eyebrow": "12 weeks", "title": "How we worked",
  "steps": [{"label": "Discover", "detail": "40 interviews"}, {"label": "Define"}, {"label": "Design"}, {"label": "Deliver"}]}
{"type": "stats", "eyebrow": "First 6 months", "title": "Impact", "footnote": "Source: client analytics, Jan–Jun 2026",
  "items": [{"value": 41, "suffix": "%", "label": "more completed checkouts"},
            {"value": 2.1, "decimals": 1, "prefix": "$", "suffix": "M", "label": "new monthly revenue"}]}
{"type": "chart", "title": "Weekly orders", "unit": "", "highlight": "Jun", "footnote": "…",
  "data": [{"label": "Jan", "value": 4200}, {"label": "Jun", "value": 12480}]}
{"type": "quote", "text": "…", "author": "Name", "role": "Title, Company", "image": "media/portrait.jpg"}
{"type": "image", "src": "media/workshop.jpg", "eyebrow": "Discovery", "caption": "…", "kenBurns": true}
{"type": "video", "src": "media/demo.mp4", "start": 2, "duration": 6, "caption": "…", "muted": true, "fit": "cover"}
{"type": "beforeAfter", "title": "…", "before": "media/old.png", "after": "media/new.png", "beforeLabel": "2024", "afterLabel": "Today"}
{"type": "logos", "title": "Partners", "logos": ["logos/a.svg", "logos/b.svg"]}
{"type": "team", "title": "The team", "people": [{"name": "…", "role": "…"}]}
{"type": "end", "title": "What could we build together?", "subtitle": "…", "cta": "Let's talk", "contact": "hello@agency.example"}
```

### product

The device and interaction engine is the same as the `ui-flow-video` skill (see that skill's
`references/flow-spec.md` for every step). The scene title/body become the side caption.

```jsonc
// quick: cycle through screens (crossfade) – or one long screen with "mode": "scroll"
{"type": "product", "title": "…", "body": "…", "device": {"type": "iphone"}, "deviceSide": "right",
  "screens": ["home", "product", "checkout"], "mode": "cycle"}

// full control: real interactions
{"type": "product", "title": "…", "body": "…", "device": {"type": "iphone"},
  "screenOptions": {"home": {"fixedTop": 168, "fixedBottom": 83}},
  "steps": [
    {"do": "show", "screen": "home"},
    {"do": "scroll", "to": 200},
    {"do": "tap", "x": 355, "contentY": 415},
    {"do": "open", "kind": "sheet", "screen": "filter-sheet"},
    {"do": "dismiss"},
    {"do": "tap", "x": 200, "contentY": 487},
    {"do": "push", "screen": "product"}
  ]}
```

Devices: `iphone`, `android`, `ipad`, `macbook`, `browser`, `none`. For a cinematic 3D device shot,
render it with the `device-mockup-3d` skill and use a `video` scene.

## Outputs

- `npm run render` → `out/case-study.mp4`
- `npm run leave-behind` → `out/leave-behind/*.png`, `out/leave-behind.pdf`, `out/chapters.txt`,
  `out/chapters.ffmeta`, and `out/case-study.chapters.mp4` (chapter markers) if the MP4 exists.
