# Plan — Concept 3: Architectural Atelier (Francl Architecture + J.H. Lynch + Apple-Translated Craft)

**Route:** `/concept-3/` (`index.html`, `work.html`, `craft.html`, `studio.html`, `inquire.html`)  
**Inspiration:**
- **Francl Architecture (`franclarchitecture.com`)**: Full-bleed edge-to-edge 100svh experiential hero where marquee architectural spaces swipe/crossfade seamlessly across the viewport, ultra-thin top segmented progress hairlines, calm mid-left project title + subtle room label, mid-right brass-underlined `EXPLORE PROJECT`, minimalist `= MENU` top-right opening an atmospheric architectural index overlay, and dotted-grid index trigger bottom-right.
- **J.H. Lynch (`jhlynch.com`)**: Disciplined, uncluttered pure-white editorial interlude below the hero — asymmetric 2-column heritage manifesto (accent pull statement left, concise prose right) directly above a crisp **3-column edge-to-edge project triptych** with hairline white gutters and a restrained framed button.
- **Apple — Creatively Translated for Custom Bespoke Craft**: Apple sells standardized hardware by making tolerances, materials, and internal engineering feel experiential and tactile. Translated to a custom Kansas woodworking shop (where no two rooms are identical SKUs), we turn **invisible cabinetmaking craft** into an Apple-caliber **fade-to-obsidian interactive material & joinery experience**:
  1. Smooth fade-into-obsidian (`#0B0B0D`) chapter transition (a curated light-to-dark gallery rhythm, NOT a user dark/light toggle!).
  2. Interactive **"Inside the Craft" Crossfade Loupe**: switching between KH's real interior joinery & storage engineering (`Dadoed Carcasses & Roll-Outs`, `Concealed Walk-In Pantries`, `Precision Mitered Millwork`, `Hand-Shaped Live-Edge Walnut`) with crossfade-through-black transitions and calm precision callouts.
  3. Interactive **Hardwood & Finish Swatch Explorer** (Apple color/finish dots translated to `White Oak`, `Black Walnut`, `Rustic Hickory`, `American Cherry`, `Hard Maple`, `Custom Painted Shaker`) showing real grain tone, finish notes, and matching KH Woodworks rooms!
  4. Guided **Project Brief Configurator** (3 quiet steps: Space -> Wood Direction -> Project Notes -> Instant structured brief / Call or Text) replacing intimidating wall-of-text forms.

**Owner Rulings Enforced:** ADR-0001 — NO dark/light mode toggle, completely redesigned minimalist architectural navbar, upgraded 4K showcase photography throughout.

