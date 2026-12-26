import { optionsOf, wordsOf, type OptionsFile } from '@cmodjs/core/artifacts.js'
import { useQuery } from '@tanstack/react-query'
import { Check, ChevronDown, MessageSquare } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import type { AnsweredOn, Artifact, ArtifactAnswer } from '../../shared/artifacts.js'
import { answerIn, commentOf, isAnswered, isPicked, itemsIn, optionsDraft, otherOf, standing, versionShown, withItem, withPick, wrote, type Items, type Question } from '../../shared/options.js'
import { useDrafts } from '../lib/drafts.js'
import { useShown } from '../lib/pending.js'
import { queries } from '../lib/query.js'
import { sendAnswer } from '../lib/send.js'
import { cn } from '../lib/utils.js'
import { Loading } from './loading.js'
import { Markdown } from './markdown.js'
import { ClockTime } from './time.js'
import { Button } from './ui/button.js'
import { Textarea } from './ui/textarea.js'

const none: readonly ArtifactAnswer[] = []

/** The answers a person sent from an artifact, the oldest first. */
export const useAnswers = (id: string, enabled = true): readonly ArtifactAnswer[] => useShown({ ...queries.artifactAnswers(id), enabled }).data ?? none

export type Answered = {
  readonly version: number
  readonly items: Items
  /** The answer that stands here as it was sent, or none while the person picks. */
  readonly sent: ArtifactAnswer | undefined
  /** The last answer, which was sent on an earlier version. */
  readonly before: ArtifactAnswer | undefined
  readonly look: (version: number) => void
  readonly write: (items: Items) => void
}

/** Which version of an agent's options a person sees, and what stands in it. */
export function useAnswered(id: string, newest: number, isOptions: boolean): Answered {
  const answers = useAnswers(id, isOptions)
  const [looked, look] = useState<number>()
  const version = useDrafts(({ drafts }) => looked ?? versionShown(id, newest, drafts, answers))
  const key = optionsDraft(id, version)
  const draft = useDrafts(({ drafts }) => drafts[key]?.text ?? '')
  const { items, sent } = standing(draft, answers, version)
  const last = answers.at(-1)
  return { version, items, sent, before: sent === undefined && last?.version !== version ? last : undefined, look, write: (next) => useDrafts.getState().write(key, JSON.stringify(next)) }
}

const titleButton = 'shrink-0 rounded-md px-1.5 py-1 hover:bg-accent hover:text-foreground'

/** What stands on the title line of an agent's options: when they were answered, and the way to answer again. */
export function OptionsState({ answered: { version, items, sent, before, look, write } }: { readonly answered: Answered }) {
  if (sent !== undefined)
    return (
      <>
        <span className="shrink-0">Sent <ClockTime at={sent.createdAt} /></span>
        <button type="button" onClick={() => (look(version), write(items))} className={titleButton}>
          Answer again
        </button>
      </>
    )
  if (before === undefined) return null
  return (
    <button type="button" onClick={() => look(before.version)} className={titleButton}>
      Sent <ClockTime at={before.createdAt} />
    </button>
  )
}

