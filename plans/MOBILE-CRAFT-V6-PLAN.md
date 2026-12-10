# KH Woodworks — Mobile Craft V6 Plan (Gesture Carousel, True Seamless Flow & iOS Chrome)

**Date:** 2026-12-09
**Branch:** `feat/mobile-v6-gesture-carousel-and-seamless-flow` (off `main` @ `6158787`)

## Forensic Root-Cause Findings

### 1. Why Reference Screenshots 1, 2 & 3 Showed Horizontal Cutoffs & Bottom Cream Strip
- On iOS 26.2 Safari, `position: fixed` elements (even with `top: -140px; bottom: -140px`) are strictly clipped by WebKit to the small viewport rectangle (`y = 62pt..774pt`).
- `.ambient-stage { position: fixed; }` painted warm tan / walnut / dusk layers strictly inside that `62pt..774pt` box, leaving `html`/`body` (`#F6F2EB` cream) exposed in `y = 0..62pt` (washed-out lighter top status-bar rectangle with hard edge — Screenshot 2 & 3 top) and in `y = 774..874pt` (abrupt horizontal break beneath the featured work carousel in Screenshot 1, and glaring light cream strip beneath the darker service cards in Screenshot 3).
- **Root Fix:** Remove `position: fixed` `.ambient-stage` completely on mobile (`<= 767px`) across all 5 pages and replace it with an unbroken, multi-stop **document-flow architectural canvas** painted directly across `<main>` / sections / `<footer>`. Because document-flow elements are never clipped at `y = 62pt` or `y = 774pt`, actual website backgrounds and imagery flow continuously behind both the top Dynamic Island status bar and the bottom Liquid Glass Safari toolbar (expanded and collapsed) with zero horizontal cutoffs or artificial bands.

### 2. Premium Gesture-Driven Depth-Parallax Mobile Hero Carousel
- Replace discrete `touchend` opacity swaps with a custom 120fps `requestAnimationFrame` **Architectural Depth-Parallax Curtain** engine (`assets/app.js` + `assets/styles.css`):
  - **Real-time 1:1 finger tracking:** Horizontal direction lock (`|dx| > |dy| * 1.1`, non-passive `touchmove`) tracks the user's finger frame-for-frame while cleanly yielding vertical drags to native Safari scrolling.
  - **Depth & Layering Choreography:** Incoming slide glides across on `z-index: 3` with an inner counter-parallax (`28%` slower than frame edge) + gentle scale settle (`1.10 -> 1.0`) and a soft dimensional edge shadow; outgoing slide recedes behind on `z-index: 2` (`22%` depth parallax, `scale(1 -> 0.945)`, soft `32%` dimming veil).
  - **Velocity-Aware Critically-Damped Spring Physics:** 6-sample touch velocity ring buffer feeds a critically-damped spring integrator (`k = 280, c = 33.5`) on release so quick flicks glide briskly and slow drags settle smoothly — plus mid-flight interruption (catching a moving slide reverses or accelerates cleanly with zero snap), `IntersectionObserver` 0 Hz off-screen sleep, and compositor-only idle ticks.
  - **Unified Auto-Cycle & Manual Hand-Off:** Auto-advance (`5.4s`) drives the exact same depth-parallax transition curve (`1.15s` quintic ease-in-out) with a single rAF progress bar synced 1:1 with the timer and WCAG 2.2.2 Pause/Play control.
  - **Desktop (`>= 768px`):** Keeps the dark cinematic video hero 100% intact.

### 3. Site-Wide Continuous Transitions (All 5 Pages on Mobile)
- `index.html`: Bright hero -> `160px` sunlit plaster dissolve -> Manifesto/Triptych (`#F6F2EB -> #F2ECE2`) -> Bento (`#F2ECE2 -> #EAE0D2 -> #F1EAE0`) -> Offerings (`#F1EAE0 -> #F4EFE7` smoothly deepening over its lower `340px` through roasted walnut `#D8CBB8 -> #8F7D6C -> #453B33 -> #1A1714`) -> Story (`#1A1714` with centered workshop glow) -> Closing CTA (`#1A1714 -> #161412`) -> Footer (`#161412`).
- `services.html`, `gallery.html`, `about.html`, `contact.html`: Continuous sunlit plaster document-flow canvas (`#F6F2EB -> #EFE7DC -> #F4EFE7`) with a silky `180px` warm-walnut-to-charcoal bridge into the dark footer (`#161412`).
- Mobile navbar dark-glass switch & `html.is-dark-canvas` trigger precisely when the dark section crosses `sy + 60` (never premature).

## Validation
1. Local Playwright gesture & scroll-continuity suite: real-time mid-drag parallax assertions (`transform` of incoming & outgoing slides during drag), velocity flick vs cancel bounce, seamless auto-cycle handoff, zero horizontal background discontinuities across all scroll stops on all 5 pages.
2. Real **iPhone 17 Pro (iOS 26.2 Safari)** preview & live verification covering: initial load, mid-swipe/mid-transition depth parallax, slow & rapid scrolling across Manifesto/Triptych, Bento, lower Offerings→Story, expanded & collapsed Safari controls, and all 5 routes + `iPad Pro 11-inch`.
3. Opposite-model `claude-review` (`build-adversary`), `ci-local` gate, fast-forward merge, Cloudflare Pages live deploy, and final live real iPhone + iPad Safari proof.
