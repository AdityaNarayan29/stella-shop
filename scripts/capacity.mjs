#!/usr/bin/env node
// How many agents this machine can run at once, and how to split them across epic workflows.
// Prints JSON. Used by the run-epics skill and by `xtruct capacity`.
//
// Agents mostly wait on the model; local load comes from what they run (installs, builds, tests).
// So the budget is set by RAM per agent and by CPU headroom, whichever is tighter.
// Tune per product in foundry.config.json → limits: ram_per_agent_gb, reserve_ram_gb, agents_per_core, max_agents.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

function readLimits() {
  for (let dir = process.cwd(); ; dir = path.dirname(dir)) {
    const file = path.join(dir, 'foundry.config.json')
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8')).limits ?? {}
    if (path.dirname(dir) === dir) return {}
  }
}

const limits = readLimits()
const cpus = os.availableParallelism?.() ?? os.cpus().length
const ramGb = os.totalmem() / 2 ** 30
const load = os.platform() === 'win32' ? 0 : os.loadavg()[0]

const ramPerAgent = limits.ram_per_agent_gb ?? 1.5
const reserveRam = limits.reserve_ram_gb ?? 6
// Each CPU core can host ~1.5 agents by default, because most of an agent's time is spent waiting on the model.
const agentsPerCore = limits.agents_per_core ?? 1.5
// A typical epic has about this many tasks runnable at once; used to decide how many epics to run side by side.
const TYPICAL_EPIC_WIDTH = 8

const byRam = Math.floor((ramGb - reserveRam) / ramPerAgent)
const byCpu = Math.floor(Math.max(1, cpus - load) * agentsPerCore)
const caps = { ram: byRam, cpu: byCpu }
if (Number.isInteger(limits.max_agents) && limits.max_agents > 0) caps.max_agents = limits.max_agents
const [limitedBy, budget] = Object.entries(caps).sort((a, b) => a[1] - b[1])[0]
const total = Math.max(1, budget)

// Claude Code's workflow runtime runs at most min(16, cores - 2) agents per workflow.
const perWorkflowCeiling = Math.max(1, Math.min(16, cpus - 2))
const epicsAtOnce = Math.max(1, Math.floor(total / TYPICAL_EPIC_WIDTH))
const agentsPerEpic = Math.min(perWorkflowCeiling, Math.max(1, Math.floor(total / epicsAtOnce)))

console.log(JSON.stringify({
  cpus,
  ram_gb: Math.round(ramGb),
  load_1m: Math.round(load * 10) / 10,
  total_agents: total,
  limited_by: limitedBy,
  per_workflow_ceiling: perWorkflowCeiling,
  epics_at_once: epicsAtOnce,
  agents_per_epic: agentsPerEpic,
}, null, 2))
