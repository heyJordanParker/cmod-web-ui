import { PlainApp, PlainScreen } from './components/plain-screen.js'
import { createRootRoute, createRoute, createRouter, redirect, stripSearchParams } from '@tanstack/react-router'
import { z } from 'zod'
import { ruleSchema } from '../shared/board.js'
import { activityViews } from '../shared/activity.js'
import { Shell } from './components/shell.js'
import { queries, queryClient } from './lib/query.js'
import { pageSize } from './screens/conversation.js'
import { BoardScreen } from './screens/board.js'
import { ActivityScreen } from './screens/activity.js'
import { LogScreen } from './screens/log.js'
import { MachinesScreen } from './screens/machines.js'
import { NewSessionScreen } from './screens/new.js'
import { ProjectBoardScreen } from './screens/project-board.js'
import { ProjectScreen } from './screens/project.js'
import { RolesScreen } from './screens/roles.js'
import { SessionScreen } from './screens/session.js'
import { ModsScreen, NotificationsScreen, SettingsLayout } from './screens/settings.js'
import { InstructionsScreen } from './screens/instructions.js'
import { UsageScreen } from './screens/usage.js'

const rootRoute = createRootRoute({ component: Shell, errorComponent: PlainApp, validateSearch: z.object({ artifact: z.string().optional(), file: z.string().optional(), line: z.number().int().optional(), from: z.string().optional(), diff: z.string().optional(), version: z.string().optional() }) })

const newRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: NewSessionScreen })

export const sessionRoute = createRoute({ getParentRoute: () => rootRoute, path: '/sessions/$id', validateSearch: z.object({ at: z.string().optional() }), loaderDeps: ({ search }) => ({ at: search.at }), loader: ({ params, deps }) => void queryClient.prefetchQuery(queries.messages(params.id, pageSize, deps.at)), component: SessionScreen })


export const boardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/board',
  validateSearch: z.object({ view: z.literal('activity').optional(), show: z.enum(activityViews).optional().catch(undefined), channel: z.string().optional(), filter: z.string().optional(), rules: z.array(ruleSchema).optional(), thread: z.string().optional(), at: z.string().optional(), under: z.string().optional(), q: z.string().optional(), finished: z.boolean().optional() }),
  beforeLoad: ({ search }) => {
    if (search.filter !== undefined) throw redirect({ to: '/board', search: { ...search, filter: undefined, channel: search.filter } })
  },
  loaderDeps: ({ search }) => ({ channel: search.channel, rules: search.rules, thread: search.thread }),
  loader: ({ deps }) => {
    const rules = deps.rules ?? [{ channels: deps.channel === undefined ? [] : [deps.channel], labels: [] }]
    for (const rule of rules) void queryClient.prefetchQuery(queries.threads(rule.channels, rule.labels))
    if (deps.thread !== undefined) void queryClient.prefetchQuery(queries.thread(deps.thread))
  },
  component: () => (boardRoute.useSearch().view === 'activity' ? <ActivityScreen /> : <BoardScreen />),
})

export const projectRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/projects/$owner/$name',
  loader: ({ params: { owner, name } }) => {
    void queryClient.prefetchQuery(queries.project(owner, name))
    void queryClient.prefetchQuery(queries.projectAgents(owner, name))
    void queryClient.prefetchQuery(queries.projectTokens(owner, name))
    void queryClient.prefetchQuery(queries.projectCommits(owner, name))
    void queryClient.prefetchQuery(queries.projectWork(owner, name))
  },
  component: ProjectScreen,
})

export const projectBoardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/projects/$owner/$name/board',
  validateSearch: z.object({ thread: z.string().optional(), under: z.string().optional() }),
  loader: ({ params: { owner, name } }) => {
    void queryClient.prefetchQuery(queries.projectWork(owner, name))
    void queryClient.prefetchQuery(queries.projectFinished(owner, name))
  },
  component: ProjectBoardScreen,
})

const usageDefaults = { period: 'week', by: 'project', units: 'cost' } as const

const usageSearch = z.object({
  period: z.enum(['today', 'yesterday', 'week', 'month', 'quarter']).default(usageDefaults.period),
  by: z.enum(['account', 'model', 'agent', 'project', 'worktree', 'time']).default(usageDefaults.by),
  project: z.string().optional(),
  units: z.enum(['cost', 'tokens']).default(usageDefaults.units),
})

export type UsageSearch = z.infer<typeof usageSearch>

export const usageRoute = createRoute({ getParentRoute: () => rootRoute, path: '/usage', validateSearch: usageSearch, search: { middlewares: [stripSearchParams(usageDefaults)] }, loaderDeps: ({ search }) => search, loader: ({ deps }) => {
    void queryClient.prefetchQuery(queries.usage())
    void queryClient.prefetchQuery(queries.usageTable(deps))
  }, component: UsageScreen })

const settingsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/settings', component: SettingsLayout })

const settingsIndexRoute = createRoute({ getParentRoute: () => settingsRoute, path: '/', beforeLoad: () => redirect({ to: '/settings/mods' }) })

const modsRoute = createRoute({ getParentRoute: () => settingsRoute, path: 'mods', component: ModsScreen })

const modSettingsRoute = createRoute({ getParentRoute: () => modsRoute, path: '$mod' })

const rolesRoute = createRoute({ getParentRoute: () => settingsRoute, path: 'roles', loader: () => void queryClient.prefetchQuery(queries.roles()), component: RolesScreen })

const agentsRoute = createRoute({ getParentRoute: () => settingsRoute, path: 'agents', loader: () => void queryClient.prefetchQuery(queries.looks()), component: () => <InstructionsScreen kind="agents" /> })

const agentRoute = createRoute({ getParentRoute: () => agentsRoute, path: '$name', validateSearch: z.object({ project: z.string().optional() }), loaderDeps: ({ search }) => search, loader: ({ params, deps }) => void queryClient.prefetchQuery(queries.instruction('agents', params.name, deps.project)) })

const skillsRoute = createRoute({ getParentRoute: () => settingsRoute, path: 'skills', loader: () => void queryClient.prefetchQuery(queries.instructions()), component: () => <InstructionsScreen kind="skills" /> })

const skillRoute = createRoute({ getParentRoute: () => skillsRoute, path: '$name', loader: ({ params }) => void queryClient.prefetchQuery(queries.instruction('skills', params.name, undefined)) })

const machinesRoute = createRoute({ getParentRoute: () => settingsRoute, path: 'machines', loader: () => void queryClient.prefetchQuery(queries.machines()), component: MachinesScreen })

const notificationsRoute = createRoute({ getParentRoute: () => settingsRoute, path: 'notifications', component: NotificationsScreen })

export const logRoute = createRoute({ getParentRoute: () => settingsRoute, path: 'log', validateSearch: z.object({ mod: z.string().optional() }), loader: () => void queryClient.prefetchQuery(queries.log()), component: LogScreen })

const routeTree = rootRoute.addChildren([newRoute, sessionRoute, boardRoute, projectRoute, projectBoardRoute, usageRoute, settingsRoute.addChildren([settingsIndexRoute, modsRoute.addChildren([modSettingsRoute]), agentsRoute.addChildren([agentRoute]), skillsRoute.addChildren([skillRoute]), machinesRoute, rolesRoute, notificationsRoute, logRoute])])

export const router = createRouter({ routeTree, defaultPreload: 'intent', defaultErrorComponent: PlainScreen })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
