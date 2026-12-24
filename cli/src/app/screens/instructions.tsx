import { MultiFileDiff } from '@pierre/diffs/react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useParams } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight, GitCommitHorizontal, Loader2, Pencil } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useKeptState } from '../lib/useKeptState.js'
import { MarkdownEditor } from '../components/markdown-editor.js'
import { OverList } from '../components/over-list.js'
import type { AgentLook } from '../../shared/looks.js'
import { LookDialog, LookTile } from '../components/agent-look.js'
import { useAgentLooks } from '../lib/looks.js'
import { api, read } from '../lib/api.js'
import { queries, queryClient } from '../lib/query.js'
import { SettingsPage } from './settings.js'
import { Loading } from '../components/loading.js'

type Kind = 'agents' | 'skills'

const pages: Readonly<Record<Kind, { readonly title: string; readonly one: string; readonly description: string }>> = {
  agents: { title: 'Agents', one: 'agent', description: 'Every agent in ~/.agents/agents. Open one to read and edit its instructions. A save commits the file in its own repository.' },
  skills: { title: 'Skills', one: 'Skill', description: 'Every Skill in ~/.agents/skills. Open one to read and edit it. A save commits the file in its own repository.' },
}

export function InstructionsScreen({ kind }: { readonly kind: Kind }) {
  const { name } = useParams({ strict: false })
  return <OverList open={name} list={(start) => <InstructionsList kind={kind} onOpen={start} />} page={(shown, start) => <InstructionEditor kind={kind} name={shown} onClose={() => start(undefined)} />} />
}

function InstructionsList({ kind, onOpen }: { readonly kind: Kind; readonly onOpen: (name: string) => void }) {
  const list = useQuery(queries.instructions(kind))
  const page = pages[kind]
  const looks = useAgentLooks()
  if (kind === 'agents') return <AgentList agents={looks} onOpen={onOpen} />
  return (
    <SettingsPage title={page.title} description={page.description}>
      {list.isPending && <Loading rows={6} />}
      {list.isError && <p className="text-destructive">{list.error.message}</p>}
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {list.data?.map((each) => (
          <li key={each.name}>
            <Link to={(kind as Kind) === 'agents' ? '/settings/agents/$name' : '/settings/skills/$name'} params={{ name: each.name }} onClick={() => onOpen(each.name)} className="flex items-center gap-3 px-4 py-3 hover:bg-accent">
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

function AgentList({ agents, onOpen }: { readonly agents: readonly AgentLook[]; readonly onOpen: (name: string) => void }) {
  const projects = [...new Set(agents.map((each) => each.project))].toSorted((a, b) => Number(a !== null) - Number(b !== null) || (a ?? '').localeCompare(b ?? ''))
  return (
    <SettingsPage title="Agents" description="Every agent you have. Open one to change its icon and its instructions. A save commits the file in its own repository.">
      {agents.length === 0 && <Loading rows={6} />}
      {projects.map((project) => (
        <section key={project} className="flex flex-col gap-2">
          <h2 className="px-1 text-[13px] font-medium text-muted-foreground">{project === null ? 'Every project' : project.split('/')[1]}</h2>
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {agents
              .filter((each) => each.project === project)
              .toSorted((a, b) => a.name.localeCompare(b.name))
              .map((each) => (
                <li key={each.key}>
                  <Link to="/settings/agents/$name" params={{ name: each.name }} onClick={() => onOpen(each.name)} className="flex items-center gap-3 px-4 py-3 hover:bg-accent">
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

function LookButton({ name }: { readonly name: string }) {
  const agent = useAgentLooks().find((each) => each.name === name)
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

function InstructionEditor({ kind, name, onClose }: { readonly kind: Kind; readonly name: string; readonly onClose: () => void }) {
  const file = useQuery(queries.instruction(kind, name))
  const [draft, setDraft] = useKeptState<string>(`${kind} ${name}`)
  const [saved, setSaved] = useState<Saved | undefined>(undefined)
  useEffect(() => setSaved(undefined), [kind, name])
  const base = file.data?.text
  const text = draft ?? base ?? ''
  const isChanged = base !== undefined && text !== base
  const save = useMutation({
    mutationFn: () => read(api.instructions[':kind'][':name'].$put({ param: { kind, name }, json: { text, base: base ?? '' } })),
    onSuccess: (answer) => {
      setSaved(answer)
      setDraft(null)
      queryClient.setQueryData(queries.instruction(kind, name).queryKey, (before) => (before === undefined ? before : { ...before, text: answer.text }))
      void queryClient.invalidateQueries({ queryKey: ['instructions', kind] })
    },
    onError: () => void file.refetch(),
  })
  const onSave = () => isChanged && !save.isPending && save.mutate()
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-3 border-b border-border px-4 py-2.5">
        <Link to={kind === 'agents' ? '/settings/agents' : '/settings/skills'} onClick={onClose} className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground" aria-label={`All ${pages[kind].title.toLowerCase()}`}>
          <ChevronLeft className="size-4" />
        </Link>
        {kind === 'agents' && <LookButton name={name} />}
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
          <MarkdownEditor key={`${kind}/${name}`} value={text} onChange={setDraft} onSave={onSave} />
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
