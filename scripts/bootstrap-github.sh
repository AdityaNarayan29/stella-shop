#!/usr/bin/env bash
# Founder-only. Creates the private GitHub repo, pushes main, adds labels, protects main.
# Usage: scripts/bootstrap-github.sh            first run, after approving the spec
#        scripts/bootstrap-github.sh --require-ci   after Foundation adds CI: make the "ci" check required
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
require_ci=0; [ "${1:-}" = --require-ci ] && require_ci=1
name=$(jq -r .product foundry.config.json)

if ! git remote get-url origin >/dev/null 2>&1; then
  gh repo create "$name" --private --source . --push
fi
repo=$(gh repo view --json nameWithOwner -q .nameWithOwner)

if [ "$(jq -r '.github.repo // ""' foundry.config.json)" != "$repo" ]; then
  jq --arg r "$repo" '.github.repo = $r' foundry.config.json > foundry.config.json.tmp
  mv foundry.config.json.tmp foundry.config.json
  git add foundry.config.json && git commit -qm "chore: record GitHub repo"
fi
git push -q -u origin main

label() { gh label create "$1" --color "$2" --description "$3" --force >/dev/null; }
label review:passed   0E8A16 "Reviewer agent approved"
label lead:approved   1D76DB "Senior lead approved for spec fit"
label large-ok        FBCA04 "Lead allowed an oversized PR"
label founder-approved B60205 "Founder approved (founder-only)"
label bug             D93F0B "Defect found by QA"

checks=null
[ $require_ci = 1 ] && checks='{"strict": false, "contexts": ["ci"]}'
if gh api -X PUT "repos/$repo/branches/main/protection" --input - >/dev/null <<JSON
{
  "required_status_checks": $checks,
  "enforce_admins": true,
  "required_pull_request_reviews": { "required_approving_review_count": 0 },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
JSON
then
  echo "main is protected (PRs required, no force-push$([ $require_ci = 1 ] && echo ', ci check required'))."
else
  echo "warning: could not protect main. Private repos on a free personal plan need GitHub Pro for branch protection." >&2
  echo "The merge gate and hooks still apply; GitHub just won't enforce them server-side." >&2
fi
echo "Repo: https://github.com/$repo"
