import type { Answer, Content, Drawing, Given, Idea, Item, Kind, Listed, Note, Person, Problem, Senders, Solution, Summary, Withdrawal } from '../../shared/inbox.js'

export const blankPerson: Person = { notes: [], answers: [], lastRead: -1 }

export const personOf = (listed: Listed, item: Summary): Person => listed.person[item.id] ?? blankPerson

export const revisionOf = (item: Summary) => item.revisions.length - 1

export const revisedAt = (item: Summary) => item.revisions.at(-1)?.at ?? item.updatedAt

export const titleOf = (item: Summary) => item.revisions.at(-1)?.content.title ?? item.id

export function contentOf(item: Item): Content {
  const revision = item.revisions.at(-1)
  if (revision === undefined) throw new Error(`The inbox item ${item.id} has no revision.`)
  return revision.content
}

export function closingOf(item: Summary, person: Person): Answer | Withdrawal | undefined {
  const answered = person.answers.find((answer) => answer.kind !== 'correct' && (answer.kind !== 'reject' || answer.revision === revisionOf(item)))
  const withdrawn = item.withdrawal
  if (withdrawn === undefined) return answered
  return answered !== undefined && answered.at <= withdrawn.at ? answered : withdrawn
}

export const isOpen = (item: Summary, person: Person) => closingOf(item, person) === undefined

export const sentCorrections = (item: Summary, person: Person) => person.answers.filter((answer) => answer.kind === 'correct' && answer.revision === revisionOf(item)).flatMap((answer) => answer.corrections ?? [])

export const isWithAgent = (item: Summary, person: Person) => isOpen(item, person) && sentCorrections(item, person).length > 0

const isRunning = (session: string, senders: Senders) => senders[session]?.isRunning !== false

export const isFollowed = (item: Summary, senders: Senders) => item.subscribers.some(({ session }) => isRunning(session, senders))

export type Deliveries = Readonly<Record<string, Summary>>

export function deliveriesOf(items: readonly Summary[]): Deliveries {
  const revised = new Map(items.map((item) => [item.id, revisedAt(item)]))
  const reports = items.filter((item) => item.delivers !== undefined).sort((a, b) => revisedAt(a).localeCompare(revisedAt(b)))
  const delivered = reports.flatMap((report) => (report.delivers ?? []).filter((id) => (revised.get(id) ?? '') <= revisedAt(report)).map((id) => [id, report] as const))
  return Object.fromEntries(delivered.reverse())
}

export type Status = 'open' | 'answered' | 'withdrawn' | 'delivered' | 'unfollowed'

export function statusOf(item: Summary, person: Person, senders: Senders, deliveries: Deliveries): Status {
  const closing = closingOf(item, person)
  if (closing !== undefined) return closing.kind === 'withdraw' ? 'withdrawn' : 'answered'
  if (deliveries[item.id] !== undefined) return 'delivered'
  return isFollowed(item, senders) ? 'open' : 'unfollowed'
}

const closedWords: Readonly<Record<(Answer | Withdrawal)['kind'], string>> = { approve: 'approved', reject: 'rejected', option: 'picked', answer: 'answered', acknowledge: 'done', correct: 'changes requested', withdraw: 'withdrawn' }

export const closedWord = (closing: Answer | Withdrawal) => closedWords[closing.kind]

export type CardStatus = { readonly word: string; readonly tone: 'requested' | 'archived' }

export function cardStatusOf(item: Summary, person: Person, senders: Senders, deliveries: Deliveries): CardStatus | undefined {
  const closing = closingOf(item, person)
  if (closing !== undefined) return { word: closedWord(closing), tone: 'archived' }
  if (deliveries[item.id] !== undefined) return { word: 'delivered', tone: 'archived' }
  if (!isFollowed(item, senders)) return { word: 'agent closed', tone: 'archived' }
  return isWithAgent(item, person) ? { word: 'changes requested', tone: 'requested' } : undefined
}

export const isUnread = (item: Summary, person: Person) => person.lastRead < revisionOf(item)

export const needsAnswer = (kind: Kind) => kind !== 'report'

export const kindNames: Readonly<Record<Kind, string>> = { proposal: 'Proposal', options: 'Options', question: 'Question', report: 'Report' }

