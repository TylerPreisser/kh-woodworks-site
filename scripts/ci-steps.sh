#!/usr/bin/env bash
# THIS REPO'S CI GATE. A static site with no build system, no package.json, and no tests: verify all required
# public site files are tracked, deploy script syntax is valid, and no legacy GitHub Pages URLs remain in public
# site files. Run by the canonical runner (_workspace/tools/ci-local/run.sh, through the global pre-push hook)
# inside a CLEAN worktree ($WT).
# Helpers: run <name> <dir> <command...>; $CI_PYTHON3 is /usr/bin/python3 (3.9); $LOG is the gate's log.
CI_NODE=22
ci_steps() {
  run checkout-whole . git ls-files --error-unmatch index.html services.html gallery.html about.html contact.html 404.html robots.txt sitemap.xml site.webmanifest favicon.ico assets/styles.css assets/site.js
  run deploy-script-syntax . bash -n scripts/deploy-from-clean-checkout.sh
  run no-legacy-gh-pages-urls . bash -c '! grep -n "tylerpreisser\.github\.io" index.html services.html gallery.html about.html contact.html 404.html robots.txt sitemap.xml site.webmanifest assets/styles.css assets/site.js'
}
ci_summary() { printf 'static site files whole, deploy script syntax ok, no legacy gh-pages URLs'; }
