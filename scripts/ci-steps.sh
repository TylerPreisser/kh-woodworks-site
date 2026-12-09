#!/usr/bin/env bash
# THIS REPO'S CI GATE. A static site with no build system, no package.json, and no tests: verify all required
# public site files, concept builds, JS syntax, deploy script syntax, ADR-0001 (no theme toggle), and no legacy
# GitHub Pages URLs remain in public site files.
CI_NODE=22
ci_steps() {
  run checkout-whole . git ls-files --error-unmatch \
    index.html 404.html robots.txt sitemap.xml site.webmanifest favicon.ico \
    assets/hub.css assets/hub.js assets/concept-switcher.js \
    assets/kh-logo-dark.webp assets/kh-logo-light.webp assets/kh-plane-dark.webp assets/kh-plane-light.webp \
    assets/showcase/millwork-trim.webp assets/showcase/green-island-kitchen.webp \
    concept-1/index.html concept-1/services.html concept-1/gallery.html concept-1/about.html concept-1/contact.html concept-1/styles.css concept-1/app.js \
    concept-2/index.html concept-2/services.html concept-2/gallery.html concept-2/about.html concept-2/contact.html concept-2/styles.css concept-2/app.js \
    concept-3/index.html concept-3/work.html concept-3/craft.html concept-3/studio.html concept-3/inquire.html concept-3/styles.css concept-3/app.js
  run js-syntax . bash -c 'node --check assets/hub.js && node --check assets/concept-switcher.js && node --check concept-1/app.js && node --check concept-2/app.js && node --check concept-3/app.js'
  run deploy-script-syntax . bash -n scripts/deploy-from-clean-checkout.sh
  run no-theme-toggle-adr0001 . bash -c '! grep -rnE "nav__theme-toggle|kh-theme" index.html concept-1/ concept-2/ concept-3/ assets/hub.js assets/hub.css'
  run no-legacy-gh-pages-urls . bash -c '! grep -rn "tylerpreisser\.github\.io" index.html 404.html robots.txt sitemap.xml site.webmanifest concept-1/ concept-2/ concept-3/ assets/hub.js assets/hub.css'
}
ci_summary() { printf 'all 3 concepts + hub whole, JS & deploy syntax ok, no theme toggle (ADR-0001), no legacy gh-pages URLs'; }
