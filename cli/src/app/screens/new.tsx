import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { ArrowUp, Folder, Monitor } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Header } from '../components/shell.js'
import { Input } from '../components/ui/input.js'
import { NativeSelect, NativeSelectOption } from '../components/ui/native-select.js'
import { api, read } from '../lib/api.js'
import { queries, queryClient } from '../lib/query.js'

export function NewSessionScreen() {
  const meta = useQuery(queries.meta())
  const sessions = useQuery(queries.sessions())
  const hasMachines = meta.data?.sections.includes('machines') === true
  const machines = useQuery({ ...queries.machines(), enabled: hasMachines })
  const navigate = useNavigate()
  const field = useRef<HTMLTextAreaElement>(null)
  const folders = useMemo(() => {
    const latest = new Map<string, string>()
    for (const session of sessions.data ?? []) {
      const folder = session.project || session.cwd
      if (folder !== '' && (latest.get(folder) ?? '') < session.lastAt) latest.set(folder, session.lastAt)
    }
    return [...latest.entries()].toSorted((a, b) => b[1].localeCompare(a[1])).map(([folder]) => folder)
  }, [sessions.data])
  const [folder, setFolder] = useState('')
  const [machine, setMachine] = useState('')
  const [prompt, setPrompt] = useState('')
  const reached = (machines.data?.machines ?? []).filter((each) => each.isReached)
  const here = reached.find((each) => each.isHere)?.id ?? ''
  const chosenMachine = machine === '' ? here : machine
  const chosenFolder = folder === '' ? (folders[0] ?? '') : folder

  useEffect(() => field.current?.focus(), [])
  useEffect(() => {
    const element = field.current
    if (element === null) return
    element.style.height = 'auto'
    element.style.height = `${Math.min(element.scrollHeight, 320)}px`
  }, [prompt])

  const start = useMutation({
    mutationFn: async () => {
      const json = { folder: chosenFolder, prompt: prompt.trim() }
      return hasMachines && chosenMachine !== '' ? read(api.machines[':machine'].sessions.$post({ param: { machine: chosenMachine }, json })) : read(api.sessions.$post({ json }))
    },
    onSuccess: (started) => {
      void queryClient.invalidateQueries({ queryKey: ['sessions'] })
      void navigate({ to: '/sessions/$id', params: { id: started.session } })
    },
  })
  const canStart = prompt.trim() !== '' && chosenFolder !== '' && !start.isPending
  const submit = () => {
    if (canStart) start.mutate()
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header>
        <h1 className="font-medium">New session</h1>
      </Header>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-4 pb-[12vh]">
        <div className="flex w-full max-w-2xl flex-col gap-4">
          <h2 className="text-center text-2xl font-semibold tracking-tight">What should Claude work on?</h2>
          <div className="flex flex-col gap-2 rounded-2xl border border-input bg-card px-3 pt-3 pb-2 shadow-sm focus-within:border-primary/60">
            <textarea
              ref={field}
              rows={3}
              value={prompt}
              placeholder="Describe the task"
              aria-label="Task"
              className="max-h-80 min-h-18 resize-none bg-transparent px-1 text-[15px] text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus-visible:outline-none"
              onChange={(event) => setPrompt(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  submit()
                }
              }}
            />
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex min-w-0 items-center gap-0.5 rounded-control ps-2 text-[13px] text-muted-foreground hover:bg-accent focus-within:bg-accent">
                <Folder className="size-3.5 shrink-0" />
                <Input unstyled size="sm" nativeInput list="folders" value={folder} placeholder={folders[0] ?? 'Folder'} onChange={(event) => setFolder(event.target.value)} className="w-56 text-foreground" aria-label="Folder" />
                <datalist id="folders">
                  {folders.map((each) => (
                    <option key={each} value={each} />
                  ))}
                </datalist>
              </label>
              {hasMachines && reached.length > 1 && (
                <label className="flex items-center gap-1.5 rounded-control ps-2 text-[13px] text-muted-foreground hover:bg-accent focus-within:bg-accent">
                  <Monitor className="size-3.5 shrink-0" />
                  <NativeSelect unstyled value={chosenMachine} onChange={(event) => setMachine(event.target.value)} className="h-6.5 text-foreground" aria-label="Machine">
                    {reached.map((each) => (
                      <NativeSelectOption key={each.id} value={each.id}>
                        {each.name}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </label>
              )}
              <button type="button" onClick={submit} disabled={!canStart} title="Start" className="ml-auto flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-30">
                <ArrowUp className="size-4" />
              </button>
            </div>
          </div>
          {start.isError && <p className="text-center text-[13px] text-destructive">{start.error.message}</p>}
          {start.isPending && <p className="text-center text-[13px] text-muted-foreground">Starting the session…</p>}
          {hasMachines && chosenMachine !== here && chosenMachine !== '' && <p className="text-center text-xs text-muted-foreground/70">On another machine, anyhost uses that machine's clone of the folder's repository.</p>}
        </div>
      </div>
    </div>
  )
}
