# ADR-0002: Unified Flagship Architecture, Brand Independence & Truthful Content Standard

- **Status:** Accepted — 2026-12-09 (Owner walkthrough reviews V1, V2, and V3 — Desktop Craft & Bespoke Mobile Overhaul)
- **Supersedes:** Concept-review multi-site hub layout (`concept-1/`, `concept-2/`, `concept-3/` preserved in git history at `1006a01`)

## Context

After walking through Concepts 1, 2, and 3 live on `kh-woodworks.pages.dev`, the owner ruled that:
1. Concept 1 copied Duffer Golf too closely (exact hex codes, exact fonts, exact stamp/tile language — unacceptable copyright/differentiation risk).
2. The detached plane icon + plain text did not represent KH Woodworks; their authentic hand-plane + slab-serif + ribbon logo must be restored cleanly.
3. Several sections across all three concepts invented specifications, workflows, or product palettes not stated on KH Woodworks' actual website (`www.khwoodworksco.com`):
   - Universal Big-Box vs. KH Custom dimensions/claims (not universally true; everything is custom).
   - Universal "100% solid wood" / "dovetail upper-tier drawers" claims (clients can choose plywood, painted, custom builds — total customizability is the true value).
   - Concept 2's invented "4 steps from sketch to install" and restricted 3-pillar taxonomy (KH offers 8+ categories).
   - Concept 3's darkroom joinery loupe, invented 6 wood palettes, and multi-step guided brief wizard.
4. Several AI-enhanced photos altered camera angles or moved real builds into invented rooms (especially the live-edge river table, dark bath vanity, white fireplace mantel, and laundry room), which compromises honesty.
5. Concept 2's yellow accents did not fit the brand.

## Decision

Consolidate the winning strengths from all three concepts into **one unified, original, world-class KH Woodworks flagship site** served directly at the root of `https://kh-woodworks.pages.dev/`:

1. **Original KH Woodworks Brand Identity:**
   - Warm architectural plaster (`#F9F8F5`), crisp gallery white (`#FFFFFF`), limestone stone (`#EFECE6`), kiln-dried charcoal (`#171614`), and oiled walnut (`#5C4433`). Zero Duffer Golf hex codes, zero yellow accents, zero dark/light theme toggle (ADR-0001 remains binding).
   - Typography: `Instrument Sans` display + `Inter` body (explicitly praised by owner).
   - Authentic remastered KH Woodworks full emblem restored in navbar and footer.
2. **Signature Hybrid Navbar:**
   - Floating frosted liquid-glass pill with photorealistic pale quarter-sawn oak grain texture (`assets/nav-wood-grain.webp`), real KH Woodworks logo, streamlined desktop navigation (`Services` dropdown covering all 8 real offerings, `Gallery`, `Our Story`), direct `785-829-0504` phone link, and `Request a Quote` CTA (duplicate `Contact` link removed per Walkthrough V2).
3. **Architectural Experiential Rhythm & Living Ambient Stage:**
   - Full-viewport responsive hero (`100vh` / `100dvh`, `max-height: none`) restoring the real muted KH Woodworks craftsmanship video loop (`assets/hero-loop-mobile-1080.mp4` 1080p on `>= 768px` desktop + fast `483 KB` `assets/hero-loop-720.mp4` on phones + instant WebP posters + `prefers-reduced-motion` static fallback), discreet bottom-left play/pause toggle, and architectural bottom-right scroll arrow (`↓`).
   - Continuous GPU-composited `#ambientStage` (fixed backdrop + 3 smooth radial `.ambient-orb` light clouds) that interpolates RGB canvas and orb tones smoothly on scroll across sections (`plaster` -> `walnut-mist` -> `gallery-light` -> seamless dusk dissolve into `kiln-dusk` for Story -> `twilight` behind the luminous floating Contact card -> deep kiln footer), eliminating hard section cut lines.
   - Warm concise editorial statement + edge-to-edge 3-column architectural triptych (`View All Work`) with scroll-reactive aperture reveal & subtle parallax.
   - "Built Around Your Space" asymmetric 7/5 + 5/7 photo bento grid (clean solo heading without right-column filler).
   - Complete 8-offering "What We Build" showcase matching `khwoodworksco.com/my-products`.
   - Deep-charcoal "Built right the first time." editorial story chapter pairing `craftsman-slab.webp` with `live-edge-river-table-sm.webp` inset, bold unquoted editorial statement (zero fake quotes or `<blockquote>`), and three verified commitment pillars.
   - Clean, direct Contact & Quote experience ("Talk Directly With Us") with verified operating hours kept strictly on `contact.html` and the footer.
   - Mobile-first thumb-zone quick action dock (`.mobile-dock`), single-row horizontal swipeable filter/jump rails, `>= 44px` touch targets, `16px+` form inputs, and accessible top mobile Lightbox navigation.
