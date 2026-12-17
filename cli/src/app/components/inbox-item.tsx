import * as Dialog from '@radix-ui/react-dialog'
import { useQuery } from '@tanstack/react-query'
import { MessageSquarePlus, PencilLine, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Content, Drawing, Idea, Item, Listed, Note, Person, Summary } from '../../shared/inbox.js'
import { cn } from '../lib/cn.js'
import {
  cardStatusOf,
  childrenOf,
  closedWord,
  closingLines,
  closingOf,
  contentOf,
  earlierNotes,
  headingOf,
  ideasOf,
  isWithAgent,
  kindNames,
  nodeTitle,
  noteOn,
  personOf,
  projectName,
  revisionOf,
  rootsOf,
  senderTitle,
  sentCorrections,
  titleOf,
  type Deliveries,
  type Node,
} from '../lib/inbox.js'
import { queries } from '../lib/query.js'
import { ago } from '../lib/time.js'
import { Markdown } from './markdown.js'

export type NoteActions = { readonly keep: (path: string, words: string) => void; readonly drop: (note: Note) => void }

type Reading = {
  readonly item: Item
  readonly person: Person
  readonly isOpen: boolean
  readonly revision: number
  readonly notes: NoteActions
  readonly onFile: (path: string, diff?: string) => void
}

const marks = { add: '+', edit: '~', remove: '−' } as const

const markColor = { add: 'text-working', edit: 'text-warning', remove: 'text-danger' } as const

function Label({ children }: { readonly children: ReactNode }) {
  return <div className="mb-1.5 text-xs font-medium tracking-wide text-faint uppercase">{children}</div>
}

function CodeLines({ lines }: { readonly lines: readonly { readonly mark: '+' | '-' | ' '; readonly text: string; readonly number?: number | undefined }[] }) {
  return (
    <pre className="overflow-x-auto rounded-lg border border-line bg-panel py-2 font-mono text-[12.5px] leading-relaxed">
      {lines.map((line, index) => (
        <div key={index} className={cn('flex px-3', line.mark === '+' && 'bg-working/10 text-working', line.mark === '-' && 'bg-danger/10 text-danger')}>
          {line.number !== undefined && <span className="mr-3 w-8 shrink-0 text-right text-faint select-none">{line.number}</span>}
          <span className="mr-2 w-3 shrink-0 select-none">{line.mark === ' ' ? '' : line.mark}</span>
          <span className="whitespace-pre">{line.text}</span>
        </div>
      ))}
    </pre>
  )
}

const diffLines = (code: string) => code.split('\n').map((line) => ({ mark: (line.startsWith('+') ? '+' : line.startsWith('-') ? '-' : ' ') as '+' | '-' | ' ', text: /^[+\- ]/.test(line) ? line.slice(1) : line }))

