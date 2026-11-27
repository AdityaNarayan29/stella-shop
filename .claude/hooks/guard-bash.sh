#!/usr/bin/env bash
# PreToolUse guard for Bash: blocks commands that bypass the company's git and merge rules.
# Exit 2 = block, stderr is shown to the agent. Founder override: FOUNDRY_ALLOW_PROTECTED=1.
set -euo pipefail

[ "${FOUNDRY_ALLOW_PROTECTED:-0}" = 1 ] && exit 0

cmd=$(jq -r '.tool_input.command // empty')
[ -z "$cmd" ] && exit 0

block() { echo "Blocked by company guardrail: $1" >&2; exit 2; }
has() { grep -Eq -- "$1" <<<"$cmd"; }

# Pushing to main, or force-pushing without lease.
has 'git[[:space:]][^;&|]*push[^;&|]*([[:space:]]|:|/)(main|master)([[:space:]]|$)' \
  && block "never push to main. Push your task branch and open a PR."
has 'git[[:space:]][^;&|]*push[^;&|]*(--force([[:space:]]|$)|[[:space:]]-f([[:space:]]|$)|[[:space:]]\+[^[:space:]])' \
  && block "plain force-push is not allowed. Use --force-with-lease on your own task branch."
has '--no-verify' && block "--no-verify skips the checks. Fix what the hook complains about."

# Merging outside the gate.
has 'gh[[:space:]]+pr[[:space:]]+merge' && block "merges go through scripts/merge-pr.sh (integrator only)."
has 'gh[[:space:]]+api.*/merge([[:space:]"'"'"']|$)' && block "merges go through scripts/merge-pr.sh (integrator only)."
has 'gh[[:space:]]+api.*(branches/[^[:space:]]+/protection|/rulesets)' && block "branch protection is founder-only."
has 'founder-approved' && has 'gh[[:space:]]+(pr|issue)' && has 'add-label' \
  && block "the founder-approved label is founder-only."

# Destructive repo/system operations.
has 'gh[[:space:]]+repo[[:space:]]+(delete|archive|rename|edit)' && block "repository settings are founder-only."
has 'rm[[:space:]]+-[a-zA-Z]*[rR][a-zA-Z]*[[:space:]]+(/|~|\$HOME|\.\.)([[:space:]]|/?$)' \
  && block "recursive delete of a root, home or parent directory."
has 'git[[:space:]]+(-C[[:space:]]+[^[:space:]]+[[:space:]]+)?(filter-branch|filter-repo)' && block "history rewriting is founder-only."

# Secrets.
has '(cat|less|head|tail|source|\.)[[:space:]]+[^|;&]*\.env($|[[:space:]]|\.(local|production|prod|staging))' \
  && block "don't read .env files. Use .env.example for the variable list."

exit 0
