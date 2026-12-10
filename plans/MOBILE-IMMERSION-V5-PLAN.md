# KH Woodworks — Mobile Immersion V5 Plan

**Date:** 2026-12-09
**Branch:** `feat/mobile-v5-immersive-carousel-and-seamless-chrome` (off `main` @ `7575df6`)

## Empirical iOS 26.2 Safari Findings (Real iPhone 17 Pro Probe)
Before writing any code, we ran a 4-variant empirical test (`a.html`–`d.html`) directly on real headless **iPhone 17 Pro (iOS 26.2 Safari)**:
- **`chtml` (`position: fixed` full-bleed):** Clipped to `100svh` by iOS 26.2 Safari — solid bars at both top and bottom.
- **`ahtml` / `bhtml` (`height: 100lvh` in document flow, no `theme-color`):** Bottom Liquid Glass Safari bar (`< | host | ...`) became **100% transparent** with bright kitchen photography refracting directly behind it, while the top `62pt` Dynamic Island zone stayed solid at `scrollY === 0`.
- **`dhtml` (no `theme-color` + initial `window.scrollTo(0, 80)` runway):** **BOTH top Dynamic Island status bar (`y = 0..62pt`) AND bottom Liquid Glass toolbar rendered transparently over the actual bright kitchen photograph** — proving how native iOS 26.2 Safari composites live imagery behind both browser chrome bars.

## Architecture (3 Pillars)

### 1. Fully Immersive Transparent iPhone Browser Bars
- Remove `<meta name="theme-color">` across all 5 HTML pages so Safari 26 Liquid Glass never forces a solid color cap.
- Disable `.nav-veil` and `.mobile-dock` on mobile (`<= 767px`) and move `.ambient-layer--plaster` warm radial glows below the top edge so zero `position: fixed` element triggers WebKit's top/bottom Liquid Glass edge-tint sampler or overlaps Safari's floating bottom toolbar.
- Hide inactive fixed overlays (`visibility: hidden` on `.arch-menu-backdrop:not(.is-open)`).
- Mobile Home hero uses `height: calc(100lvh + 220px)` with a `72px` top photo bleed runway: on initial mobile load (`<= 767px`, no hash, `scrollY === 0`), an instant zero-jump `window.scrollTo(0, 72)` positions the bright sunlit photograph cleanly behind the entire `62pt` top Dynamic Island bar AND continuously behind the bottom Liquid Glass Safari toolbar simultaneously.

### 2. Mobile-Specific Bright Rotating Photo Hero Carousel (`<= 767px`)
- Desktop (`>= 768px`) keeps its dark cinematic video hero (`hero-loop-mobile-1080.mp4`), pause control, scroll cue, and smoked glass navbar 100% intact.
- Mobile (`<= 767px`) never downloads or decodes `<video>` (`src` only attached when `innerWidth >= 768`), instead rendering `.hero-carousel` featuring 5 bright, sunlit, real KH Woodworks showcase photographs:
  1. `assets/showcase/green-island-kitchen.webp` — *Painted Island Kitchen · Kitchens*
  2. `assets/showcase/hickory-black-island.webp` — *Knotty Hickory & Black Island · Kitchens*
  3. `assets/showcase/laundry-mudroom.webp` — *Custom Laundry & Shelving · Laundry & Mudrooms*
  4. `assets/showcase/warm-oak-kitchen.webp` — *Warm White-Oak Kitchen · Kitchens*
  5. `assets/showcase/commercial-reception.webp` — *Commercial Reception Desk · Commercial*
- Smooth `1.15s` GPU opacity cross-fade + gentle subtle zoom drift (`scale(1.06) -> scale(1)`), 5.4s cadence, horizontal thumb swipe left/right, and tappable 5-segment progress indicator + caption pill.
- Upper ~60% of the screen stays 100% open, bright, and unobscured; lower editorial messaging & CTAs float in a refined warm-alabaster frosted glass card (`rgba(249, 246, 240, 0.80)`, `backdrop-filter: blur(22px)`) hovering above Safari's bottom bar while bright photography continues visibly behind Safari's translucent Liquid Glass pill.

### 3. Seamless, Continuous Section Transitions on Mobile
- Eliminate the mobile dark-to-light cliff completely: mobile hero runs in the sunlit light plaster family (`plaster`, light wood-grain liquid-glass navbar from top to bottom of Acts I–IV, zero `is-dark-canvas` black root background on mobile hero).
- Below the initial fold (`bottom: 0; height: 152px` of the hero), `.hero__mobile-dissolve` gently feathers the bright photography into exact `#F6F2EB` warm plaster via a 6-stop cubic light-mist gradient so `"Servicing Midwest Kansas — Custom craftsmanship built to last a lifetime."` emerges seamlessly with zero dark-to-light cut or navbar snap.
- Acts II -> III -> IV glide smoothly through warm plaster and soft walnut mist before warming intentionally into the deep-charcoal workshop Story & Closing CTA at the end of the page.

## Verification Plan
1. Local Playwright multi-viewport verification (`1440×900`, `768×1024`, `430×932`, `390×844`, `375×667`, `360×780`, `844×390`) confirming desktop video intact, mobile 5-photo carousel auto-rotation + swipe + zero video request, seamless Hero->Manifesto light transition, zero console/page errors, zero overflow.
2. Visual pixel inspection across multiple mobile scroll positions (`y=72`, `y=450`, `y=850`, `y=1200`, Story, Footer) plus desktop Hero.
3. Opposite-model `claude-review` (`build-adversary`).
4. `ci-local --full`, fast-forward merge to `main`, live Cloudflare Pages deploy.
5. **Real iPhone 17 Pro (iOS 26.2 Safari) + iPad Pro 11-inch (iOS 27.2 Safari) verification** using a custom scroll-and-carousel driver capturing: initial hero (`t=4s`), rotated hero slide (`t=10s`), Hero→Manifesto mid-scroll transition (`y=520`), Manifesto/Triptych (`y=920`), plus `/services`, `/gallery`, `/about`, `/contact` — inspecting every frame visually!
