import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { timeLabel } from '@cmodjs/core/references.js'
import type { Command } from '../../shared/command-line.js'
import { channelLabel } from '../../shared/direct.js'
import { placesIn } from '../../shared/held-words.js'
import { queries, queryClient } from './query.js'
import { plainOf } from './text.js'

/** What a search on the server found. Its line holds the words, and is null until the server read it. */
export type Found = Command & { readonly line?: string | null; readonly near?: readonly string[] }

export type FoundGroup = { readonly name: string; readonly rows: readonly Found[]; readonly isPending?: boolean; readonly problem?: string | undefined }

const pauseMs = 120

const leastLetters = 2

/** The row that searches conversations. cmod needs seconds for it, so it runs when a person asks and not while they type. */
export const conversationsRow = 'search-conversations'

/** The words once the person paused, so a search runs for a word and not for each letter of it. */
function usePaused(typed: string): string {
  const [paused, setPaused] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setPaused(typed), pauseMs)
    return () => clearTimeout(timer)
  }, [typed])
  return paused
}

/** A line as plain words, or as written when the words stand in the address of a link. */
const saidIn = (line: string, query: string, near: readonly string[] = []) => {
  const said = plainOf(line, [])
  return placesIn(said, query, near).length > 0 ? said : line.replace(/\[([^\]]*)\]\(([^)]*)\)/g, '$1 $2').trim()
}

const place = (id: string, label: string, group: string, hint: string, run: () => unknown): Found => ({ id, label, group, hint, slots: [], isPlace: true, run })

/** The posts and files that hold what is typed, and the conversations once they are asked for. Rows of the words before stay while they still hold them. */
export function useFound(query: string, inConversations: string, isListed: (thread: string) => boolean): readonly FoundGroup[] {
  const navigate = useNavigate()
  const typed = query.trim()
  const asked = usePaused(typed)
  const isLong = typed.length >= leastLetters
  const enabled = isLong && asked.length >= leastLetters
  const files = useQuery({ ...queries.filesWith(asked), enabled, placeholderData: keepPreviousData })
  const posts = useQuery({ ...queries.postsWith(asked), enabled, placeholderData: keepPreviousData })
  const { threads = [], near = [] } = posts.data ?? {}
  const isOld = asked !== typed || posts.isPlaceholderData
  const isOldFiles = asked !== typed || files.isPlaceholderData
  const lineQuery = queries.linesHolding(asked, threads.map(({ id }) => id), near)
  const lines = useQuery({ ...lineQuery, enabled: isLong && !isOld && threads.length > 0 })
  const isAsked = isLong && inConversations === typed
  const conversations = useQuery({ ...queries.conversationsWith(typed), enabled: isAsked })
  if (!isLong) return []
  const stillHolds = (text: string, isBefore: boolean) => !isBefore || placesIn(text, typed).length > 0
  /** Opens the thread at once, and moves it to the words once their post is known, unless the person went elsewhere by then. */
  const openPost = async (id: string, channel: string) => {
    const known = lines.data?.[id]
    const at = known === undefined || known.post === id ? {} : { at: known.post }
    await navigate({ to: '/board', search: { channel, thread: id, ...at } })
    if (known !== undefined) return
    const held = await queryClient.fetchQuery(lineQuery).then((found) => found[id], () => undefined)
    if (held === undefined || held.post === id) return
    const isStill = () => {
      const now = new URLSearchParams(window.location.search)
      return now.get('thread') === id && now.get('at') === null
    }
    if (isStill()) await navigate({ to: '/board', search: { channel, thread: id, at: held.post }, replace: true })
  }
  // The files stand over the posts, so no post is drawn before them.
  const isFilesKnown = !files.isPending
  return [
    {
      name: 'Files',
      rows: (files.data ?? [])
        .filter(({ name, folder }) => stillHolds(`${folder}/${name}`, isOldFiles))
        .map(({ path, name, folder }) => place(`file:${path}`, name, 'Files', folder, () => navigate({ to: '.', search: (before) => ({ ...before, file: path, from: undefined, diff: undefined, version: undefined }) }))),
    },
    {
      name: 'Posts',
      isPending: isOld || posts.isPending || !isFilesKnown,
      problem: isOld ? undefined : posts.error?.message,
      rows: !isFilesKnown
        ? []
        : threads
            .filter(({ id, title }) => !isListed(id) && stillHolds(title, isOld))
            .map(({ id, channel, title, at }) => {
              const held = lines.data?.[id]
              return { ...place(`post:${id}`, title, 'Posts', `${channelLabel(channel)} · ${timeLabel(at)}`, () => openPost(id, channel)), line: held === undefined && !lines.isError ? null : saidIn(held?.line ?? '', asked, near), near }
            }),
    },
    {
      name: 'Conversations',
      isPending: isAsked && conversations.isPending,
      problem: isAsked ? (conversations.error?.message ?? (conversations.data?.length === 0 ? 'No conversation holds these words.' : undefined)) : undefined,
      rows: isAsked
        ? (conversations.data ?? []).map(({ id, session, title, at, line, near: nearby }) => ({ ...place(`message:${session}/${id}`, plainOf(title, []), 'Conversations', timeLabel(at), () => navigate({ to: '/sessions/$id', params: { id: session }, search: { at: id } })), line: saidIn(line, typed, nearby), near: nearby }))
        : [{ id: conversationsRow, label: `Search conversations for “${typed}”`, group: 'Conversations', slots: [], run: () => undefined }],
    },
  ]
}
