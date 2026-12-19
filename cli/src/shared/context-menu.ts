
export type Click = {
  readonly isShift: boolean
  
  readonly isEditable: boolean
  readonly link: string | null
  
  readonly selected: string
  readonly mode: 'agents' | 'board'
  
  readonly hasBox: boolean
}

export type PaneItem = 'write' | 'new-session' | 'reload'

export type Fallback = { readonly kind: 'native' } | { readonly kind: 'link'; readonly href: string } | { readonly kind: 'selection'; readonly text: string } | { readonly kind: 'pane'; readonly items: readonly PaneItem[] }

export function fallbackMenu(click: Click): Fallback {
  if (click.isShift || click.isEditable) return { kind: 'native' }
  if (click.link !== null) return { kind: 'link', href: click.link }
  if (click.selected !== '') return { kind: 'selection', text: click.selected }
  const items: PaneItem[] = []
  if (click.hasBox) items.push('write')
  if (click.mode === 'agents') items.push('new-session')
  items.push('reload')
  return { kind: 'pane', items }
}

export function surfaceMenu(click: Click): 'own' | 'native' | 'app' {
  const fallback = fallbackMenu(click)
  if (fallback.kind === 'native') return 'native'
  return fallback.kind === 'pane' ? 'own' : 'app'
}
