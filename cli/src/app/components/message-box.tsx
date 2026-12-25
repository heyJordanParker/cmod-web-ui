import { agentIn } from '../../shared/direct.js'
import { useQueries, useQuery } from '@tanstack/react-query'
import { EditorContent } from '@tiptap/react'
import { memo, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { useStore } from 'zustand'
import type { Known } from '../../shared/known.js'
import { refsIn } from '../../shared/mentions.js'
import type { Picks } from '../../shared/picks.js'
import type { Audience } from '../../shared/skills.js'
import { openBox, type Box, type Knows } from '../lib/box.js'
import { draftText, followDraft, useDrafts } from '../lib/drafts.js'
import { tellFault } from '../lib/faults.js'
import { useNames } from '../lib/names.js'
import { countPick } from '../lib/picks.js'
import { isPlainBox, keepPlain } from '../lib/plain-box.js'
import { queries } from '../lib/query.js'
import { titleOf } from '../lib/text.js'
import { cn } from '../lib/utils.js'
import type { Attachments } from './attach.js'
import { BlockKeys, canLink, FormatBar } from './format-bar.js'
import { useDirectory, useMentionables } from './mention.js'
import { Part, PlainBox } from './part.js'
import { AttachmentNode } from './pill.js'
import { Quote } from './quote.js'
import { SuggestionList } from './suggestion-list.js'

type Titled = Parameters<typeof titleOf>

/** A thread's title, made once for each version of its post and for the names in use, because every session's news comes with the same ones. */
const titles = new WeakMap<object, { readonly named: string; readonly title: string }>()

function titleIn(message: { readonly text: string; readonly references?: Titled[2] }, sessions: Titled[1], named: string): string {
  const kept = titles.get(message)
  if (kept?.named === named) return kept.title
  const title = titleOf(message.text, sessions, message.references)
  titles.set(message, { named, title })
  return title
}

function useKnown(): Known {
  const names = useDirectory()
  const sessions = useMentionables()
  const channels = useQuery(queries.channels()).data
  const threads = useQuery(queries.threads([], [])).data
  const named = useMemo(() => JSON.stringify(sessions.map(({ id, agent, title }) => [id, agent, title])), [sessions])
  return useMemo(
    () => ({
      names,
      sessions,
      channels: (channels ?? []).flatMap((each) => (agentIn(each.channel) === undefined ? [each.channel] : [])),
      threads: (threads?.threads ?? []).map((each) => ({ id: each.message.id, channel: each.message.channel, title: titleIn(each.message, sessions, named), at: (each.last ?? each.message).createdAt, stage: each.message.labels['stage'] })),
    }),
    [names, sessions, named, channels, threads],
  )
}

const threadsIn = (text: string) => [...new Set(refsIn(text).flatMap((ref) => (ref.kind === 'thread' ? [ref.id] : [])))]

/** The titles of the threads a draft names, which the list of threads may not hold. */
function useTitles(draft: string, { sessions, threads }: Known): ReadonlyMap<string, string> {
  const named = useDrafts((state) => threadsIn(state.drafts[draft]?.text ?? '').join(' '))
  const ids = named === '' ? [] : named.split(' ').filter((id) => !threads.some((each) => each.id === id))
  const posts = useQueries({ queries: ids.map((id) => queries.post(id)) })
  const titles = JSON.stringify(ids.map((id, index) => {
    const post = posts[index]?.data?.post
    return [id, post === undefined ? '' : titleOf(post.text, sessions, post.references)]
  }))
  return useMemo(() => new Map(JSON.parse(titles) as [string, string][]), [titles])
}

const noPicks: Picks = {}

function useKnows(draft: string, audience: Audience): Knows {
  const known = useKnown()
  const titles = useTitles(draft, known)
  const skills = useQuery(queries.skills()).data
  const workers = useNames()
  const picks = useQuery(queries.picks()).data ?? noPicks
  const reads = JSON.stringify(audience)
  return useMemo(() => ({ known, titles, skills, workers, picks, audience: JSON.parse(reads) as Audience }), [known, titles, skills, workers, picks, reads])
}

const isTouch = () => matchMedia('(pointer: coarse)').matches

const Placeholder = ({ box, words }: { readonly box: Box; readonly words: string }) =>
  useStore(box.look, ({ isEmpty }) => isEmpty) && (
    <span aria-hidden className="message-box pointer-events-none absolute inset-x-0 top-0 truncate px-1.5 text-muted-foreground/70">
      {words}
    </span>
  )

function Formats({ box }: { readonly box: Box }) {
  const isShown = useStore(box.look, ({ isFocused, isLinking, isEmpty }) => isFocused || isLinking || (isTouch() && !isEmpty))
  const isLinking = useStore(box.look, (look) => look.isLinking)
  return isShown && <FormatBar editor={box.editor} isTouch={isTouch()} isLinking={isLinking} setLinking={box.link} />
}

/** It holds nothing of the text, so it is never drawn for a letter. */
const Content = memo(EditorContent)

type MessageBoxProps = { readonly draft: string; readonly placeholder: string; readonly audience: Audience; readonly id?: string; readonly className?: string; readonly isFocusedFirst?: boolean; readonly attached?: Attachments; /** Runs after each letter. */ readonly onType?: () => void }

function OpenBox({ draft, placeholder, audience, id, className, isFocusedFirst = false, attached, onType }: MessageBoxProps) {
  const knows = useKnows(draft, audience)
  const [wasFocused, setWasFocused] = useState(isFocusedFirst)
  const typed = useRef(onType)
  useEffect(() => void (typed.current = onType))
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [box, setBox] = useState<Box | undefined>(() => {
    const text = draftText(draft)
    if (isPlainBox(draft, text)) return undefined
    try {
      return openBox({
        text,
        knows,
        id,
        isFocusedFirst,
        canLink,
        label: placeholder,
        className: cn('message-box max-h-72 min-h-12 overflow-y-auto px-1.5', className),
        drawn: [BlockKeys, Quote, AttachmentNode],
        onPick: countPick,
        onWrite: (next) => {
          useDrafts.getState().write(draft, next)
          typed.current?.()
        },
        onFail: (error, left, hadCursor) => {
          keepPlain(draft, left)
          useDrafts.getState().write(draft, left)
          setWasFocused(hadCursor)
          setBox(undefined)
          tellFault('a message box', error)
        },
      })
    } catch (error) {
      keepPlain(draft, text)
      tellFault('a message box', error)
      return undefined
    }
  })
  useEffect(() => {
    if (box === undefined) return
    clearTimeout(closing.current)
    box.enter(draftText(draft), false)
    const leave = followDraft(draft, box.enter)
    return () => {
      leave()
      // React's development build runs an effect twice, so a box closes only once nothing opened it again.
      closing.current = setTimeout(box.close)
    }
  }, [box, draft])
  useEffect(() => box?.know(knows), [box, knows])
  useEffect(() => box?.editor.view.dom.setAttribute('aria-label', placeholder), [box, placeholder])
  useImperativeHandle(attached?.box, () => ({ put: (files, at) => box?.put(files, at), takeOut: (file) => box?.takeOut(file) }), [box])
  if (box === undefined) return <PlainBox draft={draft} label={placeholder} isFocusedFirst={wasFocused} />
  return (
    <div className="relative" data-message-box>
      <Placeholder box={box} words={placeholder} />
      <Content editor={box.editor} />
      <Formats box={box} />
      <SuggestionList box={box} knows={knows} />
    </div>
  )
}

/** The box a draft is written in. Its editor holds the text, and what React draws stands around it. */
export const MessageBox = (props: MessageBoxProps) => (
  <Part name="a message box" of={props.draft} plain={() => <PlainBox draft={props.draft} label={props.placeholder} />}>
    <OpenBox key={props.draft} {...props} />
  </Part>
)
