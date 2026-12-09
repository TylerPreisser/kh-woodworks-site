# KH Woodworks — Website Concept Review Studio & Site Repo

Static HTML5/CSS3/vanilla-JS website repository for **KH Woodworks** (custom cabinetry, architectural millwork, built-ins, fireplace mantels, commercial spaces, and heirloom tables — Catharine & Hays, Kansas).

- **GitHub:** `TylerPreisser/kh-woodworks-site` (public — never commit secrets, PII, invoices, or `graphify-out/`)
- **Live Cloudflare Pages URL:** `https://kh-woodworks.pages.dev/` (project `kh-woodworks`)
- **Deploy path:** `_workspace/tools/deploy.sh` (`scripts/deploy-from-clean-checkout.sh`) — never GitHub Actions
- **CI gate:** `_workspace/tools/ci-local/run.sh` (`scripts/ci-steps.sh`)

## Architecture

Root serves the **Concept Review & Demo Studio Hub** (`index.html`) linking three complete, independent 5-page website directions plus an interactive 10-photo Before/After Showcase Photo Lab (`assets/hub.css`, `assets/hub.js`) and a collapsible corner switcher (`assets/concept-switcher.js`; hidden persistently across page clicks with `?demo=1`):

1. **`concept-1/` — The Workshop Tile System (Duffer Golf Direction):** Crisp `#FFFFFF` / `#F4F4F1` canvas, `#1B4332` deep workshop forest accents, Barlow Condensed + Inter, floating liquid-glass pill navbar with wood-grain canvas texture, rotated Catharine shop seal, interactive Big-Box vs. KH Custom SVG joinery toggle, horizontal "Real Kansas Homes" snap strip, and spec ledger.
   - Plan: `plans/CONCEPT-1-DUFFER-GOLF.md`
2. **`concept-2/` — High Plains Editorial (Kansas Ringneck Classic Direction):** Warm `#F6F4EE` limestone canvas, `#151B17` deep timber + `#C68B2C` burnished brass, Archivo + Plus Jakarta Sans, sculpted frosted-glass navbar with Craft & Spaces dropdown, framed hero tile with animated Focus Card, sticky scroll-choreographed 3-pillar craft story, asymmetric 7/5 bento, 4-step process selector, and Western Kansas service area pills.
   - Plan: `plans/CONCEPT-2-KANSAS-CLASSIC.md`
3. **`concept-3/` — Architectural Atelier (Francl Architecture · J.H. Lynch · Apple Craft):** Gallery `#FFFFFF`, architectural stone `#F5F4F0`, obsidian `#0B0B0D`, oiled brass `#C8A26A`, Instrument Sans + Inter, 100vh swiping/crossfading Francl hero with top progress hairlines, adaptive obsidian navbar over dark chapters, full-screen `= MENU` overlay, J.H. Lynch editorial triptych, Apple-translated Joinery Loupe + 6-wood Finish Explorer, and guided 3-step Project Brief.
   - Plan: `plans/CONCEPT-3-ARCHITECTURAL-APPLE.md`

## Architectural Rulings (Non-Negotiable)

- **ADR-0001 (`DECISIONS/0001-design-direction-and-no-theme-toggle.md`):** Zero dark/light theme toggles anywhere across the Hub or Concepts 1–3. Each concept commits to one intentional visual palette. Enforced by `scripts/ci-steps.sh`.
- **Showcase Photography (`assets/showcase/`):** 24 KH Woodworks portfolio images (17 AI-enhanced showcase photos — combining same-angle photo cleanups and portrait-to-widescreen/room-staged visualizations of real KH builds — plus 7 untouched shop/project originals, all web-optimized as WebP with `-sm.webp` variants) and 10 `assets/showcase/before/` originals for the Photo Lab.
- **Verified Business Facts Only (Never Invent Testimonials, Pricing, or Street Addresses):**
  - Family Owned, Est. 2020 · Catharine, KS
  - Service Area: Hays, Ellis County, Victoria, Russell, Salina, Great Bend, WaKeeney & Western Kansas
  - Phone (Call or Text): `785-829-0504` | Email: `khwoodworksco@gmail.com`
  - Hours: Mon–Saturday 8:00 am – 7:00 pm | Sunday Closed (outside hours, reply next workday)
  - Social: `@kh_woodworks_co` (Instagram), `KH Woodworks Co.` (Facebook)

## Verification & Release

- Run `scripts/ci-steps.sh` via `ci-local` on the exact commit SHA pushed to `origin/main`.
- Stage/deploy only public web files (`index.html`, `404.html`, `robots.txt`, `sitemap.xml`, `site.webmanifest`, `favicon.ico`, `assets/`, `concept-1/`, `concept-2/`, `concept-3/`) via `_workspace/tools/deploy.sh` — `CLAUDE.md`, `DECISIONS/`, `plans/`, and `scripts/` must return HTTP 404 on live Pages.
