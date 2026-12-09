# ADR-0002: Unified Flagship Architecture, Brand Independence & Truthful Content Standard

- **Status:** Accepted — 2026-12-09 (Owner walkthrough review of Concepts 1, 2, and 3)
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
   - Floating frosted liquid-glass pill with photorealistic pale quarter-sawn oak grain texture (`assets/nav-wood-grain.webp`), real KH Woodworks logo, business-ready navigation with `Services` dropdown covering all 8 real offerings, direct `785-829-0504` phone link, and `Request a Quote` CTA.
3. **Architectural Experiential Rhythm:**
   - Full-viewport responsive cycling & slow-zooming architectural hero (`100svh` adapting cleanly across short laptop, ultrawide, tablet, and mobile viewports).
   - Warm editorial statement + edge-to-edge 3-column architectural triptych (`View All Work`) with scroll-reactive aperture reveal & subtle parallax.
   - "Built Around Your Space" asymmetric 7/5 + 5/7 photo bento grid.
   - Complete 8-offering "What We Build" showcase matching `khwoodworksco.com/my-products`.
   - Deep-charcoal "No Shortcuts · Completely Custom · Built to Last a Lifetime" editorial story chapter grounded exclusively in verified `khwoodworksco.com` copy.
   - Clean, direct Contact & Quote experience with no invented wizard steps.
4. **Strict Photographic & Copy Honesty (Exact Same-Angle Provenance Across All 25 Assets):**
   - **Zero invented rooms, shifted camera perspectives, or added cabinetry anywhere:** Dropped `custom-door-trim.webp` entirely and re-cleaned all retouched photographs strictly in their exact original aspect ratios, rooms, and camera angles:
     - `hickory-black-island.webp` (`864×1152`, exact original 3:4 framing & cabinets; removed only dangling range-hood electrical wires, ceiling smoke detector, and night window glare).
     - `green-island-kitchen.webp` (`864×1152`, exact original 3:4 framing & cabinets; removed only the white ceiling HVAC air vent and right-counter Keurig/pod clutter per owner request).
     - `commercial-reception.webp` (`1152×864`, exact original 4:3 angle & desk geometry; removed only the trash bin, floor mat/cord, red doormat, fire extinguisher, wall decal text, and parked truck outside).
     - `window-builtins.webp` (`1344×756`, exact original 16:9 crop stopping at cabinet base with no added floor or stone; removed only yellow Marvin window stickers and exposed drywall TV electrical box, neatly painted inner fireplace drywall white with subtle flame).
     - `live-edge-river-table.webp`, `dark-bath-vanity.webp`, `fireplace-mantel-white.webp`, `laundry-mudroom.webp`, `millwork-trim.webp`, `warm-oak-kitchen.webp`, `hidden-pantry.webp`, `pantry-pullout.webp` (same-angle, same-room conservative cleanup of distractions, wall tone, outlets, stickers, or countertop clutter).
   - **Untouched originals (13 photos):** `banquette-table.webp`, `craftsman-slab.webp`, `craftsman-sawdust.webp`, `drawer-storage.webp`, `espresso-kitchen.webp`, `farmhouse-kitchen.webp`, `honey-oak-vanity.webp`, `oak-mantel-closeup.webp`, `oak-range-hood.webp`, `sink-pullout.webp`, `spice-pullout.webp`, `walnut-bar-pantry.webp`, `wood-kitchen.webp`.
   - Every service, value claim, quote, phone number, email, operating hour, and service area must trace directly to `www.khwoodworksco.com` or owner-verified brand materials.
