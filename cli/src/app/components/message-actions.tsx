import { useMutation } from '@tanstack/react-query'
import { AlarmClock, Bookmark, Check, CircleDot, Copy, Forward, Link2, MessageSquareText, Pencil, Quote, SmilePlus } from 'lucide-react'
import { Fragment, useState, type ReactNode } from 'react'
import { threadLevels, type BoardMessage, type ThreadLevel } from '../../shared/board.js'
import { threadPath } from '../../shared/links.js'
import { askForward } from '../lib/forward.js'
import { copyLinkTo } from '../lib/link.js'
import { plainOf, withoutFrontMatter } from '../lib/text.js'
import { inboxAct, notifyAboutThread, react } from '../lib/thread-acts.js'
import { cn } from '../lib/utils.js'
import { bellOf, threadLevelNames, threadLevelsItem } from './notification-settings.js'
import { remindChoices, useRemind } from './remind.js'
import { Button } from './ui/button.js'
import { type Action } from './ui/context-menu.js'
import { Dialog, DialogPopup, DialogTitle } from './ui/dialog.js'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from './ui/menu.js'
import { Tooltip, TooltipPopup, TooltipTrigger } from './ui/tooltip.js'

export const glyphs: Readonly<Record<string, string>> = { thumbs_up: '👍', check: '✅', heart: '❤️', party: '🎉' }

/** The reactions the bar over a post gives in one press, as Slack's bar does. */
const quickReactions = ['thumbs_up', 'check'] as const

/** A sheet that rises from the bottom of a phone. */
export const sheetPopup = 'fixed inset-x-0 bottom-0 gap-1 rounded-t-2xl rounded-b-none border-x-0 border-b-0 bg-card px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] ease-[cubic-bezier(0.32,0.72,0,1)] data-ending-style:translate-y-full data-starting-style:translate-y-full data-ending-style:scale-100 data-starting-style:scale-100 data-ending-style:opacity-100 data-starting-style:opacity-100'

export function useReact(message: BoardMessage) {
  return useMutation({ mutationFn: ({ emoji, remove }: { readonly emoji: string; readonly remove: boolean }) => react(message.id, emoji, !remove) })
}

export function useMessageActions(message: BoardMessage, thread: string) {
  const react = useReact(message)
  const mark = useMutation({ mutationFn: (does: 'unread') => inboxAct(message.id, does) })
  const remind = useRemind(thread)
  const [copied, setCopied] = useState(false)
  const copyLink = () => {
    copyLinkTo(threadPath(thread, { channel: message.channel, at: message.re === null ? undefined : message.id }))
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1200)
  }
  const settle = useMutation({ mutationFn: (does: 'done' | 'save' | 'unsave') => inboxAct(thread, does) })
  return { react, mark, settle, reminders: remindChoices(remind.mutate, thread), copied, copyLink }
}

export function messageItems({ react, mark, settle, reminders, copyLink }: Pick<ReturnType<typeof useMessageActions>, 'react' | 'mark' | 'settle' | 'reminders' | 'copyLink'>, message: BoardMessage, isOwn: boolean, onReply: (() => void) | undefined, onEdit: (() => void) | undefined, level: ThreadLevel = 'mentions', replyName = 'Reply in thread', onQuote?: () => void): Action[] {
  return [
    { label: 'React', icon: <SmilePlus />, items: Object.entries(glyphs).map(([emoji, glyph]) => ({ label: glyph, onSelect: () => react.mutate({ emoji, remove: false }) })) },
    ...(onReply === undefined ? [] : [{ label: replyName, icon: <MessageSquareText />, onSelect: onReply }]),
    ...(onQuote === undefined ? [] : [{ label: 'Quote', icon: <Quote />, onSelect: onQuote }]),
    { label: 'Forward', icon: <Forward />, onSelect: () => askForward(message) },
    { label: 'Mark unread', icon: <CircleDot />, onSelect: () => mark.mutate('unread') },
    { label: 'Snooze', icon: <AlarmClock />, items: reminders },
    ...(message.re === null
      ? [
          threadLevelsItem(message.id, level),
          { label: 'Save for later', icon: <Bookmark />, onSelect: () => settle.mutate('save') },
          { label: 'Done', icon: <Check />, onSelect: () => settle.mutate('done') },
        ]
      : []),
    null,
    { label: 'Copy link', icon: <Link2 />, onSelect: copyLink },
    { label: 'Copy text', icon: <Copy />, onSelect: () => void navigator.clipboard.writeText(withoutFrontMatter(message.text)) },
    ...(isOwn && onEdit !== undefined ? [{ label: 'Edit message', icon: <Pencil />, onSelect: onEdit }] : []),
  ]
}

