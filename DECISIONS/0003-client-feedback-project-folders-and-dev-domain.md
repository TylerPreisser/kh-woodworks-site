# ADR-0003: Client Feedback V7 — Multi-Photo Services Project Folders, Live-Edge Service Removal, Bright Desktop Video & Custom Dev Preview Domain

- **Status:** Accepted — 2026-12-26 (Client Review V7)
- **Amends:** `DECISIONS/0002-unified-flagship-brand-and-honesty-standard.md` (specifically the Services flat 24-build 1-to-1 card layout and live-edge table service cards; ADR-0001 no-theme-toggle and ADR-0002 authentic photography honesty standard remain binding)

## Context

Following client review of the unified flagship preview (`b3a1b3f` on `https://kh-woodworks.pages.dev/`), six concrete product updates and a dedicated dev preview link were requested:

1. **Mobile Home Hero Photography:** Replace the initial 5 mobile Home hero slides (which included older phone/mid-install snapshots and a commercial desk) with bright, finished, professionally-taken residential showcase builds, structured for easy drop-in replacement once additional studio photos arrive.
2. **Drop-Down Navigation Menu:** Remove the right-aligned `01`–`05` numbers from the mobile/tablet floating navigation tile (`#archMenu`) across all 5 pages.
3. **Desktop Home Hero Video Brightness:** Forensic pixel comparison confirmed `assets/hero-loop-mobile-1080.mp4` matched the original source video luminance, while three stacked dark CSS overlays (`.hero__scrim`, `.hero__ambient-fade`, and `.nav-veil::after`) reduced rendered luminance by ~35%. Lift those overlays from the upper/middle kitchen showcase window while maintaining WCAG AA contrast on white typography and controls.
4. **Services Page Ordinal Numbers:** Remove all `01`–`08` and `01 / 08` service ordinal numbers across Services category chips, spotlight headers, fallback sections, and mobile flip-card headers/counters.
5. **Multi-Photo Project Folders inside Services Tabs:** Upgrade `services.html` from flat single-photo service cards to individual multi-photo project folders (for example, `Warm White-Oak Kitchen` opening all verified angles of that single kitchen rather than a single flat photo), supporting both desktop inline folder browsing and mobile folder selection + 120fps folder-scoped swipe and Lightbox viewing.
6. **Remove Live-Edge Slabs as a Service (Keep Workshop Photo):** Remove every service offering, tag, copy reference, and table card promoting live-edge slabs or epoxy river tables across all 5 pages, showcase authentic non-live-edge solid-hardwood tables instead, and explicitly keep the workshop craftsmanship photo (`assets/showcase/craftsman-slab.webp`) on Home's Story chapter and Our Story with workshop-craftsmanship wording.
7. **Dedicated Dev Preview Subdomain:** Serve the review build at `https://kh-woodworks-dev.preissersolutions.com` alongside updating `https://kh-woodworks.pages.dev/`.

## Decision

1. **Structured Project Folder Catalog (`#serviceCatalogData`):** Extend `#serviceCatalogData` in `services.html` to model each service category as an ordered list of named projects (`{ id, title, subtitle, cover, coverSm, pos, photos: [...] }`) backed exclusively by lean local WebP files (`assets/showcase/projects/<slug>/` + reused `assets/showcase/*.webp`, zero third-party hotlinks). Multi-photo projects render as tactile architectural project folder cards opening a dedicated inline folder view and folder-scoped Lightbox; single-photo projects render cleanly without empty folder chrome.
2. **Bright Desktop Hero Video & Bright Mobile Residential Showcase:** Set `.nav-veil::after` opacity to `0` when unscrolled on desktop Home hero, clear `.hero__scrim` completely across `0%`–`60%` viewport height, slim `.hero__ambient-fade`, localize lower-left and lower-right contrast holds plus smoked button/control backings for WCAG AA across bright and dark frames, and apply a matched brightness/contrast lift (`brightness(1.22) contrast(1.04)`) to both `.hero__video` and `.hero__fallback` for zero-snap playback handoff. Mobile Home hero displays 5 bright, finished, portrait/square residential builds (`range-corner-wall.webp`, `range-pot-filler.webp`, `hidden-pantry.webp`, `oak-mantel-closeup.webp`, and `corner-floating-shelves.webp`) framed squarely above the floating hero card with zero overlap against the Home Triptych.
3. **Unnumbered Menu & Services Navigation:** Remove `.arch-menu__num` spans/styles across all 5 pages and remove all `01`–`08` / `01 / 08` service ordinals on `services.html` and `assets/app.js`, guarded in `scripts/ci-steps.sh`.
4. **Live-Edge Service Removal & Workshop Photo Preservation:** Retire `assets/showcase/live-edge-river-table*.webp`, remove every live-edge/slab copy, alt, meta, and catalog reference across all 5 pages, feature authentic non-live-edge solid-wood tables (`banquette-table.webp`, inlaid hardwood dining table, square timber dining table), and preserve `assets/showcase/craftsman-slab.webp` on `index.html` and `about.html`, guarded in `scripts/ci-steps.sh`.
5. **Custom Dev Preview Subdomain:** Publish via Cloudflare Pages custom domain `https://kh-woodworks-dev.preissersolutions.com` while keeping `https://kh-woodworks.pages.dev/` synchronized on the same verified SHA.

## Consequences

- Adding future project photos or folders requires only adding optimized WebP files under `assets/showcase/projects/<slug>/` and appending a folder entry in `#serviceCatalogData`.
- `scripts/ci-steps.sh` enforces zero menu numbers, zero Services ordinal numbers, zero live-edge service wording, zero external image hotlinks, and presence of `assets/showcase/craftsman-slab.webp` on `index.html` and `about.html`.
- ADR-0001 (no theme toggle) and ADR-0002 (original KH brand palette, authentic photography only, zero invented claims) remain binding.
