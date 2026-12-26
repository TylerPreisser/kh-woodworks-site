# KH Woodworks — Client Feedback V7 Plan

- **Branch:** `feat/client-feedback-v7` (off `main` @ `b3a1b3f`)
- **ADR:** `DECISIONS/0003-client-feedback-project-folders-and-dev-domain.md`
- **Dev Preview URL:** `https://kh-woodworks-dev.preissersolutions.com` (and synced `https://kh-woodworks.pages.dev/`)

## Scope Summary

1. **Navigation Menu & Live-Edge Service Cleanup:**
   - Remove `01`–`05` numbers from `#archMenu` across all 5 pages and remove unused `.arch-menu__num` CSS.
   - Remove every live-edge slab service mention, tag, and river-table card across Home, Services, Gallery, and About; retire `assets/showcase/live-edge-river-table*.webp`; feature authentic non-live-edge solid-hardwood tables and synchronize all Gallery counts (26 builds).
   - Preserve `assets/showcase/craftsman-slab.webp` in Home's Story chapter and Our Story with workshop-craftsmanship wording.
2. **Home Hero Upgrade (Mobile Photos + Desktop Video Brightness):**
   - Replace the 5 mobile Home hero slides with bright, finished, professionally-taken KH Woodworks showcase photography; unclip `.hero__slide-pill` at 393px; upgrade Home Triptych/Bento/Offerings/Laundry to clean finished builds.
   - Lift stacked dark overlays from the desktop Home hero video (`0%`–`60%` clear showcase window, unscrolled `.nav-veil::after` opacity `0`, compact bottom-edge contrast protection, matched poster/video brightness lift) while preserving WCAG AA contrast across all frames.
3. **Services Unnumbered Experience & Multi-Photo Project Folders:**
   - Strip all `01`–`08` and `01 / 08` ordinal numbers from Services chips, kickers, titles, and mobile front/back cards and counters.
   - Upgrade Services to individual multi-photo project folders on desktop and mobile (8 service categories, 21 projects, 107 verified local WebP photos including 6 Kitchen project folders led by the 20-photo Warm White-Oak Kitchen), with dedicated inline folder galleries, folder-scoped Lightbox navigation, and 120fps mobile folder-scoped swipe.
4. **Verification & Custom Dev Preview Publish:**
   - Pass local Playwright visual + luminance + interaction verification (`1440x900`, `1728x1117`, `393x852`), visual critic and claim verifier passes, cloud `ci-local` gate, clean-checkout deploy to `https://kh-woodworks-dev.preissersolutions.com` and `https://kh-woodworks.pages.dev/`, and live real iOS Safari check.
