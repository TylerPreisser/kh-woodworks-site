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
4. **Strict Photographic & Copy Honesty (Exact Image Provenance):**
   - **Never invent rooms, angles, or altered furniture:** Dropped `custom-door-trim.webp` entirely and re-cleaned `live-edge-river-table.webp`, `dark-bath-vanity.webp`, `fireplace-mantel-white.webp`, and `laundry-mudroom.webp` strictly in their exact original rooms and camera angles (removing only wall outlets, soap bottles, toy basket, appliance stickers, and drywall dust).
   - **Same-room jobsite & clutter cleanup (same angle & woodwork verbatim):** `millwork-trim.webp` (wall paint neutralized per owner request), `warm-oak-kitchen.webp`, `window-builtins.webp` (Marvin window factory stickers, exposed TV outlet, and unfinished HardieBacker cleaned in original 16:9 frame), `commercial-reception.webp` (exact original desk and brick lobby cleaned of trash bin, red floor mat, fire extinguisher, wall text, and parked truck), `hidden-pantry.webp`, `pantry-pullout.webp`.
   - **Owner-approved widescreen edge-extension of portrait kitchen photos:** `hickory-black-island.webp` (dangling hood wiring and smoke detector removed) and `green-island-kitchen.webp` (ceiling HVAC vent and counter clutter removed per owner request) preserve 100% of KH Woodworks' real cabinets, island, finishes, walls, and flooring while gently extending peripheral frame edges to 16:9 for full-viewport hero and landscape showcase framing.
   - **Untouched originals:** `banquette-table.webp`, `craftsman-slab.webp`, `craftsman-sawdust.webp`, `drawer-storage.webp`, `espresso-kitchen.webp`, `farmhouse-kitchen.webp`, `honey-oak-vanity.webp`, `oak-mantel-closeup.webp`, `oak-range-hood.webp`, `sink-pullout.webp`, `spice-pullout.webp`, `walnut-bar-pantry.webp`, `wood-kitchen.webp`.
   - Every service, value claim, quote, phone number, email, operating hour, and service area must trace directly to `www.khwoodworksco.com` or owner-verified brand materials.
