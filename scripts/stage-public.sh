#!/usr/bin/env bash
# Stage the public site into dist/ (only what the web serves) and write the Pages routing rules.
# The same allow-list as scripts/deploy-from-clean-checkout.sh; dist/ is git-ignored.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf dist
mkdir dist
cp index.html services.html gallery.html about.html contact.html 404.html robots.txt sitemap.xml site.webmanifest favicon.ico dist/
cp -R assets dist/assets
cp _routes.json dist/_routes.json
echo "staged $(find dist -type f | wc -l) files into dist/"
