export const meta = {
  name: 'run-epic',
  description: 'Senior lead splits a ClickUp epic into tasks; juniors build them in parallel worktrees; reviewer + lead gate each PR; integrator merges through the gate; QA verifies main',
  whenToUse: 'After the spec is approved and scripts/bootstrap-github.sh has run. Usually started by the run-epics skill. args: {epic: "<ClickUp epic task id>", maxAgents?: <share from scripts/capacity.mjs>, fixRounds?: 2}',
  phases: [
    { title: 'Plan', detail: 'senior lead splits the epic into tasks in ClickUp' },
    { title: 'Build', detail: 'one junior per task in its own worktree, opens a PR' },
    { title: 'Review', detail: 'reviewer and lead check each PR in parallel; fix rounds on rejection' },
    { title: 'Merge', detail: 'integrator merges through scripts/merge-pr.sh' },
    { title: 'Verify', detail: 'QA runs the full suite and acceptance walk-through on main' },
  ],
}

const EPIC = typeof args === 'string' ? args : args && args.epic
if (!EPIC) throw new Error('run-epic needs args: {epic: "<ClickUp epic task id>"}')
const FIX_ROUNDS = args && Number.isInteger(args.fixRounds) ? args.fixRounds : 2
// This epic's share of the machine (from scripts/capacity.mjs). Several epics run side by side,
// each capped at its share, so together they never exceed what the machine can take.
const MAX_AGENTS = args && Number.isInteger(args.maxAgents) && args.maxAgents > 0 ? args.maxAgents : 16

// Counting semaphore around agent(). A finishing agent hands its slot straight to the next waiter,
// so a new caller can never slip in between and push the count over MAX_AGENTS.
let active = 0
const waiting = []
async function run(prompt, opts) {
  if (active >= MAX_AGENTS) await new Promise(resolve => waiting.push(resolve))
  else active++
  try {
    return await agent(prompt, opts)
  } finally {
    const next = waiting.shift()
    if (next) next()
    else active--
  }
}

const TASKS_SCHEMA = {
  type: 'object',
  properties: {
    epic_title: { type: 'string' },
    tasks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          key: { type: 'string', description: 'T1, T2, ...' },
          clickup_id: { type: 'string' },
          title: { type: 'string' },
          spec: { type: 'string', description: 'what to build plus acceptance criteria as testable statements' },
          scope: { type: 'array', items: { type: 'string' }, description: 'globs this task may change' },
          depends_on: { type: 'array', items: { type: 'string' } },
        },
        required: ['key', 'clickup_id', 'title', 'spec', 'scope', 'depends_on'],
      },
    },
  },
  required: ['epic_title', 'tasks'],
}
const PR_SCHEMA = {
  type: 'object',
  properties: {
    pr_number: { type: 'integer', description: '0 if no PR could be opened' },
    branch: { type: 'string' },
    checks_passed: { type: 'boolean', description: 'make lint typecheck test passed locally' },
    notes: { type: 'string' },
  },
  required: ['pr_number', 'branch', 'checks_passed', 'notes'],
}
const VERDICT_SCHEMA = {
  type: 'object',
  properties: {
    approved: { type: 'boolean' },
    blocking_issues: { type: 'array', items: { type: 'string' } },
    notes: { type: 'string' },
  },
  required: ['approved', 'blocking_issues'],
}
const MERGE_SCHEMA = {
  type: 'object',
  properties: {
    merged: { type: 'boolean' },
    merge_sha: { type: 'string' },
    needs_rebase: { type: 'boolean' },
    reason: { type: 'string' },
  },
  required: ['merged'],
}
const QA_SCHEMA = {
  type: 'object',
  properties: {
    passed: { type: 'boolean' },
    summary: { type: 'string' },
    bugs: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          severity: { type: 'string', enum: ['blocker', 'major', 'minor'] },
          clickup_id: { type: 'string' },
        },
        required: ['title', 'severity'],
      },
    },
  },
  required: ['passed', 'summary', 'bugs'],
}

// ---- Plan ----
phase('Plan')
const plan = await run(
  `Mode: PLAN. Epic: ${EPIC}. Split it into tasks, create each as a ClickUp subtask of the epic, set the epic to in progress, and return the tasks.`,
  { agentType: 'senior-lead', phase: 'Plan', label: 'lead:plan', schema: TASKS_SCHEMA },
)
if (!plan || !plan.tasks.length) return { epic: EPIC, status: 'no tasks planned' }

const byKey = new Map(plan.tasks.map(t => [t.key, t]))
for (const t of plan.tasks) {
  const unknown = t.depends_on.filter(k => !byKey.has(k))
  if (unknown.length) {
    log(`${t.key}: ignoring unknown dependencies ${unknown.join(', ')}`)
    t.depends_on = t.depends_on.filter(k => byKey.has(k))
  }
}
const visiting = new Set(), visited = new Set()
const visit = (k, path) => {
  if (visited.has(k)) return
  if (visiting.has(k)) throw new Error(`dependency cycle in plan: ${[...path, k].join(' -> ')}`)
  visiting.add(k)
  byKey.get(k).depends_on.forEach(d => visit(d, [...path, k]))
  visiting.delete(k)
  visited.add(k)
}
plan.tasks.forEach(t => visit(t.key, []))
const roots = plan.tasks.filter(t => !t.depends_on.length).length
log(`"${plan.epic_title}": ${plan.tasks.length} tasks, ${roots} can start immediately, up to ${MAX_AGENTS} agents at once`)

// ---- Build → Review → Merge, per task, started as soon as its dependencies merge ----
const settled = new Map(plan.tasks.map(t => {
  let resolve
  const promise = new Promise(r => { resolve = r })
  return [t.key, { promise, resolve }]
}))

