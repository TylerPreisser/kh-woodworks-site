# Plan — Concept 2: High Plains Editorial (Kansas Ringneck Classic Direction)

**Route:** `/concept-2/` (`index.html`, `services.html`, `gallery.html`, `about.html`, `contact.html`)  
**Inspiration:** `kansas-ringneck-classic-demo` (warm Kansas High Plains canvas `#F6F4EE`, stone `#ECE8DD`, crisp white `#FFFFFF`, deep timber `#151B17`, burnished brass/amber `#C68B2C` / `#96651A`, Archivo display + Plus Jakarta Sans UI + Newsreader pull quotes, floating sculpted liquid-glass rounded-rectangle navbar, hero focus card, 265vh sticky scroll-choreographed 3-pillar story, 12-column asymmetric photo bento, interactive 4-step architectural selector)  
**Owner Rulings Enforced:** ADR-0001 — NO dark/light mode toggle, completely redesigned floating sculpted navbar, upgraded 4K showcase photography throughout.

## 1. Visual System & Design Tokens
- **Base Palette (6 named tokens):**
  - `--canvas: #F6F4EE` (sunlit Kansas limestone / warm gallery canvas)
  - `--stone: #ECE8DD` (warm tonal panel fill)
  - `--surface: #FFFFFF` (crisp architectural card surface)
  - `--timber: #151B17` (deep oiled timber dark ink/button/footer ground)
  - `--amber: #C68B2C` & `--amber-deep: #96651A` (burnished brass/amber kickers, dividers, focus highlights)
  - `--ink: #141714`, `--ink-muted: #565A54`, `--hairline: rgba(20, 23, 20, 0.09)`
- **Typography (ZERO literary serif on headers — strict KRC rule):**
  - Display headings: `Archivo` (700/800, tight `-0.028em` tracking)
  - Body & UI controls: `Plus Jakarta Sans` (400, 500, 600, 700)
  - Pull quotes only: `Newsreader` (italic 400/500)
- **Surface Language:** Crisp contemporary architectural radii (`8px` controls, `12px–16px` media frames, `22px` hero/feature containers), subtle atmospheric top-edge canvas veil so scrolled cards glide cleanly under the floating navbar.

## 2. Redesigned Navbar (Zero Theme Toggle)
- Fixed floating **Sculpted Liquid-Glass Rounded-Rectangle Bar** (`max-width: 1340px`, `border-radius: 14px`, `height: 66px` desktop / `56px` mobile, `background: rgba(246, 244, 238, 0.80)`, `backdrop-filter: blur(34px) saturate(195%)`).
- **Left:** Isolated dark hand-plane mark (`kh-plane-dark.webp`) + stacked display title **`KH Woodworks`** and crisp subtitle `Catharine, KS · Est. 2020`.
- **Center:** `Craft & Spaces v` (interactive crisp dropdown panel with 4 architectural routes + descriptions), `Gallery`, `Our Story`, `Process`.
- **Right:** Subtle live status pill (`• Mon–Sat · 8am–7pm`), clean `40x40px` bordered phone icon button (`tel:7858290504`), and solid dark-timber CTA (`Request a Quote ->`).
- **Mobile:** Top-anchored rounded `14px` sheet with 2-group scannable link grid (`Explore the Craft` / `Start a Project`) + full-width bottom quick-actions (`Call Shop` / `Request a Quote`).

## 3. Page-by-Page Architecture & ASCII Wireframe
### Home (`index.html`)
```
[ Floating Sculpted Liquid-Glass Navbar (rounded-14px) ]
+----------------------------------------------------------------------+
| [SCULPTED FRAMED HERO TILE: rounded-22px, 4K crossfading room hero]  |
|                                                                      |
|  Custom cabinetry                                                    |
|  built for Kansas homes.                                             |
|  From Catharine to Hays, Ellis County & beyond — solid wood,         |
|  custom millwork, and built-ins crafted without shortcuts.           |
|  [ Explore Our Craft -> ]  [ Request a Quote ]   +-----------------+ |
|                                                  | === --- --- --- | |
|                                                  | 01 · KITCHENS   | |
|                                                  | Custom Shaker   | |
|                                                  | Cabinetry    ↗  | |
|                                                  +-----------------+ |
+----------------------------------------------------------------------+
                        SCROLL TO EXPLORE ↓

   [STICKY SCROLL-CHOREOGRAPHED 3-PILLAR CRAFT STORY — 260vh desktop]
   OUR CRAFT · CATHARINE, KANSAS         +-----------------------------+
   Custom cabinetry built for life.      |                             |
   Architectural trim & millwork. (20%)  |  4:3 Zero-Bleed Cumulative  |
   Heirloom built-ins & tables.   (20%)  |  Cross-Dissolve 4K Photo    |
   ---------------------------------     +-----------------------------+
   Kicker + description + CTA ->         [===] [ ] [ ]    [===---] 01/03

                  BUILT AROUND YOUR SPACE (12-Col Bento)
   +-----------------------------------+  +----------------------------+
   | [7 cols] Custom Kitchens       ↗  |  | [5 cols] Trim & Doors   ↗  |
   +-----------------------------------+  +----------------------------+
   +----------------------------+  +-----------------------------------+
   | [5 cols] Mantels & Baths ↗ |  | [7 cols] Live-Edge & Commercial ↗ |
   +----------------------------+  +-----------------------------------+

+----------------------------------------------------------------------+
| [CLEAN LIGHT ARCHITECTURAL 4-STEP PROCESS CARD: bg-white rounded-22] |
|  Four steps from sketch to install.                                  |
|  [ Step 01 Layout ] [ Step 02 Design ] [ Step 03 Shop ] [ 04 Install]|
|  [ 4:3 Crossfading Photo + Pin ]  |  Hairline step deliverables list |
+----------------------------------------------------------------------+
+----------------------------------------------------------------------+
| [WESTERN KANSAS SERVICE AREA & BIG-BOX VS CUSTOM LEDGER CARD]        |
|  Interactive Region Strip (Hays · Catharine · Victoria · Russell ·   |
|  Salina · Great Bend · WaKeeney) + Big-Box vs KH Custom Craft Table  |
+----------------------------------------------------------------------+
[ Deep Timber Editorial Footer (#151B17) ]
```
### Inner Pages (All 4 Complete & Linked)
- `services.html`: Structured 8-service architectural showcase with wood species tags, real KH copy, and interactive category quick-jump rail.
- `gallery.html`: Editorial 12-column masonry & filterable archive of 18+ enhanced 4K projects with category counts and crisp high-res lightbox viewer.
- `about.html`: Catharine heritage story, authentic craftsman-at-work photography, KH's "No Shortcuts" commitment blocks, and Newsreader editorial pull-quote strip.
- `contact.html`: Sunlit split architectural inquiry card (left: direct call/text, Mon–Sat 8am–7pm hours, Western Kansas service map tags; right: clean interactive project quote form with copy-to-clipboard + mailto dispatch).

## 4. Verification & Critic Checklist
- Sticky 3-pillar scroll choreography advances smoothly on scroll AND click on desktop, with zero overlap or blank flicker, and switches to clean segmented tabs on mobile (`< 1024px`).
- Hero Focus Card cycles cleanly and cross-dissolves hero visuals smoothly (`prefers-reduced-motion` respected).
- Zero dark/light theme toggle; 100% consistent High Plains warm light architectural palette.
- Every route, dropdown, process tab, gallery filter, lightbox, and mobile sheet verified in Playwright across desktop & mobile.
