import { SendButton } from '../components/part.js'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { ArrowUp, Bot, Check, ChevronDown, Folder, Monitor } from 'lucide-react'
import { draftText, useDrafts } from '../lib/drafts.js'
import { newSessionBox, startSession, useStarts } from '../lib/send.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import { encodeMentions } from '../../shared/mentions.js'
import { NamedTile } from '../components/agent-look.js'
import { startingAs } from '../../shared/start-as.js'
import { useDirectory } from '../components/mention.js'
import { AttachedFiles, useAttachments } from '../components/attach.js'
import { MessageBox } from '../components/message-box.js'
import { Header } from '../components/shell.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../components/ui/menu.js'
import { Input } from '../components/ui/input.js'
import { NativeSelect, NativeSelectOption } from '../components/ui/native-select.js'
import { queries, queryClient } from '../lib/query.js'

export function NewSessionScreen() {
  const meta = useQuery(queries.meta())
  const sessions = useQuery(queries.sessions())
  const hasMachines = meta.data?.sections.includes('machines') === true
  const machines = useQuery({ ...queries.machines(), enabled: hasMachines })
  const navigate = useNavigate()
  const directory = useDirectory()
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
  const attached = useAttachments(newSessionBox)
  const reached = (machines.data?.machines ?? []).filter((each) => each.isReached)
  const here = reached.find((each) => each.isHere)?.id ?? ''
  const chosenMachine = machine === '' ? here : machine
  const chosenFolder = folder === '' ? (folders[0] ?? '') : folder

  const [picked, setPicked] = useState<string>()
  const agentsThere = queries.agentsAt(chosenMachine, chosenFolder)
  const agents = useQuery(agentsThere).data ?? []
  const shown = startingAs(agents, picked)

  const starting = useStarts().at(-1)
  const reason = useDrafts((state) => state.drafts[newSessionBox]?.unsent?.reason)
  const isShown = useRef(false)
  useEffect(() => {
    isShown.current = true
    return () => void (isShown.current = false)
  }, [])
  useEffect(() => {
    starting?.session.then(
      (id) => isShown.current && void navigate({ to: '/sessions/$id', params: { id } }),
      () => undefined,
    )
  }, [starting?.key])
  const ask = useMutation({
    mutationFn: async () => {
      const agent = startingAs(await queryClient.ensureQueryData(agentsThere).catch(() => []), picked)
      const prompt = draftText(newSessionBox)
      startSession({ folder: chosenFolder, machine: hasMachines && chosenMachine !== '' ? chosenMachine : null, agent: agent ?? null, prompt: encodeMentions(prompt.trim(), directory), draft: prompt }).catch(() => undefined)
    },
  })
  const isStarting = ask.isPending || starting !== undefined
  const canStart = chosenFolder !== '' && !isStarting
  const submit = () => {
    if (canStart && draftText(newSessionBox).trim() !== '') ask.mutate()
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header>
        <h1 className="font-medium">New session</h1>
      </Header>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-4 pb-[12vh]">
        <form
          className="flex w-full max-w-2xl flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <h2 className="text-center text-2xl font-semibold tracking-tight">What should Claude work on?</h2>
          <div data-message-card {...attached.zone} className="flex flex-col gap-2 rounded-2xl border border-input bg-card px-3 pt-3 pb-2 shadow-sm focus-within:border-primary/60">
            <MessageBox isFocusedFirst draft={newSessionBox} placeholder="Describe the task" audience={{ place: { machine: chosenMachine, folder: chosenFolder } }} className="max-h-80 min-h-18" attached={attached} />
            <AttachedFiles attached={attached} />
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
              {agents.length > 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger render={<button type="button" title="The agent that runs the session" className="flex min-w-0 items-center gap-1.5 rounded-control px-2 py-1 text-base text-foreground hover:bg-accent sm:text-[13px]" />}>
                    {shown === undefined ? <Bot className="size-3.5 shrink-0 text-muted-foreground" /> : <NamedTile name={shown} size="chip" className="size-4" />}
                    <span className="truncate">{shown ?? 'No agent'}</span>
                    <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent side="bottom" align="start" className="w-80">
                    {agents.map((each) => (
                      <DropdownMenuItem key={each.name} onClick={() => setPicked(each.name)} className="flex-col items-stretch gap-0.5 py-2">
                        <span className="flex items-center gap-2">
                          <NamedTile name={each.name} size="chip" className="size-4" />
                          {each.name}
                          {each.name === shown && <Check className="ml-auto size-3.5 text-primary" />}
                        </span>
                        {each.description.trim() !== '' && <span className="line-clamp-2 text-xs text-muted-foreground">{each.description}</span>}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              <SendButton draft={newSessionBox} isReady={canStart} title="Start" className="ml-auto flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-30">
                <ArrowUp className="size-4" />
              </SendButton>
            </div>
          </div>
          {!isStarting && reason !== undefined && <p className="text-center text-[13px] text-destructive">{reason}</p>}
          {isStarting && <p className="text-center text-[13px] text-muted-foreground">Starting the session…</p>}
          {hasMachines && chosenMachine !== here && chosenMachine !== '' && <p className="text-center text-xs text-muted-foreground/70">On another machine, anyhost uses that machine's clone of the folder's repository.</p>}
        </form>
      </div>
    </div>
  )
}
