import { createRootRoute, createRoute, createRouter, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import { Shell } from './components/shell.js'
import { BoardScreen } from './screens/board.js'
import { InboxScreen } from './screens/inbox.js'
import { LogScreen } from './screens/log.js'
import { MachinesScreen } from './screens/machines.js'
import { NewSessionScreen } from './screens/new.js'
import { SessionScreen } from './screens/session.js'
import { ModSettings, ModsList, SettingsLayout } from './screens/settings.js'
import { UsageScreen } from './screens/usage.js'

const rootRoute = createRootRoute({ component: Shell })

const newRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: NewSessionScreen })

export const sessionRoute = createRoute({ getParentRoute: () => rootRoute, path: '/sessions/$id', component: SessionScreen })

export const inboxRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/inbox',
  validateSearch: z.object({ view: z.enum(['needs', 'reports', 'all', 'archive']).optional(), project: z.string().optional(), item: z.string().optional() }),
  component: InboxScreen,
})

export const boardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/board',
  validateSearch: z.object({ channel: z.string().optional(), thread: z.string().optional(), state: z.enum(['open', 'waiting', 'all']).optional() }),
  component: BoardScreen,
})

const usageRoute = createRoute({ getParentRoute: () => rootRoute, path: '/usage', component: UsageScreen })

const settingsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/settings', component: SettingsLayout })

const settingsIndexRoute = createRoute({ getParentRoute: () => settingsRoute, path: '/', beforeLoad: () => redirect({ to: '/settings/mods' }) })

const modsRoute = createRoute({ getParentRoute: () => settingsRoute, path: 'mods', component: ModsList })

export const modSettingsRoute = createRoute({ getParentRoute: () => settingsRoute, path: 'mods/$mod', component: ModSettings })

const machinesRoute = createRoute({ getParentRoute: () => settingsRoute, path: 'machines', component: MachinesScreen })

export const logRoute = createRoute({ getParentRoute: () => settingsRoute, path: 'log', validateSearch: z.object({ mod: z.string().optional() }), component: LogScreen })

const routeTree = rootRoute.addChildren([newRoute, sessionRoute, inboxRoute, boardRoute, usageRoute, settingsRoute.addChildren([settingsIndexRoute, modsRoute, modSettingsRoute, machinesRoute, logRoute])])

export const router = createRouter({ routeTree, defaultPreload: 'intent' })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
