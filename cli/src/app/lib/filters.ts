import { useQueries } from '@tanstack/react-query'
import { endOf, type BoardThreads, type Rule } from '../../shared/board.js'
import { usePending, useShown, withPending } from './pending.js'
import { queries } from './query.js'

export type Listed = BoardThreads['threads'][number]

const activity = (each: Listed) => (each.last ?? each.message).createdAt

export function useFilterThreads(rules: readonly Rule[], { showFinished = false, isWhole = false, hideReminded = false }: { readonly showFinished?: boolean; /** Whether open and closed threads stand in one list. */ readonly isWhole?: boolean; readonly hideReminded?: boolean } = {}) {
  usePending()
  const marks = useShown({ ...queries.readMarks(), enabled: hideReminded })
  const now = new Date().toISOString()
  const reminded = new Set(hideReminded ? (marks.data ?? []).filter((mark) => mark.snoozed !== null && mark.snoozed > now).map((mark) => mark.thread) : [])
  return useQueries({
    queries: rules.map((rule) => withPending(queries.threads(rule.channels, rule.labels))),
    combine: (answers) => {
      const byId = new Map<string, Listed>()
      for (const answer of answers) for (const each of answer.data?.threads ?? []) if (!reminded.has(each.message.id)) byId.set(each.message.id, each)
      const all = [...byId.values()].sort((a, b) => activity(b).localeCompare(activity(a)))
      const closed = all.filter((each) => endOf(each.message) !== undefined)
      const open = all.filter((each) => endOf(each.message) === undefined)
      return {
        threads: isWhole ? all : showFinished ? closed : open,
        counts: { open: open.length, closed: closed.length },
        isPending: answers.some((answer) => answer.isPending),
        isPlaceholder: answers.some((answer) => answer.isPlaceholderData),
        error: answers.find((answer) => answer.error !== null)?.error ?? null,
      }
    },
  })
}

export const sameRules = (a: readonly Rule[], b: readonly Rule[]) => JSON.stringify(a) === JSON.stringify(b)
