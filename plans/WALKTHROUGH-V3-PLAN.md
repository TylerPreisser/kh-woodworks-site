# KH Woodworks — Walkthrough V3 Master Plan (Desktop Polish + Bespoke Mobile Overhaul)

- **Date:** 2026-12-09
- **Baseline:** `main` @ `83eb262` (live on `https://kh-woodworks.pages.dev/`)
- **Source:** Owner's desktop + real-iPhone walkthrough of the live unified flagship build.

## 1. Forensic Verification Summary
- **`live-edge-river-table.webp` provenance:** Confirmed 100% real KH Woodworks build directly from `https://www.khwoodworksco.com/projects-7-3` (Tables) and `/copy-of-kitchens-1` (Commercial Spaces). Table geometry, walnut slabs, twin epoxy rivers, and curved steel base are completely untouched; only 3 electrical wall outlets were removed.
- **Triptych hover jerk:** `html.js-ready [data-aperture]` (`styles.css:1249`) overrode `.triptych__item`'s `transition`, leaving `transform` at `0ms` instant snap, while inline JS parallax (`app.js:398`) overrode CSS hover zoom.
- **Gallery white top bar in brown dusk:** `body[data-nav-mode="light"] .nav-veil` (`styles.css:397`) lacked `:not(.is-on-dark)`, keeping a bright cream veil pinned over dark ambient dusk on inner pages.
- **iPhone navbar transition glitch & square corners:** Animating `mix-blend-mode` + `filter` inside a `backdrop-filter` pill drops WebKit's rounded-corner clip mask mid-transition.
- **iPhone hero scroll jerk / sticking:** `100dvh` on mobile resizes `.hero` mid-swipe as Safari's URL bar collapses, while writing `--amb-*` onto `document.documentElement` triggers full-document style recalculation every scroll frame.
- **Favicon & iMessage preview:** `favicon-32.png` crammed the 4-line full logo into 32×32 (blurry smudge), `favicon.svg` was plain Georgia "KH", `og:image` used `.webp` without PNG dimensions/type and was absent on inner pages, and `<title>` strings were verbose SEO strings.

## 2. Preserved Wins (Owner Explicitly Liked)
- Wood-grain frosted liquid-glass top navbar (keep aesthetic, make dark→light transition glitch-free with zero square corners).
- Warm architectural plaster + walnut + kiln-dusk theme & ambient experience.
- Desktop "Our Story" composition & three-pillar values foundation.
- Gallery click/swipe lightbox viewing flow.

## 3. Master Punch List (`V3-01` – `V3-16`)