function DrawingView({ drawing, path, reading }: { readonly drawing: Drawing; readonly path: string; readonly reading: Reading }) {
  const [openDiff, setOpenDiff] = useState<string | null>(null)
  switch (drawing.kind) {
    case 'files':
      return (
        <div className="overflow-hidden rounded-lg border border-line bg-panel">
          {drawing.files.map((file) => (
            <div key={file.path} className="border-b border-line last:border-b-0">
              <div className="flex items-baseline gap-2 px-3 py-1.5 font-mono text-[12.5px]">
                <span className={cn('w-3 shrink-0', markColor[file.change])}>{marks[file.change]}</span>
                <button type="button" className="shrink-0 text-left text-fg hover:text-accent hover:underline" onClick={() => reading.onFile(file.path, file.diff)}>
                  {file.path}
                </button>
                <span className="min-w-0 truncate font-sans text-[13px] text-faint">{file.note}</span>
                {file.diff !== undefined && (
                  <button type="button" className="ml-auto shrink-0 font-sans text-xs text-muted hover:text-fg" onClick={() => setOpenDiff(openDiff === file.path ? null : file.path)}>
                    {openDiff === file.path ? 'Hide diff' : 'Diff'}
                  </button>
                )}
              </div>
              {openDiff === file.path && file.diff !== undefined && (
                <div className="px-3 pb-2">
                  <CodeLines lines={diffLines(file.diff)} />
                </div>
              )}
            </div>
          ))}
        </div>
      )
    case 'api':
      return (
        <div className="overflow-hidden rounded-lg border border-line bg-panel">
          <button type="button" className="block w-full border-b border-line px-3 py-1.5 text-left font-mono text-xs text-muted hover:text-fg" onClick={() => reading.onFile(drawing.path)}>
            {drawing.path}
          </button>
          {drawing.declarations
            .filter((declaration) => !drawing.changes.some((change) => change.name === declaration.name))
            .map((declaration) => (
              <div key={`${declaration.name}:${declaration.line}`} className="px-3 py-0.5 font-mono text-[12.5px] whitespace-pre text-faint">
                {declaration.header}
              </div>
            ))}
          {drawing.changes.map((change) => (
            <div key={change.name} className="border-t border-line px-3 py-1.5">
              {change.was !== undefined && <div className="font-mono text-[12.5px] whitespace-pre-wrap text-danger line-through">{change.was.header}</div>}
              <div className="flex items-baseline gap-2 font-mono text-[12.5px]">
                <span className={cn('w-3 shrink-0', markColor[change.change])}>{marks[change.change]}</span>
                <span className="whitespace-pre-wrap">{change.signature ?? change.name}</span>
              </div>
              <div className="pl-5 text-[13px] text-faint">{change.note}</div>
            </div>
          ))}
        </div>
      )
    case 'diff': {
      const oldLines = drawing.old === '' ? [] : drawing.old.split('\n')
      const newLines = drawing.new === '' ? [] : drawing.new.split('\n')
      const same = drawing.old === drawing.new
      const start = drawing.startLine - drawing.before.length
      const lines = [
        ...drawing.before.map((text, index) => ({ mark: ' ' as const, text, number: start + index })),
        ...(same
          ? oldLines.map((text, index) => ({ mark: ' ' as const, text, number: drawing.startLine + index }))
          : [...oldLines.map((text, index) => ({ mark: '-' as const, text, number: drawing.startLine + index })), ...newLines.map((text, index) => ({ mark: '+' as const, text, number: drawing.startLine + index }))]),
        ...drawing.after.map((text, index) => ({ mark: ' ' as const, text, number: drawing.startLine + newLines.length + index })),
      ]
      return (
        <div>
          <button type="button" className="mb-1 font-mono text-xs text-muted hover:text-fg" onClick={() => reading.onFile(drawing.path)}>
            {drawing.path}:{drawing.startLine}
          </button>
          <CodeLines lines={lines} />
        </div>
      )
    }
    case 'table':
      return (
        <div className="overflow-hidden rounded-lg border border-line bg-panel font-mono text-[12.5px]">
          <div className="border-b border-line px-3 py-1.5 text-xs text-muted">{drawing.table}</div>
          {drawing.columns.map((column) => (
            <div key={column.name} className="flex items-baseline gap-2 px-3 py-1">
              <span className={cn('w-3 shrink-0', column.change === undefined ? '' : markColor[column.change])}>{column.change === undefined ? '' : marks[column.change]}</span>
              <span className="text-fg">{column.name}</span>
              <span className="text-muted">
                {column.was !== undefined && <span className="mr-1.5 text-danger line-through">{column.was}</span>}
                {column.type}
              </span>
              {column.note !== undefined && <span className="min-w-0 truncate font-sans text-[13px] text-faint">{column.note}</span>}
            </div>
          ))}
        </div>
      )
    case 'diagram':
      return <pre className="overflow-x-auto rounded-lg border border-line bg-panel px-3 py-2 font-mono text-[12px] leading-tight">{drawing.drawn}</pre>
    case 'example':
      return (
        <div className="overflow-hidden rounded-lg border border-line bg-panel">
          <div className="border-b border-line px-3 py-1 text-xs text-faint">{drawing.language}</div>
          <pre className="overflow-x-auto px-3 py-2 font-mono text-[12.5px] leading-relaxed whitespace-pre">{drawing.code}</pre>
        </div>
      )
    case 'page':
      return (
        <iframe
          title={drawing.title}
          sandbox="allow-scripts"
          className="w-full rounded-lg border border-line bg-white"
          style={{ height: drawing.height }}
          src={`/api/inbox/items/${encodeURIComponent(reading.item.id)}/page?revision=${reading.revision + 1}&path=${encodeURIComponent(path)}`}
        />
      )
  }
}

