import { z } from 'zod'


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
  agent: z.string().optional(),
  visitedAt: z.string().optional(),
  device: z.object({ id: z.string(), name: z.string() }).optional(),
  process: z.looseObject({ pid: z.number(), status: z.string().optional(), statusSince: z.string().optional(), hasBackgroundWork: z.boolean().optional() }).optional(),
  waitingFor: z.looseObject({ dialog: z.string(), tool: z.string().optional(), question: z.string().optional(), choices: z.array(z.string()).optional() }).optional(),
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

export const mostMessages = 20_000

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
  z.object({ type: z.literal('mail'), session: z.string() }),
  z.object({ type: z.literal('notify'), place: z.string(), title: z.string(), text: z.string() }),
  z.object({ type: z.literal('mods') }),
  z.object({ type: z.literal('machines') }),
  z.object({ type: z.literal('usage') }),
  z.object({ type: z.literal('skills') }),
  z.object({ type: z.literal('board'), event: z.string(), channel: z.string().optional(), thread: z.string().optional(), reader: z.string().optional() }),
  z.object({ type: z.literal('typing'), thread: z.string(), actor: z.string(), name: z.string().nullable() }),
  z.object({ type: z.literal('keyValue') }),
  z.object({ type: z.literal('names') }),
  z.object({ type: z.literal('looks') }),
  z.object({ type: z.literal('artifact'), id: z.string() }),
  z.object({ type: z.literal('rows'), list: z.string(), at: z.number().nullable(), number: z.number().nullable(), rows: z.array(z.unknown()).readonly(), gone: z.array(z.string()).readonly(), order: z.array(z.string()).readonly().optional(), rest: z.record(z.string(), z.unknown()).readonly().optional(), linked: z.record(z.string(), z.unknown()).readonly().optional() }),
  z.object({ type: z.literal('number'), number: z.number(), at: z.record(z.string(), z.number()) }),
  z.object({ type: z.literal('held'), at: z.record(z.string(), z.object({ at: z.number(), number: z.number() })) }),
  z.object({ type: z.literal('posted'), key: z.string(), id: z.string(), version: z.number() }),
  z.object({ type: z.literal('agents') }),
])

export type ServerEvent = z.infer<typeof serverEventSchema>

export const machineSchema = z.looseObject({ id: z.string(), name: z.string(), os: z.string(), arch: z.string(), isReached: z.boolean(), seenAt: z.string(), isHere: z.boolean() })

export type Machine = z.infer<typeof machineSchema>

/** What Infinity last measured of a machine, named by its host name. */
export const readingsSchema = z.looseObject({ id: z.string(), status: z.string(), cpuPct: z.number(), memTotalBytes: z.number(), memAvailBytes: z.number(), disks: z.array(z.looseObject({ mount: z.string(), totalBytes: z.number(), freeBytes: z.number() })) })

export type Readings = z.infer<typeof readingsSchema>

export const pointSchema = z.looseObject({ at: z.number(), cpuPct: z.number(), memAvailBytes: z.number(), diskFreeBytes: z.number() })

export type Point = z.infer<typeof pointSchema>

export const subagentSchema = z.looseObject({ id: z.string(), name: z.string(), parent: z.string(), adapter: z.string(), isBusy: z.boolean(), machine: z.string() })

export type Subagent = z.infer<typeof subagentSchema>

export const candidateSchema = z.looseObject({ target: z.string(), os: z.string(), isOnline: z.boolean() })

export const addingSchema = z.looseObject({ target: z.string(), error: z.string().optional() })

export const inviteSchema = z.looseObject({ link: z.string(), command: z.string(), expiresAt: z.string() })

export const movedSchema = z.looseObject({ session: z.string(), to: z.string(), step: z.enum(['waiting', 'uploading', 'moving', 'moved', 'failed']), line: z.string() })

const tokensSchema = z.object({ input: z.number(), output: z.number(), cache_write: z.number(), cache_read: z.number() })

export type Tokens = z.infer<typeof tokensSchema>

const usageRowSchema = z.looseObject({ key: z.string(), label: z.string(), tokens: tokensSchema, cost: tokensSchema })

export type UsageRow = z.infer<typeof usageRowSchema>

export const usageTableSchema = z.looseObject({ today: z.string(), rows: z.array(usageRowSchema), total: usageRowSchema, days: z.array(z.object({ day: z.string(), rows: z.array(usageRowSchema) })) }).nullable()

const familyCounts = z.record(z.string(), z.number())

export const accountSchema = z.looseObject({
  name: z.string(),
  auth_index: z.string().optional(),
  plan: z.string().optional(),
  known: z.boolean(),
  used: z.number(),
  resets_at: z.string().optional(),
  projected: z.boolean(),
  empty: z.boolean(),
  signed_out: z.boolean(),
  signs_out_at: z.string().optional(),
  refused: z.string().optional(),
  throttled_at: z.string().optional(),
  reset: z.object({ label: z.string(), left: z.number(), expires: z.string() }).optional(),
  agents: familyCounts,
  limits: familyCounts,
})

export type Account = z.infer<typeof accountSchema>

export const codexSchema = z.looseObject({ name: z.string(), known: z.boolean(), used: z.number(), resets_at: z.string().optional(), projected: z.boolean(), empty: z.boolean() })

export type Codex = z.infer<typeof codexSchema>

export const poolViewSchema = z.looseObject({
  reading: z
    .looseObject({
      status: z.looseObject({
        now: z.string(),
        pool: z.looseObject({ used: z.number(), even: z.number(), pace: z.number().optional(), next_refill: z.string().optional(), refill_gain: z.number(), agents: z.number(), accounts: z.number(), known: z.number(), limit_reached: z.boolean() }),
        accounts: z.array(accountSchema),
        codex: z.array(codexSchema),
        log: z.array(z.object({ at: z.string(), level: z.string(), text: z.string() })),
      }),
      blocks: z.record(z.string(), z.array(z.object({ model: z.string().optional(), until: z.string(), reason: z.string() }))),
    })
    .nullable(),
  problem: z.enum(['proxy-down', 'plugin-off', 'unreadable']).nullable(),
})

export type PoolView = z.infer<typeof poolViewSchema>
