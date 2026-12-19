import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { api, read } from './api.js'
import { queries, queryClient } from './query.js'

type Typed = { readonly key: string; readonly text: string }

function keep({ key, text }: Typed): void {
  const { queryKey } = queries.drafts()
  void queryClient.cancelQueries({ queryKey })
  queryClient.setQueryData(queryKey, (drafts) => {
    const { [key]: _old, ...rest } = drafts ?? {}
    return text.trim() === '' ? rest : { ...rest, [key]: text }
  })
  void read(api.board.drafts.$put({ json: { key, text } })).catch(() => queryClient.invalidateQueries({ queryKey }))
}

export function useDraft(key: string) {
  const drafts = useQuery(queries.drafts())
  const [typed, setTyped] = useState<Typed | null>(null)
  const unsaved = useRef<Typed | null>(null)
  const save = () => {
    const pending = unsaved.current
    unsaved.current = null
    if (pending !== null) keep(pending)
  }
  useEffect(() => {
    if (typed === null) return
    unsaved.current = typed
    const timer = setTimeout(() => {
      save()
      setTyped(null)
    }, 400)
    return () => clearTimeout(timer)
  }, [typed])
  useEffect(() => save, [key])
  const text = typed?.key === key ? typed.text : (drafts.data?.[key] ?? '')
  return {
    text,
    setText: (value: string) => setTyped({ key, text: value }),
    clear: () => {
      unsaved.current = { key, text: '' }
      setTyped(null)
      save()
    },
  }
}
