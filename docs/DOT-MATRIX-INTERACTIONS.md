# Dot Matrix Christmas — Interaction Handoff

For designers and developers implementing the same interactive dots as the Publisher Central Christmas prototype.

**Live reference:** https://dist-navy-kappa-40.vercel.app  
**Stack:** React + TypeScript + Vite. Dot artwork is SVG (or JSON of ellipses) drawn as many small shapes; interactions recolour, ripple, and drop those shapes in the browser.

---

## 1. What exists (plain language)

There are **three places** with the same family of pointer effects, plus a few supporting animations.

| Where | What the user does | What they see |
|---|---|---|
| **Login / Sign-up** — winter trees & stars | Move the mouse over the trees | Nearby dots turn a deep blue, then ease back |
| Same | Click (or click-drag) on the trees | A ripple spreads; a few dots fall like snow and grow back |
| Same | Move across empty sky near the trees | A light trail of soft dots follows the pointer |
| **Loader** — Santa & reindeer | Hover / click the sleigh while it flies | Same deep-blue hover and fall-off click as the trees |
| **Dashboard & Insights** — Christmas header | Hover / click the dotted branches & baubles | Same hover + ripple + falling dots |
| **Login & Loader** | (automatic) | Falling snowflakes across the sky |
| **Dashboard & Insights** | (automatic) | Light snowfall in the top band behind the header |
| **Loader** | (automatic) | Santa flies left→right on a climb-then-glide path |
| **Loader logo** | (on load, once) | Tower mark draws in with a short intro |

If the visitor has **“Reduce motion”** turned on in their system settings, pointer effects and falling snow are skipped or simplified.

---

## 2. Shared interaction model (for developers)

All three interactive surfaces follow the same recipe:

1. **Index the dots** once the SVG (or ellipse list) is in the DOM: centre `x,y`, original fill, opacity.
2. **Map the pointer** into the artwork’s local SVG space (`getScreenCTM` / inverse).
3. **Hover (“brush”)** — dots within ~4× grid spacing of the cursor go deep blue (`#132A8F`, remapped by the colour picker) and full opacity; they ease out when the cursor leaves.
4. **Click (“pulse” + “shake”)** — find the nearest dot; if close enough, darken a ripple ring outward, hide a small cluster, spawn falling circle elements, then fade the dots back in.
5. **Drag** (login trees & header) — while the button is held, repeating the knock every ~2 grid steps along the path.
6. **Colour** — resting fills use `dotColor` / `paletteColor` from the prototype palette so the wheel and Gradient switch still work.

| Timing / distance | Typical value |
|---|---|
| Brush fade in | 160 ms |
| Brush fade out | 700 ms |
| Pulse duration | ~640 ms |
| Centre hold | ~900 ms |
| Max dots shaken per knock | 7 |
| Hidden before reappear | ~2600 ms |
| Fall animation lifetime | ~2000 ms |
| Reappear fade | ~1600 ms |
| Deep fill (before palette) | `#132A8F` |

Login trees use **dot spacing 4.8** (Figma units).  
Header uses **dot spacing 4.8**, diameter **1.76**.  
Sleigh uses **dot spacing 2.4** (smaller artwork units).

---

## 3. Page-by-page behaviour

### 3.1 Login / Sign-up (`LoginAmbiance`)

- Background: `winter-vector.svg` (trees/hills) + `stars.svg`.
- Interactive: SVG paths that look like coloured dots.
- Extra: soft **cursor trail** in the sky; **150** animated snowflakes (mix of pale `#B3C3FE` and deeper `#8DA2F5`), falling ~55–80% down the screen then fading.
- Form UI itself is not interactive beyond normal inputs.

### 3.2 Loader (`SantaSleigh` + `LoginAmbiance` or `ForestBackdrop`)

- Default loader uses the same ambiance as login (trees + snow + stars).
- Santa: `sleigh-dots.json` (~573 ellipses) with local bobbing motions; stage path is a climb-from-left then flat glide (~24% down the stage).
- Hover/click work while the sleigh moves (pointer mapped into the moving, tilted SVG group each frame).
- Progress bar and logo sit above the ambiance; logo can run `treeIntro` tower draw.

### 3.3 Dashboard & Insights header (`InteractiveGarland` + `DashboardSnowfall`)

- Art: `christmas-header.svg` (exact Figma export, 1280×100, dots **1.76×1.65**).
- Rendered **1:1** (not stretched), pinned top-right so each dot stays that size.
- Snow: denser band (~90 flakes) in the top ~95 px, softer behind the title on the left.
- Pixel Christmas decoration mode does **not** use this header.

---

## 4. Files to share with developers

### Must-have (core interactions)

| File | Role |
|---|---|
| `src/flows/flow-a/dot-matrix/LoginAmbiance.tsx` | Login/loader tree hover, click, drag, trail, snowfall |
| `src/flows/flow-a/dot-matrix/SignupPage.css` | Snow, falling-dot, trail styles for login ambiance |
| `src/flows/flow-a/dot-matrix/InteractiveGarland.tsx` | Reusable header/garland brush + pulse + shake |
| `src/flows/flow-a/dot-matrix/DashboardGarland.tsx` | Header snowfall (`DashboardSnowfall`) + flake layout |
| `src/flows/flow-a/dot-matrix/DashboardShell.tsx` | Wires Christmas header + snowfall into Dashboard/Insights |
| `src/flows/flow-a/dot-matrix/DashboardShell.css` | Header size (1280×100), snowfall band, shake keyframes |
| `src/flows/flow-a/dot-matrix/SantaSleigh.tsx` | Flight path, tilt, sleigh hover/click |
| `src/flows/flow-a/dot-matrix/SantaSleigh.css` | Flight positioning + falling-dot keyframes |
| `src/flows/flow-a/dot-matrix/LoaderPage.tsx` | Mounts ambiance + sleigh + progress |
| `src/flows/flow-a/dot-matrix/SignupPage.tsx` | Mounts `LoginAmbiance` on the login screen |
| `src/prototype/palette.ts` | `dotColor`, `paletteColor`, `mix`, palette/gradient hooks |

