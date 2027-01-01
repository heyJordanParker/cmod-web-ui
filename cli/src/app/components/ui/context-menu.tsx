import { ContextMenu as ContextMenuPrimitive } from '@base-ui/react/context-menu'
import { useNavigate } from '@tanstack/react-router'
import { Check, Copy, ExternalLink, Link2, PenLine, RotateCw, SquarePen } from 'lucide-react'
import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactElement, type ReactNode } from 'react'
import { copyLinkTo } from '../../lib/link.js'
import { fallbackMenu, surfaceMenu, type Click, type Fallback } from '../../../shared/context-menu.js'
import { Menu, MenuItem, MenuPopup, MenuSeparator, MenuShortcut, MenuSub, MenuSubPopup, MenuSubTrigger } from './menu.js'
import { stored } from '../../lib/storage.js'

export type Action = {
  readonly label: string
  readonly icon?: ReactNode
  readonly onSelect?: () => void
  readonly isDestructive?: boolean
  readonly isDisabled?: boolean
  /** The choice that holds now, in a menu that picks one. */
  readonly isOn?: boolean
  readonly items?: readonly Action[]
  /** The key that does it with no menu open. A letter also does it while its menu is open. */
  readonly shortcut?: string
} | null

function SubMenu({ action }: { readonly action: NonNullable<Action> }) {
  const [isOpen, setOpen] = useState(false)
  const popup = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!isOpen) return
    const frame = requestAnimationFrame(() => {
      if (popup.current?.contains(document.activeElement) === false) popup.current.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [isOpen])
  return (
    <MenuSub open={isOpen} onOpenChange={setOpen}>
      <MenuSubTrigger data-key={action.shortcut?.toLowerCase()} openOnHover={false} disabled={action.isDisabled}>
        {action.icon}
        {action.label}
        <Shortcut of={action} />
      </MenuSubTrigger>
      <MenuSubPopup ref={popup} title={action.label} onBack={() => setOpen(false)}>
        <MenuActions items={action.items ?? []} />
      </MenuSubPopup>
    </MenuSub>
  )
}

/** A phone has no keys to press, so it shows none. */
const Shortcut = ({ of: { shortcut } }: { readonly of: NonNullable<Action> }) => shortcut !== undefined && <MenuShortcut className="pointer-coarse:hidden [&+svg]:ms-0">{shortcut}</MenuShortcut>

export function MenuActions({ items }: { readonly items: readonly Action[] }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.length !== 1 || event.metaKey || event.ctrlKey || event.altKey || document.querySelectorAll('[role=menu]').length !== 1) return
      const item = document.querySelector<HTMLElement>(`[role=menu] [data-key="${CSS.escape(event.key.toLowerCase())}"]:not([data-disabled])`)
      if (item === null) return
      event.preventDefault()
      event.stopPropagation()
      item.click()
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [])
  return items.map((item, index) => {
    if (item === null) return <MenuSeparator key={`separator-${index}`} />
    if (item.items !== undefined) return <SubMenu key={item.label} action={item} />
    return (
      <MenuItem key={item.label} data-key={item.shortcut?.toLowerCase()} variant={item.isDestructive === true ? 'destructive' : 'default'} disabled={item.isDisabled} onClick={item.onSelect}>
        {item.icon}
        {item.label}
        <Shortcut of={item} />
        {item.isOn === true && <Check className="ml-auto" />}
      </MenuItem>
    )
  })
}


const editable = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])'

const textLink = '.prose-cmod a[href], a[href][target="_blank"]'

function clickOf(event: MouseEvent, isOnSurface: boolean): Click {
  const target = event.target instanceof Element ? event.target : null
  const anchor = target?.closest<HTMLAnchorElement>(isOnSurface ? textLink : 'a[href]') ?? null
  const isSidebar = target?.closest('[data-sidebar], nav') != null
  const selection = window.getSelection()
  const selected = target !== null && selection !== null && !selection.isCollapsed && selection.containsNode(target, true) ? selection.toString().trim() : ''
  return {
    isShift: event.shiftKey,
    isEditable: target?.closest(editable) != null,
    link: anchor?.href ?? null,
    selected,
    mode: (isSidebar ? stored.sidebarMode.read() === 'board' : location.pathname.startsWith('/board')) ? 'board' : 'agents',
    hasBox: target !== null && boxNear(target) !== null,
  }
}