function NoteField({ reading, path, initial, onDone }: { readonly reading: Reading; readonly path: string; readonly initial: string; readonly onDone: () => void }) {
  const [words, setWords] = useState(initial)
  const box = useRef<HTMLTextAreaElement>(null)
  useEffect(() => box.current?.focus(), [])
  useEffect(() => {
    if (words === initial) return
    const timer = setTimeout(() => reading.notes.keep(path, words), 500)
    return () => clearTimeout(timer)
  }, [words, initial, path, reading.notes])
  return (
    <div className="mt-2 rounded-lg border border-warning/40 bg-warning/5 p-2">
      <textarea
        ref={box}
        value={words}
        onChange={(event) => setWords(event.target.value)}
        onBlur={() => {
          if (words !== initial) reading.notes.keep(path, words)
          onDone()
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' || (event.key === 'Enter' && (event.metaKey || event.ctrlKey))) event.currentTarget.blur()
        }}
        rows={2}
        maxLength={15_000}
        placeholder="What to change here. Empty drops the note."
        className="field-sizing-content w-full resize-none bg-transparent text-[14px] outline-none placeholder:text-faint"
      />
      <div className="text-xs text-faint">Saves as you type. Request changes sends every note.</div>
    </div>
  )
}

function Noted({ reading, path, children, className }: { readonly reading: Reading; readonly path: string; readonly children: ReactNode; readonly className?: string }) {
  const [isEditing, setEditing] = useState(false)
  const note = noteOn(reading.item, reading.person, path)
  return (
    <div className={cn('group/note relative', className)}>
      {reading.isOpen && (
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label="Write a note here"
          title="Write a note here"
          className="absolute top-0 -right-8 hidden rounded-md p-1 text-faint group-hover/note:block hover:bg-hover hover:text-warning max-md:right-0 max-md:block max-md:opacity-40"
        >
          <MessageSquarePlus className="size-4" />
        </button>
      )}
      {children}
      {isEditing ? (
        <NoteField reading={reading} path={path} initial={note?.words ?? ''} onDone={() => setEditing(false)} />
      ) : (
        note !== undefined && (
          <button type="button" disabled={!reading.isOpen} onClick={() => setEditing(true)} className="mt-2 flex w-full items-start gap-2 rounded-lg border border-warning/40 bg-warning/5 px-2.5 py-1.5 text-left text-[14px] hover:border-warning/70">
            <PencilLine className="mt-0.5 size-3.5 shrink-0 text-warning" />
            <span className="whitespace-pre-wrap">{note.words}</span>
          </button>
        )
      )}
    </div>
  )
}

function IdeaView({ idea, path, reading }: { readonly idea: Idea; readonly path: string; readonly reading: Reading }) {
  return (
    <div className="flex flex-col gap-2">
      <Noted reading={reading} path={path}>
        <Markdown text={idea.idea} />
      </Noted>
      {idea.drawing !== undefined && (
        <Noted reading={reading} path={`${path}.d`}>
          <DrawingView drawing={idea.drawing} path={`${path}.d`} reading={reading} />
        </Noted>
      )}
    </div>
  )
}

function Ideas({ ideas, parent, reading }: { readonly ideas: readonly Idea[]; readonly parent: string; readonly reading: Reading }) {
  return ideas.map((idea, index) => <IdeaView key={`${parent}.i${index}`} idea={idea} path={`${parent}.i${index}`} reading={reading} />)
}