| ID | Area | Change & Acceptance Criteria |
|---|---|---|
| `V3-01` | Favicon | Replace blurry `favicon-32.png` & plain `favicon.svg` with an iconic, crisp **KH Woodworks hand-plane emblem** on solid warm kiln charcoal (`#1C1916`, rounded architectural tile) across `favicon.svg`, `favicon.ico`, `favicon-32.png`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` (opaque, zero transparency). |
| `V3-02` | iMessage / OG Preview | Generate solid-background 1200×630 PNG `assets/social-share.png` (real white-oak kitchen + crisp white KH emblem on rich dark vignette, zero transparent background). Wire `og:image`, `og:image:width`, `og:image:height`, `og:image:type`, `og:site_name`, `twitter:card` on ALL 5 HTML pages. |
| `V3-03` | Page Titles | Clean brand titles: Home `KH Woodworks — Custom Cabinetry & Woodworking`, inner pages `<Page> — KH Woodworks`. |
| `V3-04` | Hero Headline & Copy | Broader honest scope: `Custom woodwork built around your space.` + concise sub (`Cabinets, millwork, and furniture built right the first time — from your plans or our custom design.`), ultra-compact 1-line kicker (`Hays & Midwest Kansas · Est. 2020`) and crisp short mobile sub. |
| `V3-05` | Triptych Hover Motion | Combine `clip-path`, `transform`, and `box-shadow` transitions (`0.6s cubic-bezier(0.16,1,0.3,1)`). Separate desktop parallax into CSS var `--py` so hover lift and inner image zoom glide smoothly with zero jerk. |
| `V3-06` | Services Dropdown | Remove all `<span class="nav-dropdown__sub">` subheaders across all 5 HTML pages; tighten into clean 2-column architectural service list (`Kitchen Cabinets`, `Millwork & Trim`, etc.). |
| `V3-07` | Ambient Top Veil | Fix `body[data-nav-mode="light"]:not(.is-on-dark) .nav-veil` and match dark ambient veil smoothly when `body.is-on-dark` so Gallery/Services/About never keep a white bar at the top in brown dusk. |
| `V3-08` | Values & Story Craft Copy | Elevate Story chapter (Home Act V & `about.html`) so KH Woodworks' commitment to quality, patience over shortcuts, customer peace of mind, and family integrity translate directly into the woodwork itself. |
| `V3-09` | Welcoming Contact Copy | Rewrite `contact.html` & Closing CTA with warm, genuinely welcoming tone (*"We'd love to hear about your project. Please reach out anytime — we'd love the opportunity to help bring your space to life."*). |
| `V3-10` | Glitch-Free Mobile Navbar | Move `backdrop-filter`, `background`, and `clip-path: inset(0 round 999px)` onto `.nav-shell__glass-fx`; cross-fade two static grain layers (`--light` & `--dark`) via GPU opacity only — zero `mix-blend-mode`/`filter` switching, zero square corners. |
| `V3-11` | Drop-Down Floating Tile Menu | Replace full-screen mobile menu takeover with an animated floating frosted-glass tile card that unfurls cleanly directly below `.nav-shell`, matching current dark/light navbar theme, with backdrop click-to-dismiss. |
| `V3-12` | Butter-Smooth Mobile Scroll | Lock mobile hero to `100svh` (never `100dvh` mid-swipe resize), scope all `--amb-*` writes to `.ambient-stage` instead of `document.documentElement`, and disable scroll parallax on coarse-pointer touch screens. |
| `V3-13` | Mobile Copy Pruning | Ruthlessly trim verbose paragraphs & top subheaders on mobile across all 5 pages (`<= 767px`) so photography and primary actions breathe immediately. |
| `V3-14` | Varied Bespoke Mobile Layouts | Replace monotonous stacked tiles on mobile Home with 5 distinct rhythms: (1) `100svh` video hero, (2) horizontal peek-swipe Triptych carousel (`82vw` + dots), (3) true architectural Bento mosaic (`wide / 2-up square / wide`), (4) compact 2-column What We Build visual index, (5) interactive dark Story chapter with overlapping workshop visual + swipeable/tappable 3-value pillar tabs (`01` / `02` / `03`). Gallery mobile uses editorial `1-wide + 2-up` rhythm. |
| `V3-15` | Mobile Services 3D Flip Stage | On mobile (`<= 767px`), keep header super lean, filter rail right up top, and display ONE focal 3D tap-to-flip showcase card matching the selected service (front: real build photo + title + `Tap for details ↻`; back: 3D `rotateY(180deg)` flip revealing full details, wood/option tags, `Inquire` + `See Photos` CTAs, plus left/right swipe & `01 / 08` nav). |
| `V3-16` | Above-the-Fold Mobile Contact | Compact Contact header + single-row swipeable project-category chips + compact helper text so the inquiry form (`Name`, `Email`, chips) is immediately visible above the fold on `390×844` and `375×667` phones. |

## 4. Verification Gates
1. Multi-pass Playwright visual & interaction audit across desktop (`1920×1440`, `1440×900`, `1280×680`) and 6 mobile/tablet viewports (`360×780`, `375×667`, `390×844`, `430×932`, `768×1024`, `844×390`) — testing hover glide transitions, Services 3D card flip + filter switching, drop-down tile menu animation, Triptych swipe strip, Story pillar tabs, Contact above-the-fold visibility, and zero console/image/overflow/touch-target defects.
2. Opposite-model adversarial review via `claude-review` (`build-adversary`).
3. `ci-local` gate green, fast-forward merge to `main`, Cloudflare Pages deploy, live production Playwright check, AND real headless iOS Safari (`iPhone 17 Pro` iOS 26.2 + `iPad Pro 11-inch` iOS 27.2) proof on the MacBook via `ios-safari-check/run.sh`.
