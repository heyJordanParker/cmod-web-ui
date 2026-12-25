import { useMutation } from '@tanstack/react-query'
import { settleAsked, signIn, useAsked, useIsGuest, type Pressed } from '../lib/account.js'
import { pullDrafts } from '../lib/drafts.js'
import { Asking, AskedDialog } from './asked.js'
import { Button } from './ui/button.js'
import { DialogAction, DialogDescription, DialogFooter, DialogHeader, DialogPopup, DialogTitle } from './ui/dialog.js'

const useSignIn = () => useMutation({ mutationFn: signIn, onSuccess: () => void pullDrafts() })

/** Over everything a guest reads, on every screen. */
export function GuestBar() {
  const isGuest = useIsGuest()
  const sign = useSignIn()
  if (!isGuest) return null
  return (
    <div data-guest className="flex shrink-0 items-center gap-3 border-b border-border bg-card px-4 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2">
      <p className={sign.isError ? 'min-w-0 flex-1 text-[13px] text-destructive' : 'min-w-0 flex-1 text-[13px] text-muted-foreground'}>{sign.error?.message ?? 'You are reading as a guest'}</p>
      <Button type="button" size="sm" disabled={sign.isPending} onClick={() => sign.mutate()}>
        Sign in as Jordan
      </Button>
    </div>
  )
}

const words: Readonly<Record<Pressed, { readonly title: string; readonly then: string }>> = {
  reply: { title: 'Sign in to send your reply', then: 'Your reply stays in the box, and is sent once you sign in.' },
  post: { title: 'Sign in to post your message', then: 'Your message stays in the box, and is posted once you sign in.' },
  prompt: { title: 'Sign in to send your prompt', then: 'Your prompt stays in the box, and is sent once you sign in.' },
  answer: { title: 'Sign in to send your answer', then: 'Your answer is sent once you sign in.' },
  other: { title: 'Sign in to do this', then: 'What you pressed is done once you sign in.' },
}

function SignInDialog({ pressed }: { readonly pressed: Pressed }) {
  const sign = useSignIn()
  const { title, then } = words[pressed]
  return (
    <AskedDialog onOpenChange={(open) => !open && settleAsked(false)}>
      <DialogPopup className="max-w-sm" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="text-base">{title}</DialogTitle>
          <DialogDescription>You are reading as a guest. {then}</DialogDescription>
          {sign.isError && <p className="text-xs text-destructive">{sign.error.message}</p>}
        </DialogHeader>
        <DialogFooter variant="bare">
          <Button type="button" variant="ghost" onClick={() => settleAsked(false)}>
            Cancel
          </Button>
          <DialogAction type="button" disabled={sign.isPending} onClick={() => sign.mutate()}>
            Sign in as Jordan
          </DialogAction>
        </DialogFooter>
      </DialogPopup>
    </AskedDialog>
  )
}

/** Asks a guest who pressed something to sign in, on any screen. */
export function SignInHost() {
  const asked = useAsked()
  return <Asking>{asked !== undefined && <SignInDialog pressed={asked.pressed} />}</Asking>
}
