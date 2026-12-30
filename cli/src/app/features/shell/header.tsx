import type { ReactNode } from 'react'
import { SidebarTrigger } from '../../components/ui/sidebar.js'
import { cn } from '../../lib/utils.js'

function MenuButton() {
  return <SidebarTrigger className="-ml-1.5 md:hidden" />
}

export function Header({ children, actions, className }: { readonly children: ReactNode; readonly actions?: ReactNode; readonly className?: string | undefined }) {
  return (
    <header className={cn('flex h-13 shrink-0 items-center gap-2 border-b border-border px-4 pt-[var(--safe-top,env(safe-area-inset-top))]', className)}>
      <MenuButton />
      <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>
      {actions}
    </header>
  )
}
