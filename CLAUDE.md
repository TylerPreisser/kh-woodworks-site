# KH Woodworks — Unified Flagship Website

Static HTML5/CSS3/vanilla-JS website for **KH Woodworks** (custom cabinetry, architectural millwork, bathroom vanities, built-in furniture, laundry/mudrooms, fireplace mantels, commercial spaces, and custom tables — Catharine & Hays, Kansas).

- **GitHub:** `TylerPreisser/kh-woodworks-site` (public — never commit secrets, PII, invoices, or `graphify-out/`)
- **Live Cloudflare Pages URL:** `https://kh-woodworks.pages.dev/` (project `kh-woodworks`)
- **Deploy path:** `_workspace/tools/deploy.sh` (`scripts/deploy-from-clean-checkout.sh`) — never GitHub Actions
- **CI gate:** `_workspace/tools/ci-local/run.sh` (`scripts/ci-steps.sh`)

## Architecture

5 cohesive root pages (`index.html`, `services.html`, `gallery.html`, `about.html`, `contact.html`) powered by `assets/styles.css` and `assets/app.js`:

- **Original KH Woodworks Brand System (ADR-0002):** Warm architectural plaster (`#F9F8F5`), limestone (`#EFECE6`), kiln-dried charcoal (`#171614`), and oiled walnut (`#5C4433`) with `Instrument Sans` + `Inter`. Zero Duffer Golf tokens/fonts, zero yellow accents, zero dark/light theme toggle (ADR-0001).
- **Signature Navbar:** Floating frosted liquid-glass pill fused with photorealistic quarter-sawn oak macro grain (`assets/nav-wood-grain.webp`), remastered authentic KH Woodworks full emblem (`assets/kh-logo-dark.webp` / `kh-logo-light.webp` + compact mobile lockup), `Services` dropdown covering all 8 real offerings, direct `785-829-0504` link, and `Request a Quote` CTA.
- **Experiential Architectural Home (`index.html`):** Full-viewport adaptive cycling & zooming hero -> warm editorial manifesto + edge-to-edge 3-column architectural triptych (`View All Work`) -> asymmetric 7/5 + 5/7 "Built Around Your Space" bento -> complete 8-offering "What We Build" grid -> warm deep-charcoal "No Shortcuts / Built to Last a Lifetime" workshop story -> direct contact invitation.
- **Plan & ADRs:** `plans/UNIFIED-FLAGSHIP-PLAN.md`, `DECISIONS/0001-design-direction-and-no-theme-toggle.md`, `DECISIONS/0002-unified-flagship-brand-and-honesty-standard.md`.

## Strict Honesty & Grounding Rules

- **Verified Business Facts Only (`www.khwoodworksco.com`):** Never invent universal construction specs, fake step-by-step processes, fake wood palettes, fake pricing, or testimonials.
  - Family owned, Est. 2020 · Catharine, KS
  - Service Area: Hays, Ellis County, Salina, Great Bend, WaKeeney & midwest Kansas
  - Call or Text: `785-829-0504` | Email: `khwoodworksco@gmail.com`
  - Hours: Mon–Saturday 8:00 am – 7:00 pm | Sunday Closed (outside hours, reply next business day)
  - Social: `@kh_woodworks_co` (Instagram), `KH Woodworks Co.` (Facebook)
- **Honest Showcase Photography (`assets/showcase/`):** 25 real KH Woodworks portfolio images — never alter the woodwork or furniture itself. Untouched originals and conservative same-room cleanups for 23 builds, plus owner-authorized Walkthrough V4 architectural staging/angle/lighting upgrades specifically on 07 (`commercial-reception.webp`) and 08 (`banquette-table.webp`) while keeping KH's exact reception desk and X-base table + corner banquette geometry intact.

## Verification & Release

- Run `scripts/ci-steps.sh` via `ci-local` on the exact commit SHA pushed to `origin/main`.
- Stage/deploy only public web files (`index.html`, `services.html`, `gallery.html`, `about.html`, `contact.html`, `404.html`, `robots.txt`, `sitemap.xml`, `site.webmanifest`, `favicon.ico`, `assets/`) via `_workspace/tools/deploy.sh` — `CLAUDE.md`, `DECISIONS/`, `plans/`, and `scripts/` must return HTTP 404 on live Pages.