### Artwork / data the interactions read

| File | Role |
|---|---|
| `src/assets/dot-matrix/login/winter-vector.svg` | Tree & hill dots |
| `src/assets/dot-matrix/login/stars.svg` | Sky sparkles |
| `src/assets/dot-matrix/dashboard/christmas-header.svg` | Dashboard/Insights header (Figma vector) |
| `src/assets/dot-matrix/dashboard/garland.svg` | Older garland asset (still used by default `InteractiveGarland` import) |
| `src/assets/dot-matrix/loader/sleigh-dots.json` | Santa/reindeer ellipses + per-node motion tracks |

### Supporting (logo intro on loader)

| File | Role |
|---|---|
| `src/flows/flow-a/dot-matrix/PublisherLogo.tsx` | Logo shell; `treeIntro` enables tower animation |
| `src/flows/flow-a/dot-matrix/PublisherLogo.css` | Logo layout |
| `src/flows/flow-a/dot-matrix/LogoTowerGlyph.tsx` | Animated tower glyph |
| `src/flows/flow-a/dot-matrix/ContinuousTree.tsx` / `.css` | Related tree/logo motion helpers |
| `src/assets/dot-matrix/login/product-logo-frost-blank.png` | Blank frost logo plate for intro |
| `src/assets/dot-matrix/login/product-logo-frost.png` | Frost logo (non-intro) |

### Layout / shell (usually needed to see the pages)

| File | Role |
|---|---|
| `src/styles/login-layout.css` | Login card layout & tokens |
| `src/flows/flow-a/dot-matrix/LoaderPage.css` | Loader layout |
| `src/flows/flow-a/dot-matrix/InsightsView.tsx` (+ `.css`) | Insights content under the header |

### Optional (palette UI in the prototype only)

| File | Role |
|---|---|
| `src/prototype/PaletteMenu.tsx` | Colour wheel / presets |
| `src/prototype/PrototypeNav.tsx` | Prototype chrome |
| `src/styles/prototype-nav.css` | Nav styles |

---

## 5. Suggested zip / PR scope for engineering

**Minimum package to recreate the interactive dots:**

```
src/flows/flow-a/dot-matrix/LoginAmbiance.tsx
src/flows/flow-a/dot-matrix/SignupPage.css
src/flows/flow-a/dot-matrix/InteractiveGarland.tsx
src/flows/flow-a/dot-matrix/DashboardGarland.tsx
src/flows/flow-a/dot-matrix/DashboardShell.tsx
src/flows/flow-a/dot-matrix/DashboardShell.css
src/flows/flow-a/dot-matrix/SantaSleigh.tsx
src/flows/flow-a/dot-matrix/SantaSleigh.css
src/flows/flow-a/dot-matrix/LoaderPage.tsx
src/flows/flow-a/dot-matrix/SignupPage.tsx
src/prototype/palette.ts
src/assets/dot-matrix/login/winter-vector.svg
src/assets/dot-matrix/login/stars.svg
src/assets/dot-matrix/dashboard/christmas-header.svg
src/assets/dot-matrix/loader/sleigh-dots.json
docs/DOT-MATRIX-INTERACTIONS.md   (this file)
```

**Also include if they need the loader logo intro:**  
`PublisherLogo.tsx`, `PublisherLogo.css`, `LogoTowerGlyph.tsx`, frost logo PNGs.

---

## 6. Implementation notes for production

1. **Do not flatten the SVG to a PNG** if you want hover/click — interactions need real path/ellipse nodes.
2. Import artwork with `?raw` (or inline SVG) so the component can query `path` / `ellipse` elements.
3. Attach listeners on a **host that covers the stage** (`pointermove` / `pointerdown`), not only on each tiny dot.
4. Respect `prefers-reduced-motion: reduce`.
5. Keep falling dots in an overlay layer (`position: absolute`) so they are not clipped by the SVG’s overflow.
6. Header must stay **1280×100 CSS px** (or equivalent 1:1 scale) to keep **1.76 × 1.65** dots.
7. Palette remapping is optional in production; if you drop `palette.ts`, hard-code fills but keep the brush/pulse/shake timing.

---

## 7. How to demo for QA

1. Open the live link → **Sign-up** → hover trees → click → drag.
2. Open **Loader** → hover/click Santa mid-flight → watch path climb then level.
3. Open **Dashboard** and **Insights** → hover/click the top-right header → confirm snowfall and fixed dot size.

---

## 8. Related design source

- Christmas header Figma (source of `christmas-header.svg`): Global Features PubC file, node `1222:380` (`christmas_header_refined_half_width`).
- Target handoff file mentioned for a 1280×832 login recreation:  
  https://www.figma.com/design/Ipwoha9jOu3LL9wivS3w0J/?node-id=618-694