function NodeView({ node, reading, depth }: { readonly node: Node; readonly reading: Reading; readonly depth: number }) {
  const isSolution = node.type === 'solution'
  return (
    <section className={cn('flex flex-col gap-3', depth > 0 && 'border-l-2 pl-4', isSolution ? 'border-accent/50' : 'border-line')}>
      <Noted reading={reading} path={node.path}>
        <div className={cn('text-xs font-medium', isSolution ? 'text-accent' : node.path.startsWith('u') ? 'text-warning' : 'text-faint')}>{headingOf(node)}</div>
        <h3 className={cn('font-semibold text-fg', depth === 0 ? 'text-[17px] leading-snug' : 'text-[15px]')}>{nodeTitle(node)}</h3>
        {node.type === 'solution' && node.solution.precedent !== undefined && <div className="text-[13px] text-muted">As in {node.solution.precedent}</div>}
      </Noted>
      <Ideas ideas={ideasOf(node)} parent={node.path} reading={reading} />
      {node.type === 'change' && node.change.drawing !== undefined && (
        <Noted reading={reading} path={`${node.path}.d`}>
          <DrawingView drawing={node.change.drawing} path={`${node.path}.d`} reading={reading} />
        </Noted>
      )}
      {node.type === 'change' && node.change.evidence.length > 0 && (
        <Noted reading={reading} path={`${node.path}.e`}>
          <details className="rounded-lg border border-line bg-panel px-3 py-1.5 text-[13px]">
            <summary className="cursor-pointer text-muted select-none">Evidence</summary>
            <ul className="mt-1.5 list-disc pl-5 text-muted">
              {node.change.evidence.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </details>
        </Noted>
      )}
      {childrenOf(node).map((child) => (
        <NodeView key={child.path} node={child} reading={reading} depth={depth + 1} />
      ))}
    </section>
  )
}

function Lead({ content, reading }: { readonly content: Content; readonly reading: Reading }) {
  if (content.kind === 'question')
    return (
      <Noted reading={reading} path="why">
        <Label>Why it matters</Label>
        <Markdown text={content.why} />
      </Noted>
    )
  return (
    <>
      <Noted reading={reading} path="goal">
        <Label>Goal</Label>
        <p className="text-[15px] text-fg">{content.goal}</p>
      </Noted>
      {content.kind === 'options' && (
        <section className="flex flex-col gap-3">
          <Noted reading={reading} path="problem">
            <div className="text-xs font-medium text-faint">Problem</div>
            <h3 className="text-[17px] leading-snug font-semibold">{content.problem.title}</h3>
          </Noted>
          <Ideas ideas={content.problem.ideas} parent="problem" reading={reading} />
        </section>
      )}
    </>
  )
}

export function ContentBody({ content, reading }: { readonly content: Content; readonly reading: Reading }) {
  const roots = rootsOf(content)
  return (
    <div className="flex flex-col gap-7">
      <Lead content={content} reading={reading} />
      {roots.map((node) => (
        <NodeView key={node.path} node={node} reading={reading} depth={0} />
      ))}
    </div>
  )
}

function ItemLink({ item, listed, deliveries, onOpen }: { readonly item: Summary; readonly listed: Listed; readonly deliveries: Deliveries; readonly onOpen: (id: string) => void }) {
  const status = cardStatusOf(item, personOf(listed, item), listed.senders, deliveries)
  return (
    <button type="button" onClick={() => onOpen(item.id)} className="flex w-full items-baseline gap-2 rounded-md px-2 py-1 text-left hover:bg-hover">
      <span className="shrink-0 text-xs text-faint">{kindNames[item.kind]}</span>
      <span className="min-w-0 truncate text-accent">{titleOf(item)}</span>
      {status !== undefined && status.word !== 'delivered' && <span className="shrink-0 text-xs text-faint">{status.word}</span>}
    </button>
  )
}

function Box({ label, tone, children }: { readonly label: string; readonly tone?: 'warning' | 'muted'; readonly children: ReactNode }) {
  return (
    <section className={cn('rounded-lg border px-3 py-2', tone === 'warning' ? 'border-warning/40 bg-warning/5' : 'border-line bg-panel')}>
      <div className="mb-1 text-xs font-medium text-faint">{label}</div>
      {children}
    </section>
  )
}

export function FileDialog({ item, file, onClose }: { readonly item: Item; readonly file: { readonly path: string; readonly diff?: string | undefined } | null; readonly onClose: () => void }) {
  const text = useQuery({ ...queries.inboxFile(item.id, file?.path ?? ''), enabled: file !== null && file.diff === undefined })
  return (
    <Dialog.Root open={file !== null} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
        <Dialog.Content className="fixed inset-4 z-50 flex flex-col overflow-hidden rounded-xl border border-line bg-panel md:inset-x-[10vw] md:inset-y-12">
          <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
            <Dialog.Title className="min-w-0 flex-1 truncate font-mono text-[13px]">{file?.path}</Dialog.Title>
            <Dialog.Description className="text-xs text-faint">{file?.diff === undefined ? `in ${projectName(item.project)}` : `what the work changed in ${projectName(item.project)}`}</Dialog.Description>
            <Dialog.Close className="rounded-md p-1 text-muted hover:bg-hover hover:text-fg" aria-label="Close">
              <X className="size-4" />
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-auto p-3">
            {file?.diff !== undefined ? (
              <CodeLines lines={diffLines(file.diff)} />
            ) : text.isPending ? (
              <p className="text-faint">Reading the file…</p>
            ) : text.isError ? (
              <p className="text-danger">{text.error.message}</p>
            ) : (
              <CodeLines lines={(text.data?.text ?? '').split('\n').map((line, index) => ({ mark: ' ' as const, text: line, number: index + 1 }))} />
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function ItemBody({ item, listed, deliveries, notes, onOpen }: { readonly item: Item; readonly listed: Listed; readonly deliveries: Deliveries; readonly notes: NoteActions; readonly onOpen: (id: string) => void }) {
  const person = personOf(listed, item)
  const [file, setFile] = useState<{ readonly path: string; readonly diff?: string | undefined } | null>(null)
  const [shownRevision, setShownRevision] = useState<number | null>(null)
  const closing = closingOf(item, person)
  const revision = revisionOf(item)
  const reading: Reading = { item, person, isOpen: closing === undefined, revision, notes, onFile: (path, diff) => setFile({ path, diff }) }
  const content = contentOf(item)
  const deliveredBy = deliveries[item.id]
  const delivers = (item.delivers ?? []).flatMap((id) => listed.items.filter((each) => each.id === id))
  const earlier = earlierNotes(item, person)
  const origin = senderTitle(item.origin.session, item.origin.agent, item.project, listed.senders)
  const older = shownRevision === null ? undefined : item.revisions[shownRevision]
  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
          <span className={cn('rounded-md px-1.5 py-0.5 text-xs font-medium', item.kind === 'report' ? 'bg-hover text-muted' : 'bg-accent/15 text-accent')}>{kindNames[item.kind]}</span>
          <span>{projectName(item.project)}</span>
          <span className="text-faint">·</span>
          {origin !== projectName(item.project) && (
            <>
              <span>{origin}</span>
              <span className="text-faint">·</span>
            </>
          )}
          <span className="text-faint">
            revision {revision + 1} · {ago(item.revisions.at(-1)?.at ?? item.updatedAt)}
          </span>
        </div>
        <h1 className="text-[22px] leading-tight font-semibold tracking-tight text-fg">{content.title}</h1>
      </header>
      {closing !== undefined && (
        <Box label={`${closedWord(closing)[0]?.toUpperCase()}${closedWord(closing).slice(1)} · ${ago(closing.at)}`}>
          {closingLines(item, closing, listed.senders).map((line) => (
            <p key={line} className="text-[14px] whitespace-pre-wrap text-muted">
              {line}
            </p>
          ))}
        </Box>
      )}
      {deliveredBy !== undefined && (
        <Box label="Delivered by">
          <ItemLink item={deliveredBy} listed={listed} deliveries={deliveries} onOpen={onOpen} />
        </Box>
      )}
      {delivers.length > 0 && (
        <Box label="Delivers">
          {delivers.map((each) => (
            <ItemLink key={each.id} item={each} listed={listed} deliveries={deliveries} onOpen={onOpen} />
          ))}
        </Box>
      )}
      {isWithAgent(item, person) && (
        <Box label="You sent" tone="warning">
          {sentCorrections(item, person).map((note) => (
            <p key={`${note.revision}:${note.path}`} className="text-[14px] whitespace-pre-wrap">
              ✎ {note.target}: {note.words}
            </p>
          ))}
        </Box>
      )}
      {earlier.length > 0 && (
        <Box label="Your notes on an earlier revision" tone="warning">
          <p className="mb-1 text-xs text-faint">They go out with the rest. Press one to drop it.</p>
          {earlier.map((note) => (
            <button key={`${note.revision}:${note.path}:${note.kept?.from ?? ''}`} type="button" title={`Drop the note on ${note.target}`} onClick={() => notes.drop(note)} className="block w-full rounded-md px-1.5 py-1 text-left text-[14px] hover:bg-hover hover:line-through">
              ✎ {note.target}
              {note.kept === undefined ? '' : ` (kept copy from the ${note.kept.from === 'sidebar' ? 'Sidebar' : 'browser'}, ${note.kept.at.slice(11, 16)})`}: {note.words}
            </button>
          ))}
        </Box>
      )}
      <ContentBody content={content} reading={reading} />
      {item.revisions.length > 1 && (
        <section className="border-t border-line pt-4">
          <Label>Revisions</Label>
          <div className="flex flex-col">
            {item.revisions.map((each, index) => (
              <button
                key={each.at}
                type="button"
                onClick={() => setShownRevision(shownRevision === index ? null : index)}
                className={cn('flex items-baseline gap-2 rounded-md px-2 py-1 text-left text-[13px] hover:bg-hover', shownRevision === index && 'bg-hover')}
              >
                <span className="w-20 shrink-0 text-faint">Revision {index + 1}</span>
                <span className="min-w-0 flex-1 truncate">{each.content.title}</span>
                <span className="shrink-0 text-xs text-faint">{ago(each.at)}</span>
              </button>
            ))}
          </div>
          {older !== undefined && shownRevision !== revision && (
            <div className="mt-3 rounded-lg border border-line p-4">
              <div className="mb-3 text-xs text-faint">What revision {(shownRevision ?? 0) + 1} said</div>
              <h2 className="mb-4 text-[17px] font-semibold">{older.content.title}</h2>
              <ContentBody content={older.content} reading={{ ...reading, isOpen: false }} />
            </div>
          )}
        </section>
      )}
      <FileDialog item={item} file={file} onClose={() => setFile(null)} />
    </article>
  )
}