export const projectName = (project: string) => project.split('/').at(-1) ?? project

export function senderTitle(session: string, agent: string | undefined, project: string, senders: Senders): string {
  const known = senders[session]?.title
  return known !== undefined && known !== '' ? known : [agent ?? projectName(project), session.slice(0, 8)].join(' ')
}

export type View = 'inbox' | 'needs' | 'reports' | 'all' | 'archive'

export const views: readonly (readonly [View, string])[] = [
  ['inbox', 'Inbox'],
  ['needs', 'Needs you'],
  ['reports', 'Reports'],
  ['all', 'All'],
  ['archive', 'Archive'],
]

export function isSnoozed(person: Person, now: number): boolean {
  return person.snoozedUntil !== undefined && Date.parse(person.snoozedUntil) > now
}

export function inView(view: View, status: Status, item: Summary, person: Person, now: number): boolean {
  if (view === 'all') return true
  if (view === 'archive') return status !== 'open'
  if (status !== 'open') return false
  if (view === 'needs') return needsAnswer(item.kind)
  if (view === 'reports') return item.kind === 'report'
  return person.removedAt === undefined && !isSnoozed(person, now)
}

export const cardTime = (item: Summary, person: Person, deliveries: Deliveries) => closingOf(item, person)?.at ?? (deliveries[item.id] === undefined ? revisedAt(item) : revisedAt(deliveries[item.id] as Summary))

export type Action = { readonly id: string; readonly label: string; readonly hotkey?: string; readonly isPrimary: boolean; readonly does: Given | 'answer' | 'comment' }

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

export function actionsOf(item: Item, person: Person): Action[] {
  if (!isOpen(item, person)) return []
  const content = contentOf(item)
  const count = person.notes.filter((note) => note.kept === undefined).length
  const withNotes = count === 0 ? '' : ` with ${plural(count, 'note')}`
  const request: Action[] = count === 0 ? [] : [{ id: 'request', label: `Request changes (${count})`, hotkey: 'r', isPrimary: true, does: { kind: 'correct' } }]
  const closing: Action[] =
    content.kind === 'proposal'
      ? [{ id: 'approve', label: `Approve${withNotes}`, hotkey: 'a', isPrimary: count === 0, does: { kind: 'approve' } }]
      : content.kind === 'report'
        ? [{ id: 'done', label: `Done${withNotes}`, hotkey: 'e', isPrimary: count === 0, does: { kind: 'acknowledge' } }]
        : content.kind === 'options'
          ? content.options.map((option, index) => ({ id: `option${index}`, label: `Pick option ${index + 1}${withNotes}`, ...(index < 9 ? { hotkey: `${index + 1}` } : {}), isPrimary: false, does: { kind: 'option' as const, option: option.title } }))
          : [{ id: 'answer', label: 'Answer', isPrimary: count === 0, does: 'answer' as const }]
  const reject: Action[] = content.kind === 'report' ? [] : [{ id: 'reject', label: `Reject${withNotes}`, hotkey: 'x', isPrimary: false, does: { kind: 'reject' } }]
  return [...request, ...closing, ...reject]
}

export type Node =
  | { readonly type: 'problem'; readonly path: string; readonly number: string; readonly problem: Problem }
  | { readonly type: 'solution'; readonly path: string; readonly number: string; readonly label: 'Solution' | 'Option'; readonly solution: Solution }
  | { readonly type: 'change'; readonly path: string; readonly number: string; readonly change: { readonly title: string; readonly drawing?: Drawing | undefined; readonly evidence: readonly string[] } }

function letter(index: number): string {
  const own = String.fromCharCode(65 + (index % 26))
  return index < 26 ? own : `${letter(Math.floor(index / 26) - 1)}${own}`
}

function numberUnder(parent: string, index: number): string {
  if (parent === '') return `${index + 1}`
  return /\d$/.test(parent) ? `${parent}${letter(index)}` : `${parent}${index + 1}`
}

function problemNodes(list: readonly Problem[], parentPath: string, parentNumber: string, offset = 0, part = 'p'): Node[] {
  return list.map((problem, index) => ({ type: 'problem' as const, path: parentPath === '' ? `${part}${index}` : `${parentPath}.${part}${index}`, number: numberUnder(parentNumber, offset + index), problem }))
}

