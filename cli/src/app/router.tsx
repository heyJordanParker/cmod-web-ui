import { createRootRoute, createRoute, createRouter, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import { Shell } from './components/shell.js'
import { ComputerScreen } from './screens/computer.js'
import { LogScreen } from './screens/log.js'
import { MachinesScreen } from './screens/machines.js'
import { UsageScreen } from './screens/usage.js'
import { SessionScreen } from './screens/session.js'
import { SessionsScreen, SessionsEmpty } from './screens/sessions.js'
import { SettingsScreen, SettingsEmpty, ModSettings } from './screens/settings.js'

const rootRoute = createRootRoute({ component: Shell })

const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', beforeLoad: () => redirect({ to: '/sessions' }) })

const sessionsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/sessions', component: SessionsScreen })

const sessionsIndexRoute = createRoute({ getParentRoute: () => sessionsRoute, path: '/', component: SessionsEmpty })

export const sessionRoute = createRoute({
  getParentRoute: () => sessionsRoute,
  path: '$id',
  validateSearch: z.object({ tab: z.string().optional(), at: z.string().optional() }),
  component: SessionScreen,
})

export const computerRoute = createRoute({ getParentRoute: () => rootRoute, path: '/computer/$mod/$view', component: ComputerScreen })

const settingsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/settings', component: SettingsScreen })

const settingsIndexRoute = createRoute({ getParentRoute: () => settingsRoute, path: '/', component: SettingsEmpty })

export const modSettingsRoute = createRoute({ getParentRoute: () => settingsRoute, path: '$mod', component: ModSettings })

export const logRoute = createRoute({ getParentRoute: () => rootRoute, path: '/log', validateSearch: z.object({ mod: z.string().optional() }), component: LogScreen })

const machinesRoute = createRoute({ getParentRoute: () => rootRoute, path: '/machines', component: MachinesScreen })

const usageRoute = createRoute({ getParentRoute: () => rootRoute, path: '/usage', component: UsageScreen })

const routeTree = rootRoute.addChildren([indexRoute, sessionsRoute.addChildren([sessionsIndexRoute, sessionRoute]), computerRoute, machinesRoute, usageRoute, settingsRoute.addChildren([settingsIndexRoute, modSettingsRoute]), logRoute])

export const router = createRouter({ routeTree, defaultPreload: 'intent' })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
