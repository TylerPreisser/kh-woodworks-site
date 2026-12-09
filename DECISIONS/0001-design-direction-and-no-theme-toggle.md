# ADR-0001: Remove dark/light mode toggle, redesign navbar, enhance portfolio photos, and build 3 polished review concepts on Cloudflare Pages
Status: Accepted — 2026-12-09 (conversation) — Owner: Tyler Preisser
Supersedes / Superseded by: —

## Context
- Prior to 2026-12-09 (`ce69eaa`), `kh-woodworks-site` shipped a single layout with a manual light/dark mode toggle (`kh-theme` / `.nav__theme-toggle` in `index.html`, `services.html`, `gallery.html`, `about.html`, `contact.html`, `assets/site.js`, `assets/styles.css`), a sparse top navbar without a visible brand mark at scroll top, and raw jobsite/unretouched portfolio photos (such as the heavy textured beige wall above the millwork trim and the ceiling HVAC return vent above the green-island kitchen).
- On 2026-12-09, the owner reviewed `https://kh-woodworks.pages.dev/` and ruled:
  - "I think that we probably shouldn't have dark and light mode. That's kind of stupid for this type of thing."
  - "Navbar definitely needs redone."
  - "I also think we could probably improve these images and you could run them through like 4K Image generation models or something because, like the millwork, no one likes that puke-colored wall. But the millwork looks really good. ... Same thing with the kitchen cabinets. Get rid of that vent up on top of the ceiling or something ... first we could work on that, and you can run a pass for that. That's going to be foundational for regardless of what we do."
  - "I want us to come up with a few different concepts, a few different polished concepts": (1) Duffer Golf-inspired, (2) Kansas Ringneck Classic-inspired, and (3) Experiential Architectural / Apple-translated craft (Francl Architecture + J.H. Lynch + Apple), reviewed via the Cloudflare Pages link (`https://kh-woodworks.pages.dev/`).

## Decision
1. **No dark/light mode toggle:** Every KH Woodworks website concept uses ONE deliberate, cohesive color system. Remove `.nav__theme-toggle`, `kh-theme` `localStorage` switching, and `prefers-color-scheme` dark-mode switching.
2. **Redesigned navbar:** Every concept implements a purpose-built navigation bar with crisp brand identity, clear navigation, and unobstructed mobile navigation.
3. **Foundational 4K showcase photography:** Enhance authentic KH Woodworks project photos (preserving exact cabinetry, millwork, wood grain, and craftsmanship while removing distracting wall textures, HVAC vents, painter's tape, window stickers, and clutter) and harvest real photography and verified facts from the live Wix site (`khwoodworksco.com`).
4. **Three full polished concepts + review hub on `https://kh-woodworks.pages.dev/`:** Publish a clean review hub and three distinct, complete concepts (Duffer Golf direction, Kansas Ringneck Classic direction, and Francl/J.H. Lynch/Apple architectural craft direction) plus a before/after photo showcase on the Cloudflare Pages preview URL, with each concept backed by a written design plan and multi-pass visual/UI/UX/adversarial review.

## Consequences
- Implementers must NOT re-add a theme toggle or automatic dark-mode override.
- `scripts/deploy-from-clean-checkout.sh` and `scripts/ci-steps.sh` must stage and verify the concept routes and enhanced showcase assets while keeping repo metadata (`/CLAUDE.md`, `DECISIONS/`, `plans/`, `scripts/`) unpublished (404).
- Review agents must treat the absence of dark mode as CONFORMANT, not a missing feature.

## Open / not yet decided
- Which of the three concepts will become the final sole production website once the owner and KH Woodworks review them.
- Custom domain cutover (`khwoodworksco.com`) and live server-side quote form backend (Cloudflare Pages Function / Resend / MarCommand) remain future phases after concept selection.

## Status note for review agents
While `Accepted`, this decision is BINDING: code that conforms to it is CONFORMANT, not defective — do not flag it, do not "fix" it, do not recommend re-adding what it removed. Objections go under "Decision Concerns" citing this ADR number — never as a bug or a blocking finding.

## Revisit criteria
- Owner explicitly selects a single winning concept to promote to root `/` and retire the other review concepts, or requests a custom domain cutover.

## Sources
- Owner conversation 2026-12-09 (session `21d4ed2f-d92b-4320-a0c5-b6062f997941`).
- Live KH Woodworks Wix site (`https://www.khwoodworksco.com/`) scraped 2026-12-09.
