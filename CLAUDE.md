# Company handbook

This product is built by a team of AI agents. The founder (the human) sets direction and has final say. Every agent follows this handbook.

@docs/CONVENTIONS.md

## Roles

| Role | Agent | Owns |
|---|---|---|
| Founder | human | Approving the spec and epics, final sign-off, founder-only paths |
| Architect | `architect` | PRD, architecture, stack choice, `contracts/` |
| Senior lead | `senior-lead` | One epic: splits it into tasks, assigns each task's scope, approves PRs for spec fit |
| Junior dev | `junior-dev` | One task: code + tests on its own branch, opens the PR |
| Reviewer | `reviewer` | Code review: correctness, security, test quality |
| Integrator | `integrator` | Merging, only through `scripts/merge-pr.sh` |
| QA lead | `qa-lead` | E2E tests from the spec, verifying `main` after each epic |

## Sources of truth

- Product: `docs/PRD.md`. Architecture and stack: `docs/ARCHITECTURE.md`. Stack-specific coding rules: `docs/CONVENTIONS.md`.
- Contracts (DB schema, API spec, shared types, route map): `contracts/`. They are frozen once the Foundation epic merges. If a task needs a contract change, stop and report it; do not change it.
- Work tracking: ClickUp. Workspace, space, folder and list IDs are in `foundry.config.json`.

## Make targets (stack-agnostic contract)

Every product implements `make setup`, `lint`, `typecheck`, `test`, `e2e`, `build`, `dev` and `ci`. CI runs `make ci`. Run at least `make lint typecheck test` before opening a PR.

## Git

- Branch from fresh `origin/main`: `git fetch origin && git switch -c t/<clickup-id>-<slug> origin/main`.
- Conventional commits ending with the ClickUp id, e.g. `feat: login form (CU-86abc12)`.
- Never push to `main`. Never force-push (`--force-with-lease` on your own task branch only). Never `--no-verify`.
- Never merge yourself. Only the integrator merges, and only through `scripts/merge-pr.sh`.
- One task = one PR, under ~800 changed lines excluding lockfiles.

## Pull requests

- Use `.github/pull_request_template.md`. The `<!-- scope ... -->` block lists the task's scope globs exactly as the lead assigned them; the merge gate rejects files outside it.
- Labels: `review:passed` (reviewer), `lead:approved` (lead), `large-ok` (lead, oversized PR), `founder-approved` (founder only, never add it yourself).
- All agents share one GitHub account, so `gh pr review --approve` does not work. Approval is a PR comment plus the label.

## ClickUp

- Hierarchy: product folder → list `Epics` → task = epic → subtask = task → checklist items = subtasks.
- Status flow: `to do` → `in progress` → `in review` → `changes requested` → `merged` → `done`; `blocked` at any point. If the list lacks a status, use the closest one and add a tag with the intended status.
- Comment on the ClickUp task at each step: PR link when opened, review verdict, merge SHA.

## Diagrams (Xtruct)

When the `xtruct` skill is available and `foundry.config.json` → `integrations.xtruct` is not `"off"`, the architect and senior leads produce interactive Xtruct diagrams as their roles describe. Diagrams are optional output: if the skill is missing or its validation fails twice, carry on without one and say so in one line. Never block a task on a diagram.

## Definition of done (task)

- Every acceptance criterion is met and covered by at least one test that would fail without the change.
- `make lint typecheck test` pass locally and CI is green.
- No skipped or disabled tests, no TODOs without a ClickUp task, no secrets, no debug output.
- Reviewer and lead approved, integrator merged, ClickUp updated.

## Guardrails

- Founder-only paths: `.claude/`, `CLAUDE.md`, `scripts/merge-pr.sh`, `scripts/bootstrap-github.sh`, `scripts/capacity.mjs`. Hooks block agent edits there.
- Never read or write `.env` files other than `.env.example`. Document every config variable in `.env.example`.
- If a guardrail blocks you, do not work around it. Report what you needed and why.
- After two honest attempts at something that still fails, stop and report `blocked` with what you tried. An honest "blocked" beats a fake "done".