## 1. Visual System & Design Tokens
- **Base Palette (5 named tokens — curated light gallery + obsidian material chapters):**
  - `--gallery: #FFFFFF` (pure gallery white architectural sections)
  - `--stone: #F5F4F0` (whisper-warm stone backing for secondary bands)
  - `--obsidian: #0B0B0D` (cinematic fade-to-black hero & Apple-craft material chapter ground)
  - `--ink: #111113` / `--ink-soft: #59595E` (razor-crisp gallery ink)
  - `--brass: #C8A26A` (understated oiled-brass / architectural gold hairline accent, echoing Francl's subtle gold underline)
- **Typography:**
  - Single architectural neo-grotesque family across all displays & UI: `Instrument Sans` + `Inter` (light 300 / regular 400 / medium 500 / semibold 600, ultra-clean tight tracking `-0.03em` on large headings, generous leading `1.65` on restrained prose). Zero gimmicky decorative serifs, zero generic SaaS cards.

## 2. Redesigned Navbar (Francl Simplicity + Seamless Scroll State, Zero Theme Toggle)
- Fixed `74px` edge-to-edge architectural bar. Over the dark hero: pure white crisp typography with zero box clutter. Once scrolled onto gallery white sections: subtle translucent white glass (`rgba(255,255,255,0.90)`, `backdrop-filter: blur(20px)`, `1px` hairline bottom border) with `#111113` ink.
- **Left:** Crisp architectural wordmark **`KH WOODWORKS`** + tiny refined hand-plane silhouette mark.
- **Center (on Hero):** Francl's iconic **5 ultra-thin segmented horizontal progress lines** (`2px` height) visibly filling over 6s per slide, clickable to jump immediately between all 5 marquee projects; when scrolled down past hero, fades smoothly into quiet centered links (`Work`, `Craft`, `Studio`, `Inquire`).
- **Right:** Minimal `Inquire` hairline link + **`= MENU`** button that opens a full-screen `#0B0B0D` architectural overlay with large calm navigation links, instant live room photo preview on hover, and Catharine studio hours/contact.

## 3. Page-by-Page Architecture & ASCII Wireframe
### Home (`index.html`)
```
[ KH WOODWORKS         ─── ═══ ─── ─── ───               Inquire   = MENU ]
+=========================================================================+
|  ACT I — FULL-VIEWPORT 100svh FRANCL SWIPING / CROSSFADING HERO         |
|  (5 4K showcase rooms sliding & crossfading smoothly with subtle drift) |
|                                                                         |
|  Spruce Island & Custom Millwork                        EXPLORE ROOM    |
|  KITCHEN CABINETRY · HAYS, KANSAS                       ────────────    |
|                                                                         |
|  [ < ] [ > ]                                                  ::: :::   |
+=========================================================================+

   ACT II — J.H. LYNCH RESTRAINED EDITORIAL MANIFESTO (#FFFFFF)
   Since 2020, every cabinet,       KH Woodworks builds custom cabinetry,
   mantel, and miter has been       millwork, and heirloom furniture from
   crafted without shortcuts.       our family shop in Catharine, Kansas...

   +----------------------+ +----------------------+ +----------------------+
   | 4K Kitchen Showcase  | | 4K Window Built-Ins  | | 4K River Table       |
   +----------------------+ +----------------------+ +----------------------+
                             [   VIEW ALL WORK   ]

   ═══════════════════ SMOOTH FADE INTO OBSIDIAN (#0B0B0D) ════════════════

   ACT III — APPLE-TRANSLATED "ANATOMY OF BESPOKE CRAFT" (#0B0B0D)
   Built where you cannot see it.
   [ 01 Joinery ]  [ 02 Hidden Storage ]  [ 03 Millwork ]  [ 04 Live-Edge ]
   +------------------------------------------+  Spec Callouts:
   |  Cinematic Crossfade-Through-Black       |  • Dadoed & glued carcasses
   |  4K Real Craft & Detail Photography      |  • Dovetail drawer boxes
   +------------------------------------------+  • Grade-A hardwood ply

   Hardwood & Finish Study (Apple-style tactile swatch dots)
   (o) White Oak  ( ) Black Walnut  ( ) Hickory  ( ) Cherry  ( ) Maple  ( ) Painted
   [ Live room photo + grain character + finish notes + ideal spaces ]

   ═══════════════════ FADE BACK TO GALLERY LIGHT (#F5F4F0) ═══════════════

   ACT IV — THE CATHARINE STUDIO & GUIDED PROJECT BRIEF
   [ Craftsman Slab Photo ]   Family Owned · Catharine, KS · Mon–Sat 8–7
   Guided 3-Step Interactive Scope Selector -> Instant Quote Brief / Call

[ Quiet Architectural Footer ]
```
### Inner Pages (All 4 Complete & Linked)
- `work.html`: Francl-style minimalist project index (sticky left vertical category index `ALL`, `KITCHENS`, `MILLWORK`, `BUILT-INS`, `BATHROOMS`, `MANTELS`, `COMMERCIAL`, `TABLES` + staggered editorial 2-column gallery with clean typography and full-screen darkroom lightbox viewer).
- `craft.html`: Deep-dive into KH Woodworks' real Big-Box vs. Custom construction standards, hardwood guide, and 4-step preparation guide — laid out with Apple-grade typographic stillness and precision visual proof.
- `studio.html`: Quiet portrait of the Catharine family shop, authentic workshop photography, Western Kansas coverage, and operating philosophy.
- `inquire.html`: Full interactive Apple-inspired 3-step Guided Project Scope Configurator (Room type chips -> Wood/finish aesthetic -> Timeline & notes -> live formatted brief with one-click email dispatch, copy brief, or call/text `785-829-0504`).

## 4. Verification & Critic Checklist
- Hero crossfade/swipe transitions smoothly via buttons, progress hairlines, keyboard arrows, AND touch swipe without jitter or flash (`prefers-reduced-motion` pauses auto-advance gracefully).
- Full-screen architectural menu opens/closes smoothly with Escape, click, and hover preview without scroll bleed.
- Light-to-obsidian chapter transitions maintain WCAG AA contrast on EVERY text label, swatch, and button.
- Zero dark/light theme toggle anywhere.
- Zero overflow across `1440px`, `1280px`, `768px`, and `390px`.
