import { createRootRoute, createRoute, createRouter, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import { Shell } from './components/shell.js'
import { LogScreen } from './screens/log.js'
import { MachinesScreen } from './screens/machines.js'
import { NewSessionScreen } from './screens/new.js'
import { SessionScreen } from './screens/session.js'
import { ModSettings, ModsList, SettingsLayout } from './screens/settings.js'
import { UsageScreen } from './screens/usage.js'

const rootRoute = createRootRoute({ component: Shell })

const newRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: NewSessionScreen })

export const sessionRoute = createRoute({ getParentRoute: () => rootRoute, path: '/sessions/$id', component: SessionScreen })

const usageRoute = createRoute({ getParentRoute: () => rootRoute, path: '/usage', component: UsageScreen })

const settingsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/settings', component: SettingsLayout })

const settingsIndexRoute = createRoute({ getParentRoute: () => settingsRoute, path: '/', beforeLoad: () => redirect({ to: '/settings/mods' }) })

const modsRoute = createRoute({ getParentRoute: () => settingsRoute, path: 'mods', component: ModsList })

export const modSettingsRoute = createRoute({ getParentRoute: () => settingsRoute, path: 'mods/$mod', component: ModSettings })

const machinesRoute = createRoute({ getParentRoute: () => settingsRoute, path: 'machines', component: MachinesScreen })

export const logRoute = createRoute({ getParentRoute: () => settingsRoute, path: 'log', validateSearch: z.object({ mod: z.string().optional() }), component: LogScreen })

const routeTree = rootRoute.addChildren([newRoute, sessionRoute, usageRoute, settingsRoute.addChildren([settingsIndexRoute, modsRoute, modSettingsRoute, machinesRoute, logRoute])])

export const router = createRouter({ routeTree, defaultPreload: 'intent' })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