function boxNear(element: Element): HTMLElement | null {
  for (let at: Element | null = element; at !== null; at = at.parentElement) {
    const box = at.querySelector<HTMLElement>('[data-message-box] [contenteditable]')
    if (box !== null) return box
    if (at.matches('main, nav')) return null
  }
  return null
}

export function ContextMenu({ items, children, isTouchSheet = false }: { readonly items: readonly Action[] | (() => readonly Action[]); readonly children: ReactElement; readonly isTouchSheet?: boolean }) {
  const [isOpen, setOpen] = useState(false)
  const onContextMenu = (event: ReactMouseEvent & { preventBaseUIHandler?: () => void }) => {
    const isTouch = (event.nativeEvent as PointerEvent).pointerType === 'touch'
    const answer = isTouch && isTouchSheet ? 'native' : surfaceMenu(clickOf(event.nativeEvent, true))
    if (answer === 'own') return
    event.preventBaseUIHandler?.()
    if (answer === 'native') event.stopPropagation()
  }
  if (typeof items !== 'function' && items.length === 0) return children
  const shown = isOpen ? (typeof items === 'function' ? items() : items) : undefined
  return (
    <ContextMenuPrimitive.Root open={isOpen} onOpenChange={setOpen}>
      <ContextMenuPrimitive.Trigger render={children} onContextMenu={onContextMenu} onTouchStart={isTouchSheet ? (event: { preventBaseUIHandler?: () => void }) => event.preventBaseUIHandler?.() : undefined} />
      <MenuPopup align="start" sideOffset={0}>
        {shown !== undefined && shown.length > 0 && <MenuActions items={shown} />}
      </MenuPopup>
    </ContextMenuPrimitive.Root>
  )
}

type Opened = { readonly x: number; readonly y: number; readonly menu: Exclude<Fallback, { kind: 'native' }>; readonly box: HTMLElement | null }

export function AppContextMenu() {
  const [opened, setOpened] = useState<Opened | null>(null)
  const focusing = useRef<HTMLElement | null>(null)
  const navigate = useNavigate()
  useEffect(() => {
    const onContextMenu = (event: MouseEvent) => {
      const menu = fallbackMenu(clickOf(event, false))
      if (menu.kind === 'native') return
      event.preventDefault()
      setOpened({ x: event.clientX, y: event.clientY, menu, box: event.target instanceof Element ? boxNear(event.target) : null })
    }
    document.addEventListener('contextmenu', onContextMenu)
    return () => document.removeEventListener('contextmenu', onContextMenu)
  }, [])
  const items = (): Action[] => {
    if (opened === null) return []
    const { menu } = opened
    if (menu.kind === 'link')
      return [
        { label: 'Open', icon: <Link2 />, onSelect: () => [...document.querySelectorAll<HTMLAnchorElement>('a[href]')].find((anchor) => anchor.href === menu.href)?.click() },
        { label: 'Open in new tab', icon: <ExternalLink />, onSelect: () => window.open(menu.href, '_blank', 'noopener') },
        { label: 'Copy link', icon: <Copy />, onSelect: () => copyLinkTo(menu.href) },
      ]
    if (menu.kind === 'selection') return [{ label: 'Copy', icon: <Copy />, onSelect: () => void navigator.clipboard.writeText(menu.text) }]
    return menu.items.map((item) =>
      item === 'write'
        ? { label: 'Write a message', icon: <PenLine />, onSelect: () => (focusing.current = opened.box) }
        : item === 'new-session'
          ? { label: 'New session', icon: <SquarePen />, onSelect: () => void navigate({ to: '/' }) }
          : { label: 'Reload', icon: <RotateCw />, onSelect: () => location.reload() },
    )
  }
  const anchor = opened === null ? undefined : { getBoundingClientRect: () => DOMRect.fromRect({ x: opened.x, y: opened.y, width: 0, height: 0 }) }
  return (
    <Menu open={opened !== null} onOpenChange={(isOpen) => !isOpen && setOpened(null)} onOpenChangeComplete={(isOpen) => !isOpen && (focusing.current?.focus(), (focusing.current = null))}>
      <MenuPopup anchor={anchor} align="start" sideOffset={0}>
        <MenuActions items={items()} />
      </MenuPopup>
    </Menu>
  )
}