4. **Strict Photographic & Copy Honesty (Exact Same-Angle Provenance Across All 25 Assets):**
   - **Zero invented rooms, shifted camera perspectives, or added cabinetry anywhere:** Dropped `custom-door-trim.webp` entirely and re-cleaned every retouched photograph strictly in its exact original aspect ratio, room, and camera angle:
     - `hickory-black-island.webp` (`864×1152`, exact original 3:4 framing & cabinets; removed only dangling range-hood electrical wires, ceiling smoke detector, and night window glare).
     - `green-island-kitchen.webp` (`864×1152`, exact original 3:4 framing & cabinets; removed only the white ceiling HVAC air vent and right-counter Keurig/pod clutter per owner request).
     - `commercial-reception.webp` (`1152×864`, exact original 4:3 angle & desk geometry — verified real photo `#79` from `www.khwoodworksco.com/copy-of-kitchens-1`; removed only the trash bin, floor mat/cord, red doormat, fire extinguisher, wall decal text, and parked truck outside).
     - `window-builtins.webp` (`1344×756`, exact original 16:9 crop stopping at cabinet base with no added floor or stone; removed only yellow Marvin window stickers and exposed drywall TV electrical box, neatly painted inner fireplace drywall white with subtle flame).
     - `oak-mantel-closeup.webp` (`1024×1024`, exact 3/4 oblique angle from `ce69eaa:oak-mantel.webp`; cleaned plaster surround + warm natural flame).
     - `hidden-pantry.webp` (`1024×1024`, exact 1:1 framing from `ce69eaa:hidden-appliance-cabinet.webp`; tidied interior shelving cleanly).
     - `pantry-pullout.webp` (`1024×1024`, exact 1:1 framing from `ce69eaa:pantry-pullout-open.webp`; empty wood trays, clean left door edge).
     - `banquette-table.webp` (`864×1152`, exact 3/4 vertical framing from `ce69eaa:commercial-table.webp`; lifted shadows only, zero invented pillows or windows).
     - `live-edge-river-table.webp`, `dark-bath-vanity.webp`, `fireplace-mantel-white.webp`, `laundry-mudroom.webp`, `millwork-trim.webp`, `warm-oak-kitchen.webp` (same-angle, same-room conservative cleanup of distractions, wall tone, outlets, stickers, or countertop clutter).
   - **Untouched originals (11 photos):** `craftsman-slab.webp`, `craftsman-sawdust.webp`, `drawer-storage.webp`, `espresso-kitchen.webp`, `farmhouse-kitchen.webp`, `honey-oak-vanity.webp`, `oak-range-hood.webp`, `sink-pullout.webp`, `spice-pullout.webp`, `walnut-bar-pantry.webp`, `wood-kitchen.webp`.
   - Every service, value claim, phone number, email, operating hour, and service area traces directly to `www.khwoodworksco.com` or owner-verified brand materials. Zero invented quotation marks or `<blockquote>` attributions.
