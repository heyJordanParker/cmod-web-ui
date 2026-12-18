import { MultiFileDiff } from '@pierre/diffs/react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight, GitCommitHorizontal, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { MarkdownEditor } from '../components/markdown-editor.js'
import { api, read } from '../lib/api.js'
import { queries, queryClient } from '../lib/query.js'
import { SettingsPage } from './settings.js'

type Kind = 'agents' | 'skills'

const pages: Readonly<Record<Kind, { readonly title: string; readonly one: string; readonly description: string }>> = {
  agents: { title: 'Agents', one: 'agent', description: 'Every agent in ~/.agents/agents. Open one to read and edit its instructions. A save commits the file in its own repository.' },
  skills: { title: 'Skills', one: 'Skill', description: 'Every Skill in ~/.agents/skills. Open one to read and edit it. A save commits the file in its own repository.' },
}

export function InstructionsList({ kind }: { readonly kind: Kind }) {
  const list = useQuery(queries.instructions(kind))
  const page = pages[kind]
  return (
    <SettingsPage title={page.title} description={page.description}>
      {list.isPending && <p className="text-muted-foreground">Reading your {page.title.toLowerCase()}…</p>}
      {list.isError && <p className="text-destructive">{list.error.message}</p>}
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {list.data?.map((each) => (
          <li key={each.name}>
            <Link to={kind === 'agents' ? '/settings/agents/$name' : '/settings/skills/$name'} params={{ name: each.name }} className="flex items-center gap-3 px-4 py-3 hover:bg-accent">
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

type Saved = { readonly before: string; readonly text: string; readonly commit: { readonly hash: string; readonly subject: string } | null; readonly repository: string | null }

export function InstructionEditor({ kind, name }: { readonly kind: Kind; readonly name: string }) {
  const file = useQuery(queries.instruction(kind, name))
  const [draft, setDraft] = useState<string | undefined>(undefined)
  const [saved, setSaved] = useState<Saved | undefined>(undefined)
  useEffect(() => {
    setDraft(undefined)
    setSaved(undefined)
  }, [kind, name])
  const base = file.data?.text
  const text = draft ?? base ?? ''
  const isChanged = base !== undefined && text !== base
  const save = useMutation({
    mutationFn: () => read(api.instructions[':kind'][':name'].$put({ param: { kind, name }, json: { text, base: base ?? '' } })),
    onSuccess: (answer) => {
      setSaved(answer)
      setDraft(undefined)
      queryClient.setQueryData(queries.instruction(kind, name).queryKey, (before) => (before === undefined ? before : { ...before, text: answer.text }))
      void queryClient.invalidateQueries({ queryKey: ['instructions', kind] })
    },
    onError: () => void file.refetch(),
  })
  const onSave = () => isChanged && !save.isPending && save.mutate()
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-3 border-b border-border px-4 py-2.5">
        <Link to={kind === 'agents' ? '/settings/agents' : '/settings/skills'} className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground" aria-label={`All ${pages[kind].title.toLowerCase()}`}>
          <ChevronLeft className="size-4" />
        </Link>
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
      {file.isPending && <p className="px-5 py-4 text-muted-foreground">Reading {name}…</p>}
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
