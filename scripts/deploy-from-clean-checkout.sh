#!/usr/bin/env bash
# Deploy origin/main to Cloudflare Pages (project kh-woodworks -> https://kh-woodworks.pages.dev and https://kh-woodworks-dev.preissersolutions.com) from this machine.
# Stages only the public static site files (root 5 pages + assets) so repo metadata (.claude, CLAUDE.md,
# DECISIONS, plans, scripts, graphify-out) is never served.
# Usage: _workspace/tools/deploy.sh <repo dir> <sha> [--dry-run]
set -euo pipefail

SHA_ARG=""; DRY=0
for a in "$@"; do
  case "$a" in
    --dry-run) DRY=1 ;;
    -*) echo "unknown flag: $a (usage: deploy-from-clean-checkout.sh <sha on origin/main> [--dry-run])" >&2; exit 2 ;;
    *) [ -z "$SHA_ARG" ] || { echo "only one sha" >&2; exit 2; }; SHA_ARG="$a" ;;
  esac
done
[ -n "$SHA_ARG" ] || { echo "usage: deploy-from-clean-checkout.sh <sha on origin/main> [--dry-run]" >&2; exit 2; }

REPO="$(cd "$(dirname "$0")/.." && pwd)"
PROJECT="kh-woodworks"
HOST="https://kh-woodworks.pages.dev"
DEV_HOST="https://kh-woodworks-dev.preissersolutions.com"
GH_REPO="TylerPreisser/kh-woodworks-site"
WRANGLER="wrangler@4.53.0"
: "${CLOUDFLARE_API_TOKEN:?FATAL: CLOUDFLARE_API_TOKEN is unset; run through _workspace/tools/deploy.sh}"
: "${CLOUDFLARE_ACCOUNT_ID:?FATAL: CLOUDFLARE_ACCOUNT_ID is unset; run through _workspace/tools/deploy.sh}"

wr() {
  if command -v wrangler >/dev/null 2>&1 && wrangler --version 2>/dev/null | grep -q "4\.53\.0"; then
    wrangler "$@"
  else
    npx --yes "$WRANGLER" "$@"
  fi
}

REFUSALS=0
refuse() {
  if [ "$DRY" = 1 ]; then echo "DRY-RUN would refuse: $*" >&2; REFUSALS=$((REFUSALS + 1)); else echo "FATAL: $*" >&2; exit 1; fi
}
[ "$DRY" = 1 ] && echo "== DRY RUN: nothing will be changed in production"

LOCK="${TMPDIR:-/tmp}/kh-woodworks-site-deploy.lock"
exec 9>"$LOCK"
flock -n 9 || { echo "FATAL: another kh-woodworks-site deploy holds $LOCK; one deployer at a time" >&2; exit 1; }

# ---- gates: on origin/main, green ci-local -----------------------------------------------------------------------------
git -C "$REPO" fetch -q origin main
SHA="$(git -C "$REPO" rev-parse "${SHA_ARG}^{commit}")"
git -C "$REPO" merge-base --is-ancestor "$SHA" origin/main || refuse "$SHA is not on origin/main (push it first)"
GH_TOKEN="$(gh auth token --user TylerPreisser 2>/dev/null || true)"; export GH_TOKEN
STATUS_LINE="$(gh api "repos/$GH_REPO/commits/$SHA/status" --jq '[.statuses[] | select(.context=="ci-local")][0] | "\(.state)\t\(.description)"' 2>/dev/null || true)"
STATE="${STATUS_LINE%%$'\t'*}"
if [ "$STATE" = "success" ]; then
  echo "ci-local green for $SHA: ${STATUS_LINE#*$'\t'}"
else
  refuse "$SHA has no green ci-local status (found '${STATE:-none}'); run _workspace/tools/ci-local/run.sh --repo \"$REPO\" --status $SHA and wait"
fi
unset GH_TOKEN

# ---- clean scratch worktree of exactly $SHA ----------------------------------------------------------------------------
SCRATCH="$(mktemp -d)"; WT="$SCRATCH/deploy"; STAGE="$SCRATCH/dist"
git -C "$REPO" worktree add --detach "$WT" "$SHA" >/dev/null
cleanup() { git -C "$REPO" worktree remove --force "$WT" >/dev/null 2>&1 || true; rm -rf "$SCRATCH"; }
trap cleanup EXIT
BUILD_SHA="$(git -C "$WT" rev-parse HEAD)"
[ "$BUILD_SHA" = "$SHA" ] || { echo "FATAL: worktree HEAD $BUILD_SHA != requested $SHA" >&2; exit 1; }
TS="$(date -u +%Y%m%dT%H%M%SZ)"
VERSION_TAG="${BUILD_SHA:0:7}-$TS"