export function MessageActions({ message, actions, level, isOwn, isActive = true, isSheetOpen, onSheetChange, onMenuChange, onReply, replyName = 'Reply in thread', onEdit, onQuote }: { readonly onQuote?: (() => void) | undefined; readonly replyName?: string; readonly message: BoardMessage; readonly actions: ReturnType<typeof useMessageActions>; readonly level?: ThreadLevel | undefined; readonly isOwn: boolean; readonly isActive?: boolean; readonly isSheetOpen: boolean; readonly onSheetChange: (isOpen: boolean) => void; readonly onMenuChange?: (isOpen: boolean) => void; readonly onReply?: (() => void) | undefined; readonly onEdit?: (() => void) | undefined }) {
  const { react, mark, copied, copyLink } = actions
  const [openMenus, setOpenMenus] = useState(0)
  const onMenuOpenChange = (open: boolean) => {
    setOpenMenus((count) => {
      const next = Math.max(0, count + (open ? 1 : -1))
      onMenuChange?.(next > 0)
      return next
    })
  }
  const action = (label: string, icon: ReactNode, onClick?: () => void) => (
    <Tooltip>
      <TooltipTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label={label} onClick={onClick} />}>{icon}</TooltipTrigger>
      <TooltipPopup>{label}</TooltipPopup>
    </Tooltip>
  )
  return (
    <>
      {(isActive || openMenus > 0) && (
        <div className="absolute -top-4 right-4 z-10 hidden items-center gap-0.5 rounded-lg border border-border bg-popover p-0.5 shadow-md group-hover:flex has-[[data-popup-open]]:flex">
          {quickReactions.map((emoji) => (
            <Fragment key={emoji}>{action(`React with :${emoji}:`, <span className="text-base leading-none">{glyphs[emoji]}</span>, () => react.mutate({ emoji, remove: false }))}</Fragment>
          ))}
          <DropdownMenu onOpenChange={onMenuOpenChange}>
            <Tooltip>
              <TooltipTrigger render={<DropdownMenuTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label="React" />} />}>
                <SmilePlus />
              </TooltipTrigger>
              <TooltipPopup>React</TooltipPopup>
            </Tooltip>
            <DropdownMenuContent align="end" className="flex-row">
              <div className="flex gap-0.5">
                {Object.entries(glyphs).map(([emoji, glyph]) => (
                  <DropdownMenuItem key={emoji} onClick={() => react.mutate({ emoji, remove: false })} className="justify-center px-1.5 text-base">
                    {glyph}
                  </DropdownMenuItem>
                ))}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
          {onReply !== undefined && action(replyName, <MessageSquareText />, onReply)}
          {onQuote !== undefined && action('Quote', <Quote />, onQuote)}
          {action('Forward', <Forward />, () => askForward(message))}
          {action('Mark unread', <CircleDot />, () => mark.mutate('unread'))}
          <DropdownMenu onOpenChange={onMenuOpenChange}>
            <Tooltip>
              <TooltipTrigger render={<DropdownMenuTrigger render={<Button variant="ghost-muted" size="icon-sm" aria-label="Remind me about this" />} />}>
                <AlarmClock />
              </TooltipTrigger>
              <TooltipPopup>Remind me about this</TooltipPopup>
            </Tooltip>
            <DropdownMenuContent align="end">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Remind me about this</DropdownMenuLabel>
                {actions.reminders.map((each) => (
                  <DropdownMenuItem key={each.label} onClick={each.onSelect}>
                    {each.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          {action(copied ? 'Copied' : 'Copy link', copied ? <Check /> : <Link2 />, copyLink)}
          {isOwn && onEdit !== undefined && action('Edit message', <Pencil />, onEdit)}
        </div>
      )}
      {isSheetOpen && <ActionSheet isOpen={isSheetOpen} message={message} isOwn={isOwn} level={level} actions={{ react, mark, reminders: actions.reminders, copyLink }} onClose={() => onSheetChange(false)} onReply={onReply} replyName={replyName} onEdit={onEdit} onQuote={onQuote} />}
    </>
  )
}

const sheetItem = 'flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[15px] active:bg-accent'

type SheetProps = { readonly onQuote?: (() => void) | undefined; readonly replyName: string; readonly message: BoardMessage; readonly level?: ThreadLevel | undefined; readonly isOwn: boolean; readonly actions: Pick<ReturnType<typeof useMessageActions>, 'react' | 'mark' | 'reminders' | 'copyLink'>; readonly onClose: () => void; readonly onReply?: (() => void) | undefined; readonly onEdit?: (() => void) | undefined }

function ActionSheet({ isOpen, ...props }: SheetProps & { readonly isOpen: boolean }) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && props.onClose()}>
      <DialogPopup
        variant="solid"
        showCloseButton={false}
        bottomStickOnMobile={false}
        initialFocus={false}
        className={sheetPopup}
      >
        <SheetRows {...props} />
      </DialogPopup>
    </Dialog>
  )
}

