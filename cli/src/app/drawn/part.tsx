import { useMutation, useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { z } from 'zod'
import type { PressInput, UiPart } from '../../shared/schemas.js'
import { api, read } from '../lib/api.js'
import { queries, queryClient } from '../lib/query.js'
import { AppFrame } from './app-frame.js'
import { Drawn } from './element.js'

const client = `browser-${crypto.randomUUID()}`

const showEveryMs = 5_000

const columnPixels = 7.6

const appSchema = z.object({ app: z.object({ uri: z.string(), fallback: z.string() }) })

function useColumns() {
  const [columns, setColumns] = useState(100)
  const observer = useRef<ResizeObserver | undefined>(undefined)
  const ref = useCallback((element: HTMLDivElement | null) => {
    observer.current?.disconnect()
    if (element === null) return
    observer.current = new ResizeObserver(([entry]) => {
      if (entry === undefined) return
      setColumns(Math.max(40, Math.min(240, Math.round(entry.contentRect.width / columnPixels / 10) * 10)))
    })
    observer.current.observe(element)
  }, [])
  return [columns, ref] as const
}

function useShown(place: string, part: Pick<UiPart, 'mod' | 'id'>) {
  useEffect(() => {
    const show = (parts: readonly Pick<UiPart, 'mod' | 'id'>[]) => void api.ui[':place'].show.$post({ param: { place }, json: { client, parts: [...parts], isHost: false } }).catch(() => undefined)
    show([part])
    const timer = setInterval(() => show([part]), showEveryMs)
    return () => {
      clearInterval(timer)
      show([])
    }
  }, [place, part.mod, part.id])
}

export function PartView({ place, part }: { readonly place: string; readonly part: Pick<UiPart, 'mod' | 'id' | 'title'> }) {
  const [columns, ref] = useColumns()
  const drawing = useQuery({ ...queries.drawing(place, part.mod, part.id, columns), placeholderData: (previous) => previous })
  useShown(place, part)
  const press = useMutation({
    mutationFn: ({ handler, input }: { readonly handler: number; readonly input: PressInput }) => read(api.ui[':place'].press.$post({ param: { place }, json: { handler, input } })),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['drawing', place, part.mod, part.id] }),
  })
  const app = appSchema.safeParse(drawing.data?.drawing)
  return (
    <div ref={ref} className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-4">
        {press.isError && <p className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-danger">{press.error.message}</p>}
        {drawing.isPending && <p className="text-muted">Drawing {part.title}…</p>}
        {drawing.isError && <p className="text-danger">{drawing.error.message}</p>}
        {app.success ? (
          <AppFrame place={place} mod={part.mod} uri={app.data.app.uri} title={part.title} />
        ) : (
          drawing.data !== undefined && drawing.data.drawing !== null && <Drawn drawing={drawing.data.drawing} press={(handler, input) => press.mutate({ handler, input })} />
        )}
      </div>
    </div>
  )
}