# ---- STAGE (public web assets only; never publish repo metadata) -------------------------------------------------------
echo "== staging $BUILD_SHA ($VERSION_TAG) from $WT"
mkdir -p "$STAGE"
PUBLIC_FILES=(index.html services.html gallery.html about.html contact.html 404.html robots.txt sitemap.xml site.webmanifest favicon.ico)
for f in "${PUBLIC_FILES[@]}"; do
  [ -f "$WT/$f" ] || { echo "FATAL: required site file missing: $f" >&2; exit 1; }
  cp "$WT/$f" "$STAGE/$f"
done
[ -d "$WT/assets" ] || { echo "FATAL: required directory missing: assets" >&2; exit 1; }
cp -R "$WT/assets" "$STAGE/assets"
find "$STAGE" -name '.DS_Store' -delete
if grep -rn "tylerpreisser\.github\.io" "$STAGE" >/dev/null 2>&1; then
  echo "FATAL: staged output still references tylerpreisser.github.io; not deploying" >&2
  grep -rn "tylerpreisser\.github\.io" "$STAGE" >&2
  exit 1
fi
[ -z "$(git -C "$WT" status --porcelain)" ] || { echo "FATAL: tree is dirty after staging: $(git -C "$WT" status --porcelain | head -5)" >&2; exit 1; }

INDEX_SHA="$(sha256sum "$STAGE/index.html" | cut -d' ' -f1)"
SERVICES_SHA="$(sha256sum "$STAGE/services.html" | cut -d' ' -f1)"
echo "staged $(find "$STAGE" -type f | wc -l) files; index.html sha256=$INDEX_SHA; services.html sha256=$SERVICES_SHA"

# ---- prove the token, record the rollback target BEFORE rolling out ----------------------------------------------------
wr whoami > "$SCRATCH/whoami.txt" 2>&1 || true
grep -q "$CLOUDFLARE_ACCOUNT_ID" "$SCRATCH/whoami.txt" || { echo "FATAL: the Cloudflare token cannot see account $CLOUDFLARE_ACCOUNT_ID" >&2; cat "$SCRATCH/whoami.txt" >&2; exit 1; }
echo "cloudflare token ok for account $CLOUDFLARE_ACCOUNT_ID"

API="https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/pages/projects/$PROJECT"
curl -fsS -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" "$API" > "$SCRATCH/project.json" || { echo "FATAL: cannot read Pages project $PROJECT" >&2; exit 1; }
PREV_ID="$(python3 -c 'import json,sys;print(((json.load(open(sys.argv[1])).get("result") or {}).get("canonical_deployment") or {}).get("id",""))' "$SCRATCH/project.json")"
if [ -n "$PREV_ID" ]; then
  ROLLBACK="curl -fsS -X POST -H \"Authorization: Bearer \$CLOUDFLARE_API_TOKEN\" $API/deployments/$PREV_ID/rollback"
  echo "ROLLBACK target: deployment $PREV_ID"
else
  PREV_ID="NONE"
  ROLLBACK="NONE (initial production deployment)"
  echo "ROLLBACK target: NONE (initial production deployment)"
fi
echo "ROLLBACK command: $ROLLBACK"

if [ "$DRY" = 1 ]; then
  echo "== DRY RUN: would run: $WRANGLER pages deploy $STAGE --project-name $PROJECT --branch main --commit-hash $BUILD_SHA --commit-message \"deploy $VERSION_TAG\" --commit-dirty=false"
  echo "== DRY RUN: would then verify $HOST and $DEV_HOST (/ index sha256 $INDEX_SHA, /services sha256 $SERVICES_SHA, /gallery, /about, /contact, key assets, and 404 on /CLAUDE.md, /plans/, /DECISIONS/, /assets/nonexistent-404-check.js)"
  echo "DRY-RUN COMPLETE for $BUILD_SHA: $REFUSALS gate(s) would refuse; nothing was deployed. Rollback: $ROLLBACK"
  exit 0