export function childrenOf(node: Node): Node[] {
  if (node.type === 'change') return []
  if (node.type === 'problem') {
    const { solution, problems: nested = [] } = node.problem
    return [...(solution === undefined ? [] : [{ type: 'solution' as const, path: `${node.path}.s`, number: node.number, label: 'Solution' as const, solution }]), ...problemNodes(nested, node.path, node.number, solution?.problems?.length ?? 0)]
  }
  return problemNodes(node.solution.problems ?? [], node.path, node.number)
}

export function rootsOf(content: Content): Node[] {
  if (content.kind === 'question') return []
  if (content.kind === 'proposal') return problemNodes(content.problems, '', '')
  if (content.kind === 'options') return content.options.map((solution, index) => ({ type: 'solution' as const, path: `o${index}`, number: `${index + 1}`, label: 'Option' as const, solution }))
  return [...content.changes.map((change, index) => ({ type: 'change' as const, path: `c${index}`, number: `${index + 1}`, change })), ...problemNodes(content.open ?? [], '', '', 0, 'u')]
}

export const ideasOf = (node: Node): readonly Idea[] => (node.type === 'change' ? [] : node.type === 'problem' ? node.problem.ideas : node.solution.ideas)

export function headingOf(node: Node): string {
  const kind = node.type === 'solution' ? node.label : node.type === 'problem' ? (node.path.startsWith('u') ? 'Left open' : 'Problem') : 'Change'
  return `${kind} ${node.number}`
}

export const nodeTitle = (node: Node) => (node.type === 'change' ? node.change.title : node.type === 'problem' ? node.problem.title : node.solution.title)

function pathsOf(content: Content): Set<string> {
  const paths = new Set(['', 'goal', 'why'])
  const ideas = (parent: string, list: readonly Idea[]) =>
    list.forEach((idea, index) => {
      paths.add(`${parent}.i${index}`)
      if (idea.drawing !== undefined) paths.add(`${parent}.i${index}.d`)
    })
  if (content.kind === 'options') {
    paths.add('problem')
    ideas('problem', content.problem.ideas)
  }
  const walk = (node: Node) => {
    paths.add(node.path)
    ideas(node.path, ideasOf(node))
    if (node.type === 'change') {
      paths.add(`${node.path}.e`)
      if (node.change.drawing !== undefined) paths.add(`${node.path}.d`)
    }
    childrenOf(node).forEach(walk)
  }
  rootsOf(content).forEach(walk)
  return paths
}

export function noteOn(item: Item, person: Person, path: string): Note | undefined {
  if (!pathsOf(contentOf(item)).has(path)) return undefined
  return person.notes.findLast((note) => note.path === path && note.kept === undefined && note.revision <= revisionOf(item))
}

export function earlierNotes(item: Item, person: Person): Note[] {
  return person.notes.filter((note) => note.kept !== undefined || noteOn(item, person, note.path) !== note)
}

export function closingLines(item: Summary, closing: Answer | Withdrawal, senders: Senders): string[] {
  if (closing.kind === 'withdraw') return [`${senderTitle(closing.by.session, closing.by.agent, item.project, senders)} withdrew it: ${closing.words}`]
  const picked = closing.option === undefined ? [] : [`Picked "${closing.option}"`]
  const words = closing.words === undefined ? [] : [closing.words]
  const notes = (closing.corrections ?? []).map((note) => `✎ ${note.target}: ${note.words}`)
  return [...picked, ...words, ...notes]
}

export function drawingLabel(drawing: Drawing): string {
  if (drawing.kind === 'files') return `Files: ${drawing.files.map((file) => file.path).join(', ')}`
  if (drawing.kind === 'api') return `API: ${drawing.path}`
  if (drawing.kind === 'diff') return `Diff: ${drawing.path}:${drawing.startLine}`
  if (drawing.kind === 'table') return `Data: ${drawing.table}`
  if (drawing.kind === 'diagram') return 'Diagram'
  if (drawing.kind === 'page') return `Page: ${drawing.title}`
  return `Example: ${drawing.language}`
}
