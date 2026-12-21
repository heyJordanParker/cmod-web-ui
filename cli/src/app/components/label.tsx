import { useMutation } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import type { BoardMessage } from '../../shared/board.js'
import { labelDefinitions } from '../../shared/labels.js'
import { api, read } from '../lib/api.js'
import { queryClient } from '../lib/query.js'
import { PostButton, type Press } from './press.js'

const filterBy = (word: string) => ({ rules: [{ channels: [], labels: [word] }] })

export function Hashtag({ word }: { readonly word: string }) {
  return (
    <Link to="/board" search={filterBy(word)} className="rounded-sm bg-needs/12 px-0.5 font-medium text-needs no-underline hover:bg-needs/20">
      #{word}
    </Link>
  )
}

const definedOf = (message: BoardMessage) => Object.keys(message.labels).flatMap((key) => (labelDefinitions[key] === undefined ? [] : [{ key, ...labelDefinitions[key] }]))

export function LabelPills({ message }: { readonly message: BoardMessage }) {
  return definedOf(message).map(({ key, name, description }) => (
    <Link key={key} to="/board" search={filterBy(key)} title={description} className="shrink-0 self-center rounded-md bg-needs/15 px-1.5 py-px text-[11px] font-semibold text-needs no-underline hover:bg-needs/25">
      {name}
    </Link>
  ))
}

export function LabelButtons({ message }: { readonly message: BoardMessage }) {
  const buttons = message.by.actor === 'person' ? [] : definedOf(message).flatMap((each) => each.buttons)
  if (buttons.length === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-1.5 pt-1">
      {buttons.map((label) => (
        <PostButton key={label}>{label}</PostButton>
      ))}
    </div>
  )
}

export function useBoardPress(message: BoardMessage, thread: string): Press {
  const answer = useMutation({
    mutationFn: (text: string) => read(api.board.threads[':id'].replies.$post({ param: { id: thread }, json: { text } })),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['board', 'thread', thread] }),
  })
  return { answer: (label) => answer.mutate(message.by.actor === 'person' ? label : `@[${message.by.actor}] ${label}`), isPending: answer.isPending }
}
