import { MultiFileDiff } from '@pierre/diffs/react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useParams, useSearch } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight, GitCommitHorizontal, Loader2, Pencil } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useDrafts, useEdit } from '../lib/drafts.js'
import { MarkdownEditor } from '../components/markdown-editor.js'
import { OverList } from '../components/over-list.js'
import { LookDialog, LookTile } from '../components/agent-look.js'
import { useShown } from '../lib/pending.js'
import { api, read } from '../lib/api.js'
import { queries, queryClient } from '../lib/query.js'
import { SettingsPage } from './settings.js'
import { Loading } from '../components/loading.js'

type Kind = 'agents' | 'skills'

const pages: Readonly<Record<Kind, { readonly title: string; readonly one: string; readonly description: string }>> = {
  agents: { title: 'Agents', one: 'agent', description: 'Every agent you have. Open one to change its icon and its instructions. A save commits the file in its own repository.' },
  skills: { title: 'Skills', one: 'Skill', description: 'Every Skill in ~/.agents/skills. Open one to read and edit it. A save commits the file in its own repository.' },
}

/** One agent of the list. A project's own carries its project, so two of one name open each their own. */
const rowOf = (name: string, project?: string | null) => (project == null ? name : `${project}/${name}`)

const placeOf = (row: string) => ({ name: row.slice(row.lastIndexOf('/') + 1), project: row.includes('/') ? row.slice(0, row.lastIndexOf('/')) : undefined })

export function InstructionsScreen({ kind }: { readonly kind: Kind }) {
  const { name } = useParams({ strict: false })
  const { project } = useSearch({ strict: false }) as { readonly project?: string }
  return <OverList open={name === undefined ? undefined : rowOf(name, project)} list={(start) => (kind === 'agents' ? <AgentsList onOpen={start} /> : <SkillsList onOpen={start} />)} page={(shown, start) => <InstructionEditor kind={kind} {...placeOf(shown)} onClose={() => start(undefined)} />} />
}

function SkillsList({ onOpen }: { readonly onOpen: (name: string) => void }) {
  const list = useQuery(queries.instructions())
  return (
    <SettingsPage title={pages.skills.title} description={pages.skills.description}>
      {list.isPending && <Loading rows={6} />}
      {list.isError && <p className="text-destructive">{list.error.message}</p>}
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {list.data?.map((each) => (
          <li key={each.name}>
            <Link to="/settings/skills/$name" params={{ name: each.name }} onClick={() => onOpen(each.name)} className="flex items-center gap-3 px-4 py-3 hover:bg-accent">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-medium">{each.name}</span>
                <span className="line-clamp-2 text-[13px] text-muted-foreground">{each.description}</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground/70" />
            </Link>
          </li>
        ))}
      </ul>
    </SettingsPage>
  )
}

