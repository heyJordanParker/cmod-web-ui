export type Waiting = { readonly question: string; readonly choices: readonly string[]; readonly selected: number }

const choiceLine = /^\s{1,6}(❯\s+)?(\d+\.\s+)?(\S.*?)\s*$/

const isChoice = (line: string) => line.trim() !== '' && !line.trimEnd().endsWith('?') && choiceLine.test(line) && !line.includes('│')

export function waitingOf(screen: string): Waiting | null {
  const lines = screen.split('\n')
  const marked = lines.findLastIndex((line) => /^\s{0,6}❯\s+\S/.test(line) && !line.includes('│'))
  if (marked === -1) return null
  let first = marked
  while (first > 0 && isChoice(lines[first - 1] ?? '')) first -= 1
  let last = marked
  while (last < lines.length - 1 && isChoice(lines[last + 1] ?? '')) last += 1
  const choices = lines.slice(first, last + 1).map((line) => choiceLine.exec(line)?.[3] ?? line.trim())
  const question = lines
    .slice(0, first)
    .map((line) => line.trim())
    .filter((line) => line !== '')
    .at(-1)
  return { question: question ?? '', choices, selected: marked - first }
}

export function keysFor(waiting: Waiting, choice: number): string {
  const steps = choice - waiting.selected
  return `${(steps > 0 ? '\u001b[B' : '\u001b[A').repeat(Math.abs(steps))}\r`
}