fi
[ "$REFUSALS" = 0 ] || exit 1

# ---- ROLLOUT (a separate command from staging above) -------------------------------------------------------------------
wr pages deploy "$STAGE" --project-name "$PROJECT" --branch main --commit-hash "$BUILD_SHA" --commit-message "deploy $VERSION_TAG" --commit-dirty=false

# ---- prove BOTH LIVE hosts serve this exact build ----------------------------------------------------------------------
fail() { echo "FAILED: $1" >&2; echo "ROLLBACK: $ROLLBACK" >&2; exit 1; }

verify_live_host() {
  local target="$1"
  local ok=0
  for i in $(seq 1 12); do
    code="$(curl -sS -o "$SCRATCH/live-index.html" -w '%{http_code}' -H 'cache-control: no-cache' "$target/?v=$TS-$i" || echo 000)"
    got_index="$(sha256sum "$SCRATCH/live-index.html" | cut -d' ' -f1)"
    svc_code="$(curl -sS -o "$SCRATCH/live-services.html" -w '%{http_code}' -H 'cache-control: no-cache' "$target/services?v=$TS-$i" || echo 000)"
    got_svc="$(sha256sum "$SCRATCH/live-services.html" | cut -d' ' -f1)"
    echo "[$target] attempt $i: / -> HTTP $code (match=$([ "$got_index" = "$INDEX_SHA" ] && echo yes || echo no)), /services -> HTTP $svc_code (match=$([ "$got_svc" = "$SERVICES_SHA" ] && echo yes || echo no))"
    if [ "$code" = "200" ] && [ "$got_index" = "$INDEX_SHA" ] && [ "$svc_code" = "200" ] && [ "$got_svc" = "$SERVICES_SHA" ]; then
      ok=1
      break
    fi
    sleep 5
  done
  [ "$ok" = 1 ] || fail "$target did not serve exact index.html ($INDEX_SHA) and services.html ($SERVICES_SHA)"

  for route in \
    / /services /gallery /about /contact \
    /assets/styles.css /assets/app.js /assets/nav-wood-grain.webp \
    /assets/hero-loop-720.mp4 /assets/hero-loop-mobile-1080.mp4 \
    /assets/hero-poster.webp /assets/hero-poster-mobile.webp \
    /assets/kh-logo-dark.webp /assets/kh-logo-light.webp \
    /assets/favicon.svg /assets/favicon-32.png /assets/apple-touch-icon.png /assets/social-share.png \
    /assets/showcase/craftsman-slab.webp /assets/showcase/millwork-trim.webp \
    /assets/showcase/oak-mantel-closeup.webp /assets/showcase/banquette-table.webp \
    /assets/showcase/projects/warm-white-oak-kitchen/range-corner-wall.webp \
    /assets/showcase/projects/warm-farmhouse-kitchen/corner-floating-shelves.webp \
    /assets/showcase/projects/butcher-block-laundry/laundry-wide-counter.webp \
    /robots.txt /sitemap.xml; do
    rcode="$(curl -sS -o /dev/null -w '%{http_code}' -H 'cache-control: no-cache' "$target$route" || echo 000)"
    [ "$rcode" = "200" ] || fail "$target$route returned HTTP $rcode (expected 200)"
  done

  for leak in \
    /CLAUDE.md \
    /plans/UNIFIED-FLAGSHIP-PLAN.md \
    /DECISIONS/0002-unified-flagship-brand-and-honesty-standard.md \
    /assets/nonexistent-404-check.js; do
    leak_code="$(curl -sS -o /dev/null -w '%{http_code}' -H 'cache-control: no-cache' "$target$leak" || echo 000)"
    [ "$leak_code" = "404" ] || fail "$target$leak returned HTTP $leak_code (expected 404 — repo metadata/missing assets must return 404)"
  done

  echo "LIVE OK: $target serves exact build $BUILD_SHA (all 5 routes + assets 200, metadata/missing assets 404)"
}

verify_live_host "$HOST"
verify_live_host "$DEV_HOST"

echo "DEPLOYED $BUILD_SHA ($VERSION_TAG) to $HOST and $DEV_HOST; previous deployment $PREV_ID"
echo "ROLLBACK: $ROLLBACK"