const brief = t => `Task ${t.key}: ${t.title}
ClickUp task: ${t.clickup_id}
Epic: ${EPIC}
Scope (globs you may change): ${t.scope.join(', ')}

${t.spec}`

async function build(t, pr, issues, label) {
  const prompt = pr
    ? `Mode: FIX. PR #${pr.pr_number} on branch ${pr.branch}.\n${brief(t)}\n\nBlocking issues:\n${issues.map((s, i) => `${i + 1}. ${s}`).join('\n')}`
    : `Mode: BUILD.\n${brief(t)}`
  return run(prompt, { agentType: 'junior-dev', isolation: 'worktree', phase: 'Build', label, schema: PR_SCHEMA })
}

async function review(t, pr, round) {
  const suffix = round ? `#${round}` : ''
  const [rev, lead] = await parallel([
    () => run(`Mode: REVIEW. PR #${pr.pr_number}.\n${brief(t)}`,
      { agentType: 'reviewer', phase: 'Review', label: `review:${t.key}${suffix}`, schema: VERDICT_SCHEMA }),
    () => run(`Mode: APPROVE. PR #${pr.pr_number}.\n${brief(t)}`,
      { agentType: 'senior-lead', phase: 'Review', label: `lead:${t.key}${suffix}`, schema: VERDICT_SCHEMA }),
  ])
  const issues = [
    ...(rev ? rev.blocking_issues.map(s => `[reviewer] ${s}`) : ['[reviewer] review did not complete; re-request it']),
    ...(lead ? lead.blocking_issues.map(s => `[lead] ${s}`) : ['[lead] approval did not complete; re-request it']),
  ]
  return { approved: Boolean(rev && rev.approved && lead && lead.approved), issues }
}

const merge = (t, pr, attempt) => run(
  `Merge PR #${pr.pr_number} (branch ${pr.branch}) for task ${t.key}, ClickUp ${t.clickup_id}.`,
  { agentType: 'integrator', isolation: 'worktree', phase: 'Merge', label: `merge:${t.key}${attempt ? '#2' : ''}`, schema: MERGE_SCHEMA },
)

async function runTask(t) {
  const base = { key: t.key, title: t.title, clickup_id: t.clickup_id }
  const deps = await Promise.all(t.depends_on.map(k => settled.get(k).promise))
  const failedDeps = t.depends_on.filter((k, i) => deps[i].status !== 'merged')
  if (failedDeps.length) return { ...base, status: 'blocked', reason: `dependencies not merged: ${failedDeps.join(', ')}` }

  let pr = await build(t, null, null, `junior:${t.key}`)
  if (!pr || !pr.pr_number) return { ...base, status: 'failed', reason: pr ? pr.notes : 'junior agent died' }

  let verdict
  for (let round = 0; ; round++) {
    verdict = await review(t, pr, round)
    if (verdict.approved || round >= FIX_ROUNDS) break
    const fixed = await build(t, pr, verdict.issues, `fix:${t.key}#${round + 1}`)
    if (fixed && fixed.pr_number) pr = fixed
  }
  if (!verdict.approved) {
    return { ...base, status: 'rejected', pr: pr.pr_number, reason: `still blocked after ${FIX_ROUNDS} fix rounds: ${verdict.issues.join(' | ')}` }
  }

  let m = await merge(t, pr, 0)
  if (m && !m.merged && m.needs_rebase) {
    const fixed = await build(t, pr, [`Rebase onto origin/main and resolve conflicts: ${m.reason || 'see integrator output'}`], `rebase:${t.key}`)
    if (fixed && fixed.pr_number) {
      const recheck = await review(t, fixed, FIX_ROUNDS + 1)
      if (recheck.approved) m = await merge(t, fixed, 1)
      else m = { merged: false, reason: `re-review after rebase failed: ${recheck.issues.join(' | ')}` }
    }
  }
  if (!m || !m.merged) return { ...base, status: 'failed', pr: pr.pr_number, reason: m ? m.reason : 'integrator died' }
  return { ...base, status: 'merged', pr: pr.pr_number, sha: m.merge_sha }
}

const results = await parallel(plan.tasks.map(t => async () => {
  let r
  try {
    r = await runTask(t)
  } catch (e) {
    r = { key: t.key, title: t.title, clickup_id: t.clickup_id, status: 'failed', reason: String(e) }
  }
  settled.get(t.key).resolve(r)
  log(`${t.key} ${r.status}${r.pr ? ` (PR #${r.pr})` : ''}`)
  return r
}))

// ---- Verify ----
phase('Verify')
const count = s => results.filter(r => r && r.status === s).length
log(`merged ${count('merged')}, rejected ${count('rejected')}, failed ${count('failed')}, blocked ${count('blocked')}`)

const qa = count('merged')
  ? await run(
    `Mode: VERIFY. Epic ${EPIC} ("${plan.epic_title}"). Merged tasks:\n${results.filter(r => r.status === 'merged').map(r => `- ${r.key} ${r.title} (PR #${r.pr})`).join('\n')}`,
    { agentType: 'qa-lead', isolation: 'worktree', phase: 'Verify', label: 'qa:verify', schema: QA_SCHEMA },
  )
  : null

const report = await run(
  `Mode: REPORT. Epic ${EPIC} ("${plan.epic_title}").\n${JSON.stringify({ tasks: results, qa }, null, 2)}`,
  { agentType: 'senior-lead', phase: 'Verify', label: 'lead:report' },
)

return {
  epic: EPIC,
  title: plan.epic_title,
  done: count('merged') === plan.tasks.length && Boolean(qa && qa.passed),
  tasks: results,
  qa,
  report,
}