export function Box({ isOn, isMany = false }: { readonly isOn: boolean; readonly isMany?: boolean }) {
  return <span aria-hidden className={cn('grid size-4 shrink-0 place-items-center border', isMany ? 'rounded-[4px]' : 'rounded-full', isOn ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground')}>{isOn && <Check className="size-3" strokeWidth={3} />}</span>
}

export const optionList = 'overflow-hidden rounded-[10px] border border-border *:not-first:border-t *:not-first:border-border'

function Option({ question, at, option, items, isSent, isOpen, onOpen, onWrite }: { readonly question: Question; readonly at: number; readonly option: number; readonly items: Items; readonly isSent: boolean; readonly isOpen: boolean; readonly onOpen: () => void; readonly onWrite: (items: Items) => void }) {
  const { label, description, preview } = question.options[option] as Question['options'][number]
  const isMany = question.multiSelect === true
  const isOn = isPicked(items, at, option)
  const item = commentOf(at, option)
  const comment = wrote(items, item)
  const opens = preview !== undefined || !isSent
  return (
    <div className={cn(isOn && 'bg-primary/6')}>
      <div className="flex">
        <button type="button" role={isMany ? 'checkbox' : 'radio'} aria-checked={isOn} aria-label={label} disabled={isSent} onClick={() => onWrite(withPick(items, question, at, option))} className="grid w-11 shrink-0 cursor-pointer place-items-center disabled:cursor-default">
          <Box isOn={isOn} isMany={isMany} />
        </button>
        <button type="button" aria-expanded={isOpen} disabled={!opens} onClick={onOpen} className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-2.5 py-2.5 pr-3 text-left disabled:cursor-default">
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{label}</span>
            {description !== undefined && description !== '' && <span className="block text-[13.5px] leading-snug text-muted-foreground">{description}</span>}
            {isSent && comment !== '' && <span className="mt-1 block border-l-2 border-border pl-2 text-[13.5px] leading-snug whitespace-pre-wrap">{comment}</span>}
          </span>
          {!isSent && !isOpen && comment !== '' && <MessageSquare className="size-4 shrink-0 text-muted-foreground" aria-label="Has a comment" />}
          {opens && <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground transition-transform', isOpen && 'rotate-180')} aria-hidden />}
        </button>
      </div>
      {isOpen && (
        <div className="flex flex-col gap-3 px-3 pb-3 sm:pl-11">
          {preview !== undefined && <Markdown text={preview} />}
          {!isSent && <Textarea rows={1} value={items[item] ?? ''} onChange={(event) => onWrite(withItem(items, item, event.target.value))} placeholder="Comment on this option" aria-label={`Comment on ${label}`} className="[&_textarea]:resize-none" />}
        </div>
      )}
    </div>
  )
}

function Review({ options: { questions }, items, onGo }: { readonly options: OptionsFile; readonly items: Items; readonly onGo: (tab: number) => void }) {
  return (
    <div className={optionList}>
      {questions.map((question, at) => (
        <button key={at} type="button" onClick={() => onGo(at)} className="block w-full cursor-pointer px-3 py-2.5 text-left hover:bg-foreground/4">
          <span className="block text-[13px] text-muted-foreground">{question.question}</span>
          {isAnswered(items, question, at) ? <span className="block whitespace-pre-wrap">{answerIn(items, question, at)}</span> : <span className="block text-destructive">No answer yet</span>}
          {question.options.map(({ label }, option) => wrote(items, commentOf(at, option)) !== '' && <span key={option} className="block text-[13.5px] whitespace-pre-wrap text-muted-foreground">{label}: {wrote(items, commentOf(at, option))}</span>)}
        </button>
      ))}
    </div>
  )
}

/** An agent's options, as Claude Code's question tool draws them: a tab for each question, and one to look over the answers and submit them. */
function Questions({ options, answered: { items, sent, write }, onSubmit }: { readonly options: OptionsFile; readonly answered: Answered; readonly onSubmit: (() => void) | undefined }) {
  const { questions } = options
  const [chosen, setChosen] = useState(0)
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set())
  const isSent = sent !== undefined
  const hasTabs = questions.length > 1
  const isReviewed = hasTabs && !isSent
  const tab = Math.min(chosen, isReviewed ? questions.length : questions.length - 1)
  const question = questions[tab]
  const count = questions.filter((each, at) => isAnswered(items, each, at)).length
  const toggle = (key: string) => setOpen((before) => (before.has(key) ? new Set([...before].filter((each) => each !== key)) : new Set([...before, key])))
  const submit = onSubmit !== undefined && (
    <Button type="button" size="sm-touch" disabled={count === 0} onClick={() => (setChosen(0), setOpen(new Set()), onSubmit())}>
      Submit
    </Button>
  )
  const tabOf = (at: number, children: ReactNode) => (
    <button key={at} type="button" role="tab" aria-selected={tab === at} onClick={() => setChosen(at)} className={cn('flex min-h-8.5 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[13.5px] font-medium', tab === at ? 'bg-accent text-foreground' : 'text-muted-foreground hover:text-foreground')}>
      {children}
    </button>
  )
  return (
    <div className="flex flex-col gap-3">
      {hasTabs && (
        <div role="tablist" className="flex flex-wrap gap-1">
          {questions.map((each, at) => tabOf(at, <><Box isOn={isAnswered(items, each, at)} isMany />{each.header}</>))}
          {isReviewed && tabOf(questions.length, 'Submit')}
        </div>
      )}
      <div className="text-[16px] leading-snug font-semibold">{question?.question ?? 'Review your answers'}</div>
      {question === undefined ? (
        <Review options={options} items={items} onGo={setChosen} />
      ) : (
        <>
          <div role={question.multiSelect === true ? 'group' : 'radiogroup'} aria-label={question.question} className={optionList}>
            {question.options.map((_, option) => (
              <Option key={`${tab} ${option}`} question={question} at={tab} option={option} items={items} isSent={isSent} isOpen={open.has(`${tab} ${option}`)} onOpen={() => toggle(`${tab} ${option}`)} onWrite={write} />
            ))}
          </div>
          {!isSent && <Textarea key={tab} rows={1} value={items[otherOf(tab)] ?? ''} onChange={(event) => write(withItem(items, otherOf(tab), event.target.value))} placeholder="Something else" aria-label="Something else" className="[&_textarea]:resize-none" />}
          {isSent && wrote(items, otherOf(tab)) !== '' && <p className="border-l-2 border-border pl-2 whitespace-pre-wrap">{wrote(items, otherOf(tab))}</p>}
        </>
      )}
      {!isSent && (
        <div className="flex min-h-9 items-center gap-3 text-[13.5px] text-muted-foreground">
          <span className="flex-1">{hasTabs && (count === questions.length ? `All ${count} answered` : `${count} of ${questions.length} answered`)}</span>
          {question !== undefined && hasTabs ? (
            <Button type="button" size="sm-touch" onClick={() => setChosen(tab + 1)}>
              Next
            </Button>
          ) : (
            submit
          )}
        </div>
      )}
    </div>
  )
}

/** The version of an agent's options a person is on, with what they picked in it. */
export function Options({ artifact, answered, on }: { readonly artifact: Artifact; readonly answered: Answered; readonly on: AnsweredOn | null }) {
  const { version, items, sent, look } = answered
  const isNewest = version === artifact.version
  const read = useQuery({ ...queries.artifactVersion(artifact.id, version), enabled: !isNewest })
  const text = isNewest ? artifact.text : read.data?.text
  const options = useMemo(() => (text === undefined ? undefined : optionsOf(text)), [text])
  const submit = () => {
    if (options === undefined || on === null) return
    look(version)
    void sendAnswer({ artifact: artifact.id, version, on, text: wordsOf(options, items), items, draft: optionsDraft(artifact.id, version) }).catch(() => undefined)
  }
  return (
    <div className="flex flex-col gap-2 text-[15px]">
      {!isNewest && (
        <button type="button" onClick={() => look(artifact.version)} className="self-start text-[13.5px] text-primary hover:underline">
          Open the newer version
        </button>
      )}
      {options === undefined ? read.isError ? <p className="text-destructive">{read.error.message}</p> : <Loading /> : <Questions key={`${version} ${sent?.id ?? ''}`} options={options} answered={answered} onSubmit={on === null ? undefined : submit} />}
    </div>
  )
}
