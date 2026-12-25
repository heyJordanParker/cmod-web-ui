import type { ActingAccount } from '@cmodjs/core/mod.js'
import { person } from '../shared/account.js'
import { accountNow } from './account.js'

/** The Board keeps what a test user does beside the real one, whichever act made the call. */
const by = (own: ActingAccount): ActingAccount => (accountNow() === person ? own : { account: accountNow() })

/** What the server reads or does by itself. The Board shows it what the person sees, and changes nothing of theirs for it. */
export const app = (): ActingAccount => by({ account: 'app+web' })

/** A button, a key, or a row the person pressed. */
export const pressed = (): ActingAccount => by({ account: person, by: 'press' })

/** A text the person wrote. */
export const typed = (): ActingAccount => by({ account: person, by: 'type' })

/** What stood on the person's screen, which only marks it as read. */
export const viewed = (): ActingAccount => by({ account: person, by: 'view' })
