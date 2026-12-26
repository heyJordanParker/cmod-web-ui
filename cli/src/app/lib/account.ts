import { useSyncExternalStore } from 'react'
import { accountIn, isTestUser, person } from '../../shared/account.js'

/** Who this browser is signed in as, or undefined for a guest. Every tab reads the one cookie. */
const accountNow = (): string | undefined => (typeof document === 'undefined' ? person : accountIn(document.cookie))

export const isGuest = (): boolean => accountNow() === undefined

/** Whether what a page does by itself, such as marking a session as read, may change what is real. */
export const isPerson = (): boolean => accountNow() === person

const listeners = new Set<() => void>()

const tell = () => listeners.forEach((listener) => listener())

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  document.addEventListener('visibilitychange', listener)
  return () => {
    listeners.delete(listener)
    document.removeEventListener('visibilitychange', listener)
  }
}

export const useIsGuest = (): boolean => useSyncExternalStore(subscribe, isGuest)

const started = accountNow()

/** Before the name of everything a test user's page keeps in the browser, so it never mixes with the person's. */
const before = isTestUser(started) ? `${started} ` : ''

export const ownName = (name: string): string => before + name

/** The browser's storage as the signed in account has it. */
export const ownStorage = {
  getItem: (key: string) => localStorage.getItem(before + key),
  setItem: (key: string, value: string) => localStorage.setItem(before + key, value),
  removeItem: (key: string) => localStorage.removeItem(before + key),
  keys: () => Object.keys(localStorage).flatMap((key) => (key.startsWith(before) ? [key.slice(before.length)] : [])),
}

/** What a guest pressed, for the words of the question. */
export type Pressed = 'reply' | 'post' | 'prompt' | 'answer' | 'other'

type Asked = { readonly pressed: Pressed; readonly answer: Promise<boolean>; readonly settle: (isSignedIn: boolean) => void }

let asked: Asked | undefined

export const useAsked = (): Asked | undefined => useSyncExternalStore(subscribe, () => asked)

export function settleAsked(isSignedIn: boolean): void {
  asked?.settle(isSignedIn)
  asked = undefined
  tell()
}

export class NotSignedIn extends Error {}

/** Asks a guest to sign in, and goes on once they did. */
export async function mustSignIn(pressed: Pressed): Promise<void> {
  if (!isGuest()) return
  if (asked === undefined) {
    let settle: (isSignedIn: boolean) => void = () => undefined
    const answer = new Promise<boolean>((done) => (settle = done))
    asked = { pressed, answer, settle }
    tell()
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
