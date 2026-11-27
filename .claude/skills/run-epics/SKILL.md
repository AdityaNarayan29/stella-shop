---
name: run-epics
description: Run one or more epics with the agent team, sized to this machine's capacity. Use when the founder says to run, build or start an epic or epics, names epic ids (E2, E3…), or says "build everything that's ready".
---

# Run epics at machine capacity

Each epic runs as its own `run-epic` workflow. Claude Code caps a single workflow at min(16, cores − 2) agents, so to use the whole machine, run several epics side by side, each capped at its share.

## 1. Measure the machine

Run `node scripts/capacity.mjs`. Use `total_agents` (the machine's budget) and `per_workflow_ceiling`.

## 2. Pick the epics

Read `foundry.config.json` for `clickup.epics_list_id`, then list the epics in ClickUp with their status and the dependencies in their descriptions.

- An epic is **ready** when every epic it depends on is `in review` or `done`.
- If the founder named epics, use those. If one isn't ready, say which dependency is missing and leave it out.
- If the founder said "everything that's ready", take all ready epics in key order.
- **Foundation (E1) always runs alone.** If it isn't done yet, run only E1.

## 3. Split the budget and launch

- `n` = number of epics to start now = min(ready epics, max(1, floor(total_agents / 8))). With one ready epic, n = 1.
- Each epic's `maxAgents` = min(per_workflow_ceiling, floor(total_agents / n)).
- Start all `n` workflows **in the same message**, one Workflow call each: `name: "run-epic"`, `args: {"epic": "<ClickUp id>", "maxAgents": <share>}`.
- Tell the founder in two or three lines: which epics started, agents per epic, total versus the machine's budget, and which ready epics are queued.

## 4. Refill as epics finish

When a run-epic workflow completes:

1. Report its result to the founder in a few lines: merged / rejected / failed / blocked counts, whether QA passed, and the ClickUp epic link.
2. Rerun `node scripts/capacity.mjs`, since load may have changed.
3. Recheck readiness: an epic that just reached `in review` may unblock others.
4. Start queued or newly ready epics, keeping the sum of `maxAgents` across running workflows at or below `total_agents`.

Stop when nothing is ready or queued. Never start an epic whose dependency finished with failed or rejected tasks; report it as blocked and let the founder decide.

## Rules

- Never exceed `total_agents` in total, even if the founder names more epics than fit. Queue the rest.
- If `capacity.mjs` shows `limited_by: "ram"` and the machine feels slow, lower the shares rather than raising them.
- The founder can tune capacity in `foundry.config.json` → `limits` (`agents_per_core`, `ram_per_agent_gb`, `reserve_ram_gb`, `max_agents`).
