#!/usr/bin/env bash
# PreToolUse guard for Edit/Write: keeps agents out of founder-only paths and secret files.
# Exit 2 = block, stderr is shown to the agent. Founder override: FOUNDRY_ALLOW_PROTECTED=1.
set -euo pipefail

[ "${FOUNDRY_ALLOW_PROTECTED:-0}" = 1 ] && exit 0

path=$(jq -r '.tool_input.file_path // .tool_input.notebook_path // empty')
[ -z "$path" ] && exit 0

block() { echo "Blocked by company guardrail: $1 ($path)" >&2; exit 2; }

case "$path" in
  *.env.example) ;;
  *.env|*.env.*|*/.env|*/.env.*) block "secret files are off limits; document variables in .env.example" ;;
  *.pem|*.key|*/id_rsa*|*/id_ed25519*) block "private keys are off limits" ;;
esac

grep -Eq '/\.claude/(settings[^/]*\.json|hooks/|agents/|workflows/|skills/)' <<<"$path" \
  && block "the company's agent setup is founder-only"
grep -Eq '(^|/)(CLAUDE\.md|scripts/merge-pr\.sh|scripts/bootstrap-github\.sh|scripts/capacity\.mjs)$' <<<"$path" \
  && block "this file is founder-only"

exit 0
