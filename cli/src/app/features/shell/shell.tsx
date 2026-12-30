import { Outlet, useRouterState } from '@tanstack/react-router'
import type { ComponentProps } from 'react'
import { OpenArtifact } from '../../components/artifact.js'
import { CommandMenu } from '../../components/command-menu.js'
import { FilePreview } from '../../components/file-preview.js'
import { ForwardHost } from '../../components/forward.js'
import { Notices } from '../../components/notice.js'
import { PanePlace } from '../../components/pane.js'
import { Part } from '../../components/part.js'
import { PlainFile, PlainPlaces } from '../../components/plain-screen.js'
import { CustomTimeHost } from '../../components/remind.js'
import { SearchPane } from '../../components/search-pane.js'
import { GuestBar, SignInHost } from '../../components/sign-in.js'
import { AppContextMenu } from '../../components/ui/context-menu.js'
import { Sidebar as SidebarFrame, SidebarInset, SidebarProvider, SidebarRail } from '../../components/ui/sidebar.js'
import { useIsGuest } from '../../lib/account.js'
import { useNotifications } from '../../lib/notifications.js'
import { usePane } from '../../lib/search-pane.js'
import { stored } from '../../lib/storage.js'
import { cn } from '../../lib/utils.js'
import { DropOverlay } from './drop-overlay.js'
import { useDrops, useSearchKey, useSessionKeys } from './screen-hooks.js'
import { Sidebar } from './sidebar.js'

/** A menu or a notice over the screen holds nothing of its own. */
const nothing = () => null

/** A part that stands over the screen. It is drawn again at the next place. */
function Over({ name, plain, children }: Pick<ComponentProps<typeof Part>, 'name' | 'plain' | 'children'>) {
  const at = useRouterState({ select: ({ location }) => location.href })
  return (
    <Part name={name} of={at} plain={plain}>
      {children}
    </Part>
  )
}

export function Shell() {
  const isGuest = useIsGuest()
  useNotifications()
  useSessionKeys()
  useDrops()
  const isSearching = usePane().isOpen
  useSearchKey()
  return (
    <SidebarProvider kept={stored.sidebarOpen} className="h-dvh overflow-hidden bg-background">
      <SidebarFrame collapsible="offcanvas" resizable={{ minWidth: 220, maxWidth: 480, kept: stored.sidebarWidth }} className="border-r border-sidebar-border">
        <Part name="the sidebar" plain={() => <PlainPlaces />}>
          <Sidebar />
        </Part>
        <SidebarRail />
      </SidebarFrame>
      <div className="relative flex min-w-0 flex-1">
        <SidebarInset data-drop-area="main" className={cn('h-dvh min-h-0 overflow-hidden', isGuest && '[--safe-top:0px]')}>
          <GuestBar />
          <Outlet />
          <Part name="the notices" plain={nothing}>
            <Notices />
          </Part>
        </SidebarInset>
        <PanePlace />
        {isSearching && (
          <Part name="the search" plain={nothing}>
            <SearchPane />
          </Part>
        )}
      </div>
      <Over name="the file preview" plain={() => <PlainFile />}>
        <FilePreview />
      </Over>
      <Over name="an artifact in full screen" plain={nothing}>
        <OpenArtifact />
      </Over>
      <Over name="the command menu" plain={nothing}>
        <CommandMenu />
      </Over>
      <Over name="the time picker" plain={nothing}>
        <CustomTimeHost />
      </Over>
      <Over name="the forward window" plain={nothing}>
        <ForwardHost />
      </Over>
      <Over name="the question to sign in" plain={nothing}>
        <SignInHost />
      </Over>
      <Over name="the menu of a right click" plain={nothing}>
        <AppContextMenu />
      </Over>
      <Part name="the place a dragged file goes" plain={nothing}>
        <DropOverlay />
      </Part>
    </SidebarProvider>
  )
}
