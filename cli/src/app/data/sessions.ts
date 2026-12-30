import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import type { Agents } from '../../shared/agents.js'
import type { Sidebar, Section } from '../../shared/board.js'
import { eachRow, withFields } from '../../shared/early.js'
import { reordered, type Move, type ProjectSection } from '../../shared/project-sections.js'
import type { Session } from '../../shared/schemas.js'
import { isPerson } from '../lib/account.js'
import { api, read } from '../lib/api.js'
import { readAgain } from '../lib/lists.js'
import { change, useShown } from '../lib/pending.js'
import { queries, queryClient } from '../lib/query.js'
import { sendPrompt } from '../lib/send.js'

/** The sessions, with the changes still on their way drawn on them. */
export const useSessions = () => useShown(queries.sessions())

/** The sessions as the server last said them. */
export const useServerSessions = () => useQuery(queries.sessions())

/** One session that the list of sessions does not hold. */
export const useSession = (id: string, enabled: boolean) => useShown({ ...queries.session(id), enabled })

export const useAgents = () => useShown(queries.agents())

/** A session's messages. The ones on screen stay while more are read. */
export const useMessages = (id: string, last: number, holding: string | undefined) => useShown({ ...queries.messages(id, last, holding), placeholderData: keepPreviousData })

export const useRefusedPrompts = (id: string) => useQuery(queries.refused(id))

/** Sends what a person wrote to a session, as `encode` gives it to the agent. */
export const useSendPrompt = (id: string, encode: (written: string) => string) =>
  useMutation({ mutationFn: (written: string) => sendPrompt(id, encode(written), written), onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['messages', id] }) })

export const useAnswerQuestion = (id: string) =>
  useMutation({
    mutationFn: (picked: { readonly question: string; readonly choice: number }) => read(api.sessions[':id'].answer.$post({ param: { id }, json: picked })),
    onSettled: () => readAgain(['sessions']),
  })

export const useStopTurn = (id: string) => useMutation({ mutationFn: () => read(api.sessions[':id'].stop.$post({ param: { id } })) })

/** Sets when the person last read a session. Only a press they made says so when it is refused. */
async function visit(id: string, at: string, isPressed: boolean): Promise<unknown> {
  if (!isPressed && !isPerson()) return
  return change({
    lane: id,
    draws: [
      { key: queries.sessions().queryKey, isExact: true, draw: (sessions: readonly Session[]) => eachRow(sessions, (session) => (session.id === id ? withFields(session, { visitedAt: at }) : session)) },
      { key: queries.agents().queryKey, isExact: true, draw: (listed: Agents) => withFields(listed, { agents: eachRow(listed.agents, (agent) => (agent.id === id ? withFields(agent, { isUnread: agent.at > at }) : agent)) as Agents['agents'] }) },
    ],
    ...(isPressed && { refused: 'Read mark not changed' }),
    send: () => read(api.sessions[':id'].visit.$post({ param: { id }, json: { at, isPressed } })),
  })
}

export function useVisit() {
  return useMutation({ mutationFn: ({ id, at = new Date().toISOString(), isPressed = true }: { readonly id: string; readonly at?: string; readonly isPressed?: boolean }) => visit(id, at, isPressed) })
}

/** The agent types a new session can start as, in a folder of a machine. */
export function useAgentsAt(machine: string, folder: string) {
  const options = queries.agentsAt(machine, folder)
  return { agents: useQuery(options).data ?? [], readAgents: () => queryClient.ensureQueryData(options) }
}

/** The person's own sections of the sidebar's channels. */
export function useSidebarSections() {
  const sidebar = useShown(queries.sidebar())
  const save = useMutation({
    mutationFn: (sections: readonly Section[]) => change({ lane: 'sidebar', draws: [{ key: queries.sidebar().queryKey, isExact: true, draw: (held: Sidebar) => withFields(held, { sections: [...sections] }) }], refused: 'Sidebar not changed', send: () => read(api.board.sidebar.$put({ json: { sections: [...sections] } })) }),
  })
  return { saved: sidebar.data?.sections ?? [], save: (sections: readonly Section[]) => save.mutate(sections), error: sidebar.error }
}

/** The agents with their projects in the order a move leaves them in. */
function ordered(listed: Agents, move: Move): Agents {
  const order = reordered(listed.projects.map((each) => each.key), move)
  return withFields(listed, { projects: listed.projects.toSorted((a, b) => order.indexOf(a.key) - order.indexOf(b.key)) })
}

/** The person's sections of projects, and the order of the projects. */
export function useProjectSections() {
  const stored = useShown(queries.projectSections())
  const saving = useMutation({
    mutationFn: (sections: readonly ProjectSection[]) => change({ lane: 'projects', draws: [{ key: queries.projectSections().queryKey, isExact: true, draw: (held: { readonly sections: readonly ProjectSection[] }) => withFields(held, { sections }) }], refused: 'Sections not changed', send: () => read(api.agents.sections.$put({ json: { sections: [...sections] } })) }),
  })
  const ordering = useMutation({
    mutationFn: (move: Move) => change({ lane: 'projects', draws: [{ key: queries.agents().queryKey, isExact: true, draw: (listed: Agents) => ordered(listed, move) }], refused: 'Projects not moved', send: () => read(api.agents.order.$post({ json: { projects: [...move.projects], before: move.before } })) }),
  })
  return { saved: stored.data?.sections ?? [], save: (sections: readonly ProjectSection[]) => saving.mutate(sections), order: (move: Move) => ordering.mutate(move), error: stored.error }
}
