export const meta = {
  name: 'plan-product',
  description: 'Architect turns the founder idea into PRD, architecture, contracts and epics; two critics challenge it; epics land in ClickUp',
  whenToUse: 'Start of a new product. args: {idea: "<what to build, for whom, any constraints>"}',
  phases: [
    { title: 'Spec', detail: 'architect drafts PRD, architecture, stack, contracts, epics' },
    { title: 'Critique', detail: 'product and engineering critics challenge the draft' },
    { title: 'Revise', detail: 'architect applies or rejects each critique point' },
    { title: 'Board', detail: 'ClickUp folder + Epics list with one task per epic' },
  ],
}

const IDEA = typeof args === 'string' ? args : args && args.idea
if (!IDEA) throw new Error('plan-product needs args: {idea: "<what to build>"}')

const EPICS_SCHEMA = {
  type: 'object',
  properties: {
    product_name: { type: 'string' },
    stack_summary: { type: 'string', description: 'one line, e.g. "Next.js + tRPC + Postgres (Drizzle), Playwright"' },
    epics: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          key: { type: 'string', description: 'E1, E2, ...; E1 is Foundation' },
          name: { type: 'string' },
          goal: { type: 'string' },
          acceptance: { type: 'array', items: { type: 'string' } },
          depends_on: { type: 'array', items: { type: 'string' } },
        },
        required: ['key', 'name', 'goal', 'acceptance', 'depends_on'],
      },
    },
    open_questions: { type: 'array', items: { type: 'string' }, description: 'decisions only the founder can make' },
  },
  required: ['product_name', 'stack_summary', 'epics', 'open_questions'],
}

const CRITIQUE_SCHEMA = {
  type: 'object',
  properties: {
    issues: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          severity: { type: 'string', enum: ['must-fix', 'should-fix', 'consider'] },
          where: { type: 'string' },
          issue: { type: 'string' },
          suggestion: { type: 'string' },
        },
        required: ['severity', 'where', 'issue', 'suggestion'],
      },
    },
  },
  required: ['issues'],
}

const BOARD_SCHEMA = {
  type: 'object',
  properties: {
    folder_id: { type: 'string' },
    epics_list_id: { type: 'string' },
    note: { type: 'string', description: 'anything the founder must act on, e.g. which ClickUp space to use' },
    epics: {
      type: 'array',
      items: {
        type: 'object',
        properties: { key: { type: 'string' }, name: { type: 'string' }, clickup_id: { type: 'string' }, url: { type: 'string' } },
        required: ['key', 'name', 'clickup_id'],
      },
    },
  },
  required: ['folder_id', 'epics_list_id', 'epics'],
}

phase('Spec')
const draft = await agent(
  `Mode: SPEC. The founder's idea:\n\n${IDEA}\n\nWrite docs/PRD.md, docs/ARCHITECTURE.md, docs/CONVENTIONS.md and contracts/, commit them, and return the epic plan. Where the idea is ambiguous, choose the simplest reasonable option, note it in the PRD, and list it in open_questions.`,
  { agentType: 'architect', phase: 'Spec', label: 'architect:spec', schema: EPICS_SCHEMA },
)
if (!draft) throw new Error('architect did not return a spec')

phase('Critique')
const LENSES = [
  {
    key: 'product',
    prompt: 'You are a skeptical product manager. Does the PRD actually solve the founder\'s idea? Is the MVP the smallest thing worth shipping? Missing user flows, missing unhappy paths, acceptance criteria that are not testable, scope creep.',
  },
  {
    key: 'engineering',
    prompt: 'You are a principal engineer. Is the stack a good fit and boring enough? Are contracts complete enough that juniors building opposite sides never need to talk? Security gaps (auth, tenancy, input validation)? Can the feature epics really run in parallel after Foundation, or are there hidden dependencies?',
  },
]
const critiques = await parallel(LENSES.map(l => () => agent(
  `${l.prompt}\n\nThe founder's idea:\n${IDEA}\n\nReview docs/PRD.md, docs/ARCHITECTURE.md, docs/CONVENTIONS.md and contracts/ as committed, and this epic plan:\n${JSON.stringify(draft.epics, null, 2)}\n\nDo not edit files. Return concrete issues only; no praise.`,
  { phase: 'Critique', label: `critic:${l.key}`, schema: CRITIQUE_SCHEMA },
)))
const issues = critiques.filter(Boolean).flatMap((c, i) => c.issues.map(x => ({ lens: LENSES[i].key, ...x })))
log(`${issues.length} critique points (${issues.filter(x => x.severity === 'must-fix').length} must-fix)`)

phase('Revise')
const final = issues.length
  ? await agent(
    `Mode: REVISE. Apply this critique to the docs, contracts and epic plan. Fix every must-fix point unless it is wrong, in which case record why under Decisions. Commit, then return the revised epic plan.\n\n${JSON.stringify(issues, null, 2)}`,
    { agentType: 'architect', phase: 'Revise', label: 'architect:revise', schema: EPICS_SCHEMA },
  )
  : draft
if (!final) throw new Error('architect did not return a revised plan')

phase('Board')
const board = await agent(
  `Set up the ClickUp board for product "${final.product_name}". Read the clickup section of foundry.config.json.
0. If space_id is empty, look up the workspace hierarchy with the ClickUp tools and pick the space named space_name, or the only space if there is exactly one. If that's still ambiguous, create nothing; return empty ids, no epics, and a note listing the available spaces so the founder can set clickup.space_id.
1. Create a folder named "${final.product_name}" in that space, and inside it a list named "Epics".
2. Create one task per epic below, in order, status "to do". Description: goal, acceptance criteria as a checklist, dependencies (by epic name), and a link to docs/PRD.md. Prefix names with the key, e.g. "E1 · Foundation".
3. Write workspace_id, space_id, folder_id and epics_list_id into foundry.config.json and commit ("chore: link ClickUp board"). Use jq or a small script; do not hand-edit other keys.
Return the ids.

Epics:\n${JSON.stringify(final.epics, null, 2)}`,
  { phase: 'Board', label: 'lead:board', schema: BOARD_SCHEMA },
)

return {
  product: final.product_name,
  stack: final.stack_summary,
  epics: final.epics.map(e => {
    const b = board && board.epics.find(x => x.key === e.key)
    return { key: e.key, name: e.name, depends_on: e.depends_on, clickup_id: b ? b.clickup_id : null, url: b ? b.url : null }
  }),
  open_questions: final.open_questions,
  critique_points: issues.length,
  board_ready: Boolean(board && board.epics_list_id),
  board_note: board ? board.note || '' : 'board agent did not complete',
}