function AgentsList({ onOpen }: { readonly onOpen: (row: string) => void }) {
  const list = useShown(queries.looks())
  const agents = list.data?.agents ?? []
  const projects = [...new Set(agents.map((each) => each.project))].toSorted((a, b) => Number(a !== null) - Number(b !== null) || projectName(a).localeCompare(projectName(b)))
  return (
    <SettingsPage title={pages.agents.title} description={pages.agents.description}>
      {list.isPending && <Loading rows={6} />}
      {list.isError && <p className="text-destructive">{list.error.message}</p>}
      {projects.map((project) => (
        <section key={project} className="flex flex-col gap-2">
          <h2 className="px-1 text-[13px] font-medium text-muted-foreground">{projectName(project)}</h2>
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {agents
              .filter((each) => each.project === project)
              .toSorted((a, b) => a.name.localeCompare(b.name))
              .map((each) => (
                <li key={each.name}>
                  <Link to="/settings/agents/$name" params={{ name: each.name }} search={project === null ? {} : { project }} onClick={() => onOpen(rowOf(each.name, project))} className="flex items-center gap-3 px-4 py-3 hover:bg-accent">
                    <LookTile look={each} size="large" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="font-medium">{each.name}</span>
                      <span className="line-clamp-1 text-[13px] text-muted-foreground">{each.description}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground/70" />
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </SettingsPage>
  )
}

export const projectName = (project: string | null) => (project === null ? 'Every project' : (project.split('/')[1] ?? project))

function LookButton({ name, project }: { readonly name: string; readonly project: string | undefined }) {
  const agent = useShown(queries.looks()).data?.agents.find((each) => each.name === name && (each.project ?? undefined) === project)
  const [isOpen, setOpen] = useState(false)
  if (agent === undefined) return null
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Change icon" title="Change icon" className="press group relative shrink-0 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <LookTile look={agent} size="large" />
        <span className="absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full border border-border bg-background text-muted-foreground group-hover:text-foreground">
          <Pencil className="size-2.5" />
        </span>
      </button>
      <LookDialog agent={agent} isOpen={isOpen} onClose={() => setOpen(false)} />
    </>
  )
}

type Saved = { readonly before: string; readonly text: string; readonly commit: { readonly hash: string; readonly subject: string } | null; readonly repository: string | null }

function InstructionEditor({ kind, name, project, onClose }: { readonly kind: Kind; readonly name: string; readonly project: string | undefined; readonly onClose: () => void }) {
  const file = useQuery(queries.instruction(kind, name, project))
  const box = `${kind} ${rowOf(name, project)}`
  const { text: draft, setText: setDraft, close } = useEdit(box)
  const begunFrom = useDrafts((state) => state.drafts[box]?.base)
  const [saved, setSaved] = useState<Saved | undefined>(undefined)
  useEffect(() => setSaved(undefined), [kind, name, project])
  const base = file.data?.text
  const text = draft ?? base ?? ''
  const isChanged = base !== undefined && text !== base
  const save = useMutation({
    mutationFn: () => read(api.instructions[':kind'][':name'].$put({ param: { kind, name }, query: { project }, json: { text, base: begunFrom ?? base ?? '' } })),
    onSuccess: (answer) => {
      setSaved(answer)
      close()
      queryClient.setQueryData(queries.instruction(kind, name, project).queryKey, (before) => (before === undefined ? before : { ...before, text: answer.text }))
      void queryClient.invalidateQueries({ queryKey: ['instructions', kind] })
      if (kind === 'agents') void queryClient.invalidateQueries({ queryKey: ['looks'] })
    },
    /** The person sees that the file changed. The next save writes over it. */
    onError: () => void file.refetch().then(({ data }) => data !== undefined && useDrafts.getState().change(box, (before) => (before.isOpen === true ? { ...before, base: data.text, at: Date.now() } : before))),
  })
  const onSave = () => isChanged && !save.isPending && save.mutate()
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-3 border-b border-border px-4 py-2.5">
        <Link to={kind === 'agents' ? '/settings/agents' : '/settings/skills'} onClick={onClose} className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground" aria-label={`All ${pages[kind].title.toLowerCase()}`}>
          <ChevronLeft className="size-4" />
        </Link>
        {kind === 'agents' && <LookButton name={name} project={project} />}
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="font-semibold">{name}</span>
          <span className="truncate font-mono text-xs text-muted-foreground/70">{file.data?.path ?? ''}</span>
        </div>
        {save.isError && <span className="max-w-80 truncate text-[13px] text-destructive">{save.error.message}</span>}
        {!save.isError && saved?.commit != null && !isChanged && (
          <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <GitCommitHorizontal className="size-4" />
            <span className="font-mono">{saved.commit.hash}</span> {saved.commit.subject}
          </span>
        )}
        {!save.isError && saved !== undefined && saved.commit === null && saved.repository === null && !isChanged && <span className="text-[13px] text-muted-foreground">Saved. This file is in no repository, so nothing was committed.</span>}
        <button type="button" onClick={onSave} disabled={!isChanged || save.isPending} className="press flex items-center gap-1.5 rounded-md bg-primary px-3 py-1 text-[13px] font-medium text-primary-foreground disabled:opacity-40">
          {save.isPending && <Loader2 className="size-3.5 animate-spin" />}
          {save.isPending ? 'Committing…' : 'Save and commit'}
        </button>
      </div>
      {file.isPending && <Loading rows={8} className="px-5 py-4" />}
      {file.isError && <p className="px-5 py-4 text-destructive">{file.error.message}</p>}
      {base !== undefined && (
        <div className="flex min-h-0 flex-1 flex-col">
          <MarkdownEditor key={`${kind}/${rowOf(name, project)}`} value={text} onChange={(value) => setDraft(value, base)} onSave={onSave} />
          {saved !== undefined && saved.before !== saved.text && !isChanged && (
            <div className="max-h-[45%] shrink-0 overflow-y-auto border-t border-border" aria-label="Saved change">
              <MultiFileDiff oldFile={{ name: `${name}.md`, contents: saved.before }} newFile={{ name: `${name}.md`, contents: saved.text }} options={{ theme: 'github-dark-default', themeType: 'dark', diffStyle: 'unified' }} disableWorkerPool />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
