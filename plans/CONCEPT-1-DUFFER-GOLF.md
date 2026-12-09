# Plan — Concept 1: The Workshop Tile System (Duffer Golf Direction)

**Route:** `/concept-1/` (`index.html`, `services.html`, `gallery.html`, `about.html`, `contact.html`)  
**Inspiration:** `duffergolf.net` (D4/V8/D7 tile architecture, floating liquid-glass pill nav, Barlow Condensed uppercase display, Inter body, Manrope tabular figures, ONE strict pill system, pure white canvas + `#F4F4F1` soft tiles + signature deep brand green bands)  
**Owner Rulings Enforced:** ADR-0001 — NO dark/light mode toggle, completely redesigned floating glass pill navbar, upgraded 4K showcase photography throughout.

## 1. Visual System & Design Tokens
- **Base Palette (5 named tokens):**
  - `--bg: #FFFFFF` (pure crisp gallery white canvas)
  - `--soft: #F4F4F1` (warm neutral tile surface for editorial/review/door cards)
  - `--ink: #1D1D1F` (Apple-calibrated crisp near-black body/heading ink)
  - `--sub: #6E6E73` (clean secondary copy & caption gray)
  - `--forest: #1B4332` (KH heritage workshop forest — echoes Duffer's `#1B5A2C` with richer woodworking authority; deep hover `#133124`)
  - `--line: rgba(0, 0, 0, 0.08)` (hairline structural borders)
- **Typography:**
  - Display (`h1, h2, h3`, ledger figures): `Barlow Condensed` (weight 800, uppercase, `line-height: 0.92`, `letter-spacing: 0.01em`)
  - Body / UI / Nav / Buttons: `Inter` (400, 500, 600, 700)
  - Tabular numbers & craft specs: `Manrope` (700)
- **Pill System (strictly 3 variants, zero exceptions):**
  - `.pill-black`: solid `#111` background, `#fff` text (primary CTA on light surfaces)
  - `.pill-white`: solid `#fff` background, `#111` text (primary CTA on dark/photo/forest surfaces)
  - `.pill-outline`: transparent background, `1px solid currentColor` (secondary CTA everywhere)
- **Uniform Vertical Rhythm:**
  - `--tile-r: 22px`, `--tile-shadow: 0 12px 32px rgba(0, 0, 0, 0.06)`
  - `--rhythm-block: 112px` desktop / `68px` mobile; `--rhythm-head: 24px` desktop / `16px` mobile
  - Every top-level tile sits inside `.col` (`max-width: 1400px`, `width: calc(100% - 2 * var(--gutter))`).

## 2. Redesigned Navbar (Zero Theme Toggle)
- Fixed floating **Liquid Glass Pill** (`border-radius: 999px`, `height: 74px` desktop / `56px` mobile, `top: 20px`, `max-width: 1200px`).
- Translucent specular white glass (`rgba(255,255,255,.68)`, `backdrop-filter: blur(22px) saturate(1.5)`), subtle canvas-drawn **fine wood-grain sheen** on the left 35% of the pill (KH Woodworks' tactile craft counterpart to Duffer Golf's golf-ball dimple canvas).
- **Left:** Isolated dark hand-plane mark (`kh-plane-dark.webp`) + bold `KH WOODWORKS` wordmark.
- **Center:** 4 clean links (`Services`, `Gallery`, `Our Shop`, `Contact`) with subtle forest active pill state.
- **Right:** Single crisp `.pill-black.pill-sm` CTA (`Request a Quote`) on desktop + crisp 44x44px menu button on mobile opening an opaque `#FFFFFF` slide-in navigation drawer with direct Call/Text (`785-829-0504`), hours (`Mon–Sat 8am–7pm`), and links.

## 3. Page-by-Page Architecture & ASCII Wireframe
### Home (`index.html`)
```
[ Floating Liquid Glass Pill Navbar ]
+----------------------------------------------------------------------+
| [HERO TILE: 24px radius, dark #111 -> smoothstep fade -> 4K kitchen] |
|  CUSTOM CABINETRY BUILT FOR KANSAS HOMES.     (BUILT IN CATHARINE    |
|  [ Request a Quote -> ]  Call 785-829-0504       KANSAS · EST. 2020) |
|  -------------------------------------------                         |
|  ✓ Solid hardwood & Grade-A ply   ✓ Dadoed & glued carcasses         |
|  ✓ Dovetail drawer joinery        ✓ Built & installed locally        |
+----------------------------------------------------------------------+
+----------------------------------------------------------------------+
| [DEEP FOREST BAND TILE: #1B4332]                                     |
|  BUILT TO THE EIGHTH-INCH.         +-------------------------------+ |
|  Custom scribed wall-to-wall,      | Interactive Animated SVG:     | |
|  zero big-box filler strips.       | Big-Box Box vs KH Custom Fit  | |
|  [ Compare Big-Box vs Custom ]     +-------------------------------+ |
+----------------------------------------------------------------------+
                     WHAT WE BUILD (8 Capabilities Grid)
 [Kitchens] [Millwork] [Vanities] [Built-Ins] [Laundry] [Mantels] [Commercial] [Tables]
                     REAL KANSAS HOMES           [ < ] [ > ]
 [ 360x450 Photo ] [ 360x450 Photo ] [ 360x450 Photo ] [ 360x450 Photo ] ->
 [==== progress track =================================================]
+----------------------------------------------------------------------+
| [WHITE SPEC LEDGER TILE: 45% Photo | 55% Craft Spec Ledger]          |
|  [4K Hidden Pantry / Joinery Photo]  100% / Solid Wood & Grade-A Ply |
|                                      DADOED / Glued Carcasses        |
|                                      DOVETAIL / Upper-Tier Drawers   |
|                                      MON–SAT / 8am–7pm Direct Shop   |
+----------------------------------------------------------------------+
+----------------------------------------------------------------------+
| [SOFT #F4F4F1 SHOP STORY SPLIT TILE]                                 |
|  FAMILY OWNED · CATHARINE, KS          | [Craftsman Shaping Live-    |
|  NO SHORTCUTS. BUILT FOR LIFE.         |  Edge Walnut Slab Photo]    |
|  Real KH Woodworks story copy...       |                             |
|  Read our story ->                     |                             |
+----------------------------------------------------------------------+
                  THREE COMMITMENT TILES (#F4F4F1, 3-col)
 [ No Shortcuts ]          [ Direct Communication ]      [ Built in Ellis County ]
+----------------------------------------------------------------------+
| [CLOSING DEEP FOREST CTA BAND: BUILT IN CATHARINE. READY FOR HOME.]  |
|  [ Request a Quote ]  [ Call or Text 785-829-0504 ]                  |
+----------------------------------------------------------------------+
[ Clean Hairline Footer ]
```
### Inner Pages (All 4 Complete & Linked)
- `services.html`: Full 8-discipline tile showcase using our 4K enhanced photography (zero missing photos, Commercial Reception & Live-Edge River Table included!) + KH's real Big-Box vs. Custom Cabinetry comparison table + 4-step remodel preparation guide.
- `gallery.html`: Filterable 4K portfolio wall across all 8 categories (18+ authentic enhanced photos) with clean rounded tiles and click-to-open high-res lightbox modal with keyboard navigation (`Esc`, arrows).
- `about.html`: Full Catharine family shop story, authentic shop craftsman photography, "Commitment to Quality" & "Commitment to Customer Service" straight from KH Woodworks, and Western Kansas service area (Hays, Ellis County, Victoria, Russell, Salina, Great Bend, WaKeeney).
- `contact.html`: Clean quote inquiry tile with instant structured `mailto:` submission + copy-brief fallback (for visitors without a desktop mail app!), direct Call/Text `785-829-0504`, Mon–Sat 8am–7pm hours, and service area clarity.

## 4. Verification & Critic Checklist
- Zero horizontal overflow at `1440px`, `1280px`, `768px`, and `390px`.
- Hero tile clears floating glass nav with clean gap and zero overlap at every viewport.
- Zero dark/light theme toggle anywhere in DOM or CSS.
- Every image loads (`naturalWidth > 0`), crisp `object-fit: cover`, no cropped heads/details.
- Interactive SVG comparison, horizontal strip arrows/track, gallery filters, lightbox, mobile drawer, and quote form all tested in Playwright.
