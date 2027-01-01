import { create } from 'zustand'
import { accountIn, isTestUser, person } from '../../shared/account.js'
import { browserStore } from './storage.js'

/** Who this browser is signed in as, or undefined for a guest. Every tab reads the one cookie. */
const accountNow = (): string | undefined => (typeof document === 'undefined' ? person : accountIn(document.cookie))

/** Whether an account of the Board is the one this browser is signed in as. */
export const isYours = (account: string): boolean => account === accountNow()

export const isGuest = (): boolean => accountNow() === undefined

/** Whether what a page does by itself, such as marking a session as read, may change what is real. */
export const isPerson = (): boolean => accountNow() === person

/** Another tab can sign in or out, so a page reads the cookie again as a person comes back to it. */
const useSignedIn = create(() => ({ isGuest: isGuest() }))
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => useSignedIn.setState({ isGuest: isGuest() }))

export const useIsGuest = (): boolean => useSignedIn((state) => state.isGuest)

const started = accountNow()

/** Before the name of everything a test user's page keeps in the browser, so it never mixes with the person's. */
const before = isTestUser(started) ? `${started} ` : ''

export const ownName = (name: string): string => before + name

/** What `ownStorage` calls a key of the browser's storage, or undefined for one of another account. */
export const ownKey = (key: string): string | undefined => (key.startsWith(before) ? key.slice(before.length) : undefined)

/** The browser's storage as the signed in account has it. */
export const ownStorage = {
  getItem: (key: string) => browserStore.getItem(before + key),
  setItem: (key: string, value: string) => browserStore.setItem(before + key, value),
  removeItem: (key: string) => browserStore.removeItem(before + key),
  keys: () => browserStore.keys().flatMap((key) => ownKey(key) ?? []),
}

/** What a guest pressed, for the words of the question. */
export type Pressed = 'reply' | 'post' | 'prompt' | 'answer' | 'other'

type Asked = { readonly pressed: Pressed; readonly answer: Promise<boolean>; readonly settle: (isSignedIn: boolean) => void }

const useQuestion = create<{ readonly asked: Asked | undefined }>(() => ({ asked: undefined }))

export const useAsked = (): Asked | undefined => useQuestion((state) => state.asked)

export function settleAsked(isSignedIn: boolean): void {
  useQuestion.getState().asked?.settle(isSignedIn)
  useQuestion.setState({ asked: undefined })
  useSignedIn.setState({ isGuest: isGuest() })
}

export class NotSignedIn extends Error {}

/** Asks a guest to sign in, and goes on once they did. */
export async function mustSignIn(pressed: Pressed): Promise<void> {
  if (!isGuest()) return
  let { asked } = useQuestion.getState()
  if (asked === undefined) {
    let settle: (isSignedIn: boolean) => void = () => undefined
    const answer = new Promise<boolean>((done) => (settle = done))
    asked = { pressed, answer, settle }
    useQuestion.setState({ asked })
  }
  if (!(await asked.answer)) throw new NotSignedIn('You are reading as a guest.')
}

async function change(method: 'POST' | 'DELETE'): Promise<void> {
  const answer = await fetch('/api/account', { method })
  if (answer.ok) return
  const { error } = (await answer.json().catch(() => ({}))) as { readonly error?: string }
  throw new Error(error ?? 'The server did not answer. Check the network of this device.')
}

export async function signIn(): Promise<void> {
  await change('POST')
  settleAsked(true)
}

/** Makes this browser a guest, on a new page, so nothing of the account stays on it. */
export async function signOut(): Promise<void> {
  await change('DELETE')
  location.reload()
}