/** The rows of the sheet, which start over each time it opens. */
function SheetRows({ message, level = 'mentions', isOwn, actions, onClose, onReply, replyName, onEdit, onQuote }: SheetProps) {
  const [page, setPage] = useState<'remind' | 'notify'>()
  const then = (does: () => void) => () => {
    does()
    onClose()
  }
  return (
    <>
      <span className="mx-auto mb-1 h-1 w-9 rounded-full bg-muted-foreground/30" aria-hidden />
      <DialogTitle className="sr-only">{page === 'remind' ? 'Snooze' : page === 'notify' ? 'Notifications' : 'Message actions'}</DialogTitle>
      {page === 'notify' ? (
        <>
          <div className="px-3 pt-1 pb-1 text-xs font-medium text-muted-foreground">Notifications</div>
          {threadLevels.map((each) => (
            <button key={each} type="button" aria-pressed={each === level} className={cn(sheetItem, 'justify-between')} onClick={then(() => void notifyAboutThread(message.id, each).catch(() => undefined))}>
              {threadLevelNames[each]} {each === level && <Check className="size-5 text-muted-foreground" />}
            </button>
          ))}
        </>
      ) : page === 'remind' ? (
        <>
          <div className="px-3 pt-1 pb-1 text-xs font-medium text-muted-foreground">Remind me about this</div>
          {actions.reminders.map((each) => (
            <button key={each.label} type="button" className={sheetItem} onClick={then(each.onSelect)}>
              {each.label}
            </button>
          ))}
        </>
      ) : (
        <>
          <div className="flex justify-around px-1 pb-1">
            {Object.entries(glyphs).map(([emoji, glyph]) => (
              <button key={emoji} type="button" aria-label={`React ${emoji}`} onClick={then(() => actions.react.mutate({ emoji, remove: false }))} className="flex size-12 items-center justify-center rounded-full bg-accent text-2xl active:bg-foreground/15">
                {glyph}
              </button>
            ))}
          </div>
          {onReply !== undefined && (
            <button type="button" className={sheetItem} onClick={then(onReply)}>
              <MessageSquareText className="size-5 text-muted-foreground" /> {replyName}
            </button>
          )}
          {onQuote !== undefined && (
            <button type="button" className={sheetItem} onClick={then(onQuote)}>
              <Quote className="size-5 text-muted-foreground" /> Quote
            </button>
          )}
          <button type="button" className={sheetItem} onClick={then(() => askForward(message))}>
            <Forward className="size-5 text-muted-foreground" /> Forward
          </button>
          <button type="button" className={sheetItem} onClick={then(() => actions.mark.mutate('unread'))}>
            <CircleDot className="size-5 text-muted-foreground" /> Mark unread
          </button>
          <button type="button" className={sheetItem} onClick={() => setPage('remind')}>
            <AlarmClock className="size-5 text-muted-foreground" /> Remind me about this
          </button>
          {message.re === null && (
            <button type="button" className={sheetItem} onClick={() => setPage('notify')}>
              <span className="text-muted-foreground [&_svg]:size-5">{bellOf(level)}</span> Notifications
            </button>
          )}
          <button type="button" className={sheetItem} onClick={then(actions.copyLink)}>
            <Link2 className="size-5 text-muted-foreground" /> Copy link
          </button>
          <button type="button" className={sheetItem} onClick={then(() => void navigator.clipboard.writeText(withoutFrontMatter(message.text)))}>
            <Copy className="size-5 text-muted-foreground" /> Copy text
          </button>
          {isOwn && onEdit !== undefined && (
            <button type="button" className={sheetItem} onClick={then(onEdit)}>
              <Pencil className="size-5 text-muted-foreground" /> Edit message
            </button>
          )}
        </>
      )}
    </>
  )
}

export { plainOf }
