import { createContext, useContext, type ReactNode } from 'react'
import type { AnsweredOn } from '../../shared/artifacts.js'
import { Button } from './ui/button.js'

export type Press = { readonly answer: (text: string) => void; readonly isPending: boolean }

const PressContext = createContext<Press | null>(null)

export const PressProvider = PressContext.Provider

const PlaceContext = createContext<AnsweredOn | null>(null)

/** The post or the session whose text places an artifact, which an answer from that artifact names. */
export const PlaceProvider = PlaceContext.Provider

export const usePlace = () => useContext(PlaceContext)

export function PostButton({ value, className, children }: { readonly value?: string | undefined; readonly className?: string | undefined; readonly children?: ReactNode }) {
  const press = useContext(PressContext)
  const classes = (className ?? '').split(/\s+/)
  const label = value ?? textOf(children)
  return (
    <Button type="button" size="sm" variant={classes.includes('primary') ? 'default' : classes.includes('danger') ? 'destructive' : 'outline'} disabled={press === null || press.isPending || label === ''} onClick={() => press?.answer(label)} className="mx-0.5 my-1 align-middle">
      {children}
    </Button>
  )
}

function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  return ''
}
