# Shot spec

Paths are relative to the spec file.

| field | default | notes |
|---|---|---|
| `device` | `phone` | `phone` · `tablet` · `laptop` |
| `color` | `#1b1c1f` | body colour (aluminium ≈ `#c9cbcf`, graphite `#1b1c1f`) |
| `island` | `true` | phone camera island |
| `screen.image` / `screen.video` | – | one of them. Aspect should match the device screen (phone ≈ 9:19.5, tablet ≈ 3:4, laptop 16:10); it is stretched otherwise |
| `screen.start` | `0` | seconds into the video |
| `screen.loop` | `false` | loop a shorter video |
| `screen.brightness` | `1.0` | emission strength; 0.8–1.2 |
| `screen.reflection` | `0.03` | glass gloss mixed over the screen |
| `shot` | `hero-orbit` | see below |
| `duration` / `fps` | `6` / `30` | |
| `resolution` | `[1920, 1080]` | |
| `samples` | `64` | Cycles samples (denoised); 24–64 is plenty |
| `engine` | `CYCLES` | `EEVEE` only with a GPU/display |
| `background.color` | `#0e0f13` | world colour |
| `background.transparent` | `false` | → RGBA frames + VP9 `device.webm` with alpha |
| `accent` | `#5b8cff` | rim-light colour |
| `floor` | `false` | adds a floor plane (subtle shadow) |
| `lens` | `50` | focal length (mm) |
| `fill` | `0.72` | how much of the frame height the device fills |
| `elevation` | `8` | camera height angle (degrees) |
| `orbit` | per shot | rotation angle (degrees) for hero-orbit, pull-back, static |
| `lidAngle` | `105` | laptop opening angle |
| `output` | `out/device` | output folder |

## Shots

| shot | motion | good for |
|---|---|---|
| `hero-orbit` | device turns from −orbit to +orbit | title / end shots |
| `turntable` | full 360° | product reveal, loops |
| `pull-back` | starts with the screen filling the frame, pulls out and turns | transition from a flat UI video into the device |
| `tilt-reveal` | device rises and tilts up to face the camera | openers |
| `float` | gentle bob and sway | backgrounds, transparent overlays |
| `laptop-open` | lid opens, slow turn (`device: laptop` only) | web/dashboard products |
| `static` | none | stills, posters |

## Tips

- `pull-back` + a `screen-only.mp4` whose first frame matches the previous scene's last frame makes a
  seamless "the UI becomes a phone" moment.
- Preview first; check screen orientation (UI must read upright) and that the screen isn't blown out.
- For many shots, render overnight with `--frames` chunks and encode at the end:
  `ffmpeg -framerate 30 -i frames/%04d.png -c:v libx264 -pix_fmt yuv420p -crf 16 device.mp4`.
