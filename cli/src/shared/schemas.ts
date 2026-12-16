import { z } from 'zod'

export const surface = 'browser'

export const deviceSchema = z.looseObject({ id: z.string(), name: z.string(), address: z.string().optional() })

export type Device = z.infer<typeof deviceSchema>

export const sessionSchema = z.looseObject({
  id: z.string(),
  title: z.string(),
  color: z.string().optional(),
  project: z.string(),
  cwd: z.string(),
  repository: z.string().optional(),
  model: z.string(),
  startedAt: z.string(),
  lastAt: z.string(),
  harness: z.string(),
  parent: z.string().optional(),
  isHeadless: z.boolean(),
  isRunning: z.boolean(),
  agentType: z.string().optional(),
  visitedAt: z.string().optional(),
  device: z.object({ id: z.string(), name: z.string() }).optional(),
  process: z.looseObject({ pid: z.number(), status: z.string().optional(), statusSince: z.string().optional(), hasBackgroundWork: z.boolean().optional() }).optional(),
  waitingFor: z.looseObject({ dialog: z.string(), tool: z.string().optional(), question: z.string().optional() }).optional(),
  contextPercent: z.number().optional(),
  lastTurn: z.looseObject({ reason: z.enum(['answered', 'stopped', 'failed']), at: z.string(), failure: z.string().optional(), reply: z.string().optional() }).optional(),
  openCall: z.looseObject({ tool: z.string(), summary: z.string() }).optional(),
})

export type Session = z.infer<typeof sessionSchema>

export const messageSchema = z.looseObject({
  id: z.string(),
  at: z.string(),
  type: z.string(),
  text: z.string().optional(),
  name: z.string().optional(),
  callId: z.string().optional(),
  input: z.unknown().optional(),
  output: z.unknown().optional(),
  isError: z.boolean().optional(),
  turn: z.string().optional(),
  agentType: z.string().optional(),
})

export type Message = z.infer<typeof messageSchema>

export const turnSchema = z.looseObject({ prompt: messageSchema.optional(), openedAt: z.string().optional(), closedAt: z.string().optional() })

export type Turn = z.infer<typeof turnSchema>

export const uiPartSchema = z.object({ mod: z.string(), id: z.string(), title: z.string() })

export type UiPart = z.infer<typeof uiPartSchema>

export const pressInputSchema = z.object({
  key: z.string().optional(),
  value: z.string().optional(),
  kind: z.enum(['change', 'submit']).optional(),
  link: z.object({ href: z.string() }).optional(),
})

export type PressInput = z.infer<typeof pressInputSchema>

export const modSchema = z.looseObject({
  name: z.string(),
  version: z.string(),
  state: z.string(),
  unsatisfied: z.array(z.string()),
  stopped: z.array(z.object({ program: z.string(), reason: z.string() })).optional(),
  folder: z.string().optional(),
  dataFolder: z.string().optional(),
  services: z.array(z.string()).optional(),
})

export type InstalledMod = z.infer<typeof modSchema>

export const logEntrySchema = z.looseObject({
  mod: z.string(),
  id: z.string(),
  level: z.string(),
  message: z.string(),
  details: z.unknown().optional(),
  at: z.string(),
  firstAt: z.string().optional(),
  count: z.number().optional(),
  session: z.string().optional(),
  versions: z.unknown().optional(),
})

export type LogEntry = z.infer<typeof logEntrySchema>

export const optionsSchema = z.looseObject({ person: z.record(z.string(), z.unknown()), projects: z.record(z.string(), z.record(z.string(), z.unknown())) })

export const optionSpecSchema = z.looseObject({ type: z.string(), title: z.string().optional(), description: z.string().optional(), default: z.unknown().optional(), sensitive: z.boolean().optional() })

export type OptionSpec = z.infer<typeof optionSpecSchema>

export const serverEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('sessions') }),
  z.object({ type: z.literal('messages'), session: z.string() }),
  z.object({ type: z.literal('ui'), place: z.string(), part: z.string().optional(), mod: z.string().optional(), id: z.string().optional(), kind: z.enum(['Change', 'Redraw', 'Open', 'Close']), isAsked: z.boolean().optional() }),
  z.object({ type: z.literal('notify'), place: z.string(), title: z.string(), text: z.string() }),
  z.object({ type: z.literal('mods') }),
  z.object({ type: z.literal('machines') }),
])

export type ServerEvent = z.infer<typeof serverEventSchema>

export const machineSchema = z.looseObject({ id: z.string(), name: z.string(), os: z.string(), arch: z.string(), isReached: z.boolean(), seenAt: z.string(), isHere: z.boolean() })

export type Machine = z.infer<typeof machineSchema>

export const candidateSchema = z.looseObject({ target: z.string(), os: z.string(), isOnline: z.boolean() })

export const addingSchema = z.looseObject({ target: z.string(), error: z.string().optional() })

export const inviteSchema = z.looseObject({ link: z.string(), command: z.string(), expiresAt: z.string() })

export const movedSchema = z.looseObject({ session: z.string(), to: z.string(), step: z.enum(['waiting', 'uploading', 'moving', 'moved', 'failed']), line: z.string() })
