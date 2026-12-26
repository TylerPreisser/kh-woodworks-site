#!/usr/bin/env bash
# THIS REPO'S CI GATE. Verify the unified flagship static site files, JS syntax, deploy script syntax,
# ADR-0001 (no theme toggle), ADR-0002 (no Duffer Golf exact hex/font clones), ADR-0003 (no menu/service
# ordinal numbers, no live-edge slab service wording, Kord workshop photo kept, project folders present),
# and zero legacy GitHub Pages URLs.
CI_NODE=22
ci_steps() {
  run checkout-whole . git ls-files --error-unmatch \
    index.html services.html gallery.html about.html contact.html 404.html \
    robots.txt sitemap.xml site.webmanifest favicon.ico \
    assets/styles.css assets/app.js assets/nav-wood-grain.webp \
    assets/hero-loop-720.mp4 assets/hero-loop-mobile-1080.mp4 \
    assets/hero-poster.webp assets/hero-poster-mobile.webp \
    assets/kh-logo-dark.webp assets/kh-logo-light.webp \
    assets/kh-logo-compact-dark.webp assets/kh-logo-compact-light.webp \
    assets/favicon.svg assets/favicon-32.png assets/apple-touch-icon.png \
    assets/icon-192.png assets/icon-512.png assets/social-share.png \
    assets/showcase/craftsman-slab.webp assets/showcase/warm-oak-kitchen.webp \
    assets/showcase/millwork-trim.webp assets/showcase/green-island-kitchen.webp \
    assets/showcase/hickory-black-island.webp assets/showcase/oak-mantel-closeup.webp \
    assets/showcase/hidden-pantry.webp assets/showcase/pantry-pullout.webp \
    assets/showcase/banquette-table.webp \
    assets/showcase/projects/warm-white-oak-kitchen/full-room-island.webp \
    assets/showcase/projects/butcher-block-laundry/laundry-wide-counter.webp \
    assets/showcase/projects/sunlit-bookcase-bench/full-bookcase-bench.webp
  run js-syntax . node --check assets/app.js
  run deploy-script-syntax . bash -n scripts/deploy-from-clean-checkout.sh
  run no-theme-toggle-adr0001 . bash -c '! grep -rnE "nav__theme-toggle|kh-theme|data-theme" index.html services.html gallery.html about.html contact.html assets/styles.css assets/app.js'
  run no-duffer-clone-adr0002 . bash -c '! grep -rinE "#1b4332|Barlow Condensed|Manrope" index.html services.html gallery.html about.html contact.html assets/styles.css assets/app.js'
  run no-fake-quotes-adr0002 . bash -c '! grep -rinE "<blockquote|&ldquo;|&rdquo;" index.html services.html gallery.html about.html contact.html'
  run no-banned-tone-v4 . bash -c '! grep -rinE "built with pride|patience, honesty, and pride" index.html services.html gallery.html about.html contact.html'
  run no-menu-numbers-khw02 . bash -c '! grep -rn "arch-menu__num" index.html services.html gallery.html about.html contact.html assets/styles.css'
  run no-service-ordinal-numbers-khw04 . bash -c '! grep -rnE "data-service-chip[^>]*>0[1-8]|0[1-8] / 08" services.html assets/app.js'
  run no-live-edge-service-khw06 . bash -c '! sed "s/craftsman-slab\(-sm\)\?\.webp//g" index.html services.html gallery.html about.html contact.html | grep -inE "live[- ]edge|\bslab\b"'
  run keep-kord-workshop-photo . bash -c 'grep -q "assets/showcase/craftsman-slab.webp" index.html && grep -q "assets/showcase/craftsman-slab.webp" about.html'
  run no-wix-hotlinks-khw05 . bash -c '! grep -rin "wixstatic\.com" index.html services.html gallery.html about.html contact.html assets/styles.css assets/app.js'
  run no-legacy-gh-pages-urls . bash -c '! grep -rn "tylerpreisser\.github\.io" index.html services.html gallery.html about.html contact.html 404.html robots.txt sitemap.xml site.webmanifest assets/styles.css assets/app.js'
}
ci_summary() { printf 'unified flagship site + project folders whole, JS & deploy syntax ok, ADR-0001/0002/0003 guards green (no menu/service numbers, no live-edge service mentions, Kord workshop photo kept, zero wix hotlinks)'; }