5. **Walkthrough V3 — Brand Icons, iMessage Preview, Zero-Glitch Navbar & Bespoke Mobile UX (`2026-12-09`):**
   - **Icon & Social Card Craft:** Replaced generic icon with custom KH hand-plane + serif monogram on solid warm kiln charcoal (`favicon.ico`, `assets/favicon.svg`, `assets/favicon-32.png`), opaque RGB `apple-touch-icon.png` / `icon-192.png` / `icon-512.png`, and opaque 1200×630 `assets/social-share.png` OpenGraph card so iMessage and social shares never render an invisible black-on-transparent mark. Clean brand-first `<title>` and `og:title` across all 5 pages.
   - **Desktop Polish & Zero-Jank Engineering:** Unified Triptych aperture/hover transition (`transform 0.62s`, independent CSS `scale` + `--py` desktop-only parallax); streamlined Services hover dropdown with zero subheaders; cross-faded dual light/dark `.nav-veil` (`::before`/`::after`) so top chrome never stays white over kiln-dusk scroll; scoped `--amb-*` CSS variables onto `.ambient-stage` (`contain: layout style paint`) to prevent full-DOM style recalc during scroll; isolated static `backdrop-filter` + `clip-path: inset(0 round 999px)` onto `.nav-shell__glass-fx` with GPU-opacity-only dual grain/sheen layers so iOS Safari never drops pill corners on dark↔light transitions.
   - **Bespoke Mobile Experience (`<= 767px`):** Locked mobile hero to `100svh` with concise mobile copy; replaced full-screen mobile menu takeover with floating liquid-glass drop-down tile animating from the navbar; varied mobile section compositions (Triptych horizontal scroll-snap peek carousel with swipe dots, asymmetric 2-col Bento mosaic without subheaders, 2-col compact What We Build catalog, Home & About overlapping diptych + 3-tab interactive pillar switcher, Services interactive 3D tap-to-flip showcase stage synced to filter chips/hash/swipe, Gallery editorial `1-wide + 2-up` mosaic, and above-the-fold compact Contact with inline tap-to-call pill and single-row swipeable project chips).
6. **Walkthrough V4 — 60/120fps Compositor-Only Ambient Engine, Real iOS Video/Safe-Areas, Dedicated Multi-Photo Services & AI Showcase Upgrades (`2026-12-09`):**
   - **Showcase Photo Upgrades (07 & 08):** Restructured `commercial-reception.webp` (`1152×864`) and `banquette-table.webp` (`1152×864`) via architectural showcase photography preserving the exact real KH Woodworks commercial reception desk and exact X-base table + built-in corner banquette with improved angle, daylighting, and clean framing.
   - **Grounded Architectural Tone:** Removed all "built with pride" / over-eager phrasing across all 5 pages (`Craftsmanship without shortcuts.`, `Crafted without shortcuts.`, `Let's plan your space.`, `Tell us about your space.`), guarded by `no-banned-tone-v4` in `scripts/ci-steps.sh`.
   - **Dedicated Multi-Photo Services Experience (`services.html`):** Clicking any service (from navbar dropdown, Home Bento/offerings, or rail) opens a focused service showcase showing that service's brief, options, AND every completed KH Woodworks build in that category with Lightbox zoom on desktop and a multi-photo thumbnail + swipe 3D flip stage on mobile, cleanly differentiating Services (room/category deep-dive) from Gallery (complete 24-build portfolio index).
   - **Zero-Jank 60/120fps Mobile & Real iOS Safari Fixes:** Replaced per-scroll `radial-gradient()` variable writes with 3 static pre-rasterized GPU layers (`.ambient-layer--plaster`, `--warm`, `--dusk`) cross-faded solely via `opacity` against cached section coordinates (`cacheGeometry()`); removed heavy `backdrop-filter` from scrolling mobile content cards; added `is-hero-page is-dark-canvas` + `data-ambient="kiln-dusk"` on the Home hero so iOS Safari top/bottom safe-area bars tint seamlessly `#161412` and dissolve cleanly into warm plaster without a hard cutoff; fixed mobile hero video autoplay with direct static `src="assets/hero-loop-720.mp4"` + `preload="auto"` + `loadeddata`/`canplay`/first-gesture wake; fixed first-tap mobile Menu button WebKit 3D hit-testing (`z-index: -1` on `.nav-shell__glass-fx`, `translateZ(0)` on `.nav-actions`, `touch-action: manipulation`, child `pointer-events: none`), enlarged the drop-down tile, and compacted lower-homepage mobile Story/Closing CTA/2-col Footer.
