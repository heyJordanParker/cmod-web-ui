import type { ActingAccount } from '@cmodjs/core/mod.js'

/** What the server reads or does by itself. The Board shows it what the person sees, and changes nothing of theirs for it. */
export const app: ActingAccount = { account: 'app+web' }

/** A button, a key, or a row the person pressed. */
export const pressed: ActingAccount = { account: 'person', by: 'press' }

/** A text the person wrote. */
export const typed: ActingAccount = { account: 'person', by: 'type' }

/** What stood on the person's screen, which only marks it as read. */
export const viewed: ActingAccount = { account: 'person', by: 'view' }
