import { artifactPage, type ArtifactTheme } from '@cmodjs/core/artifacts.js'
import { z } from 'zod'
import { pageStore } from './page-store.js'

/** An artifact's newest version, whole. */
export const artifactSchema = z.looseObject({ id: z.string(), title: z.string(), type: z.enum(['text/html', 'text/markdown']), version: z.number(), text: z.string() })

export type Artifact = z.infer<typeof artifactSchema>

const placed = 'artifact:'

/** The artifact a picture in a text places, by its address, as in `![title](artifact:<id>)`. */
export const artifactIn = (src: string): string | undefined => (src.startsWith(placed) && src.length > placed.length ? src.slice(placed.length) : undefined)

/** What a page in its frame tells the app: its height, all it stored, the words of a button, or that the person pressed something in it, left it, or pressed Esc. */
export const pageMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('artifact.size'), height: z.number().positive() }),
  z.object({ type: z.literal('artifact.reply'), text: z.string() }),
  z.object({ type: z.literal('artifact.stored'), items: z.record(z.string(), z.string()) }),
  z.object({ type: z.literal('artifact.pressed') }),
  z.object({ type: z.literal('artifact.left') }),
  z.object({ type: z.literal('artifact.escape') }),
])

// A policy can only name what it allows. A private address is a number or ends in none of these, and `.net` stands out because Tailscale's names end in `ts.net`.
const publicNames = ['ai', 'app', 'co', 'com', 'dev', 'edu', 'gov', 'info', 'io', 'jsdelivr.net', 'cloudfront.net', 'ly', 'me', 'org', 'sh'].map((name) => `https://*.${name}`).join(' ')

const policy = `default-src ${publicNames} data: blob: 'unsafe-inline' 'unsafe-eval'; frame-src 'none'; form-action 'none'`

/** Gives a drawn page the app's other colors, so a switch between light and dark never loads it again. */
export const themeMessage = ({ appearance, colors }: ArtifactTheme) => ({ type: 'artifact.theme', style: { 'color-scheme': appearance, ...Object.fromEntries(Object.entries(colors).map(([name, value]) => [`--${name}`, value])) } })

const script = `addEventListener('message',({source,data})=>{if(source===parent&&data?.type==='artifact.theme')for(const [name,value] of Object.entries(data.style))document.documentElement.style.setProperty(name,value)});for(const kind of ['click','keydown'])addEventListener(kind,(event)=>{if(event.isTrusted)parent.postMessage({type:'artifact.pressed'},'*')},true);addEventListener('blur',()=>parent.postMessage({type:'artifact.left'},'*'));addEventListener('keydown',(event)=>{if(event.key==='Escape'&&!event.defaultPrevented)parent.postMessage({type:'artifact.escape'},'*')});addEventListener('click',(event)=>{const link=event.target.closest?.('a[href]');if(link!==null&&link!==undefined&&/^https?:/.test(link.href)){link.target='_blank';link.rel='noopener'}},true)`

const added = (stored: string) => `<!doctype html><meta http-equiv="Content-Security-Policy" content="${policy}"><style>html{overflow-y:hidden}html>body{background:none}</style><script>${pageStore(stored)};${script}</script>`

/** The draft that holds what a page stored, among those of the message boxes, so it reaches every device as they do. */
export const pageDraft = (id: string): string => `page:${id}`

/** A page as its frame loads it: with what it stored before, in the app's colors, on the color of the post it stands in, as tall as its content, and with its links in a new tab. */
export const framedPage = (html: string, theme: ArtifactTheme, stored = ''): string => artifactPage(html, theme).replace(/^\s*(?:<!doctype[^>]*>)?/i, () => added(stored === '' ? '{}' : stored))

export const isDeleted = (message: string): boolean => message.startsWith('artifact not found')

/** Why an artifact is not shown, in one short line. cmod says `Mac Studio is off, and it holds version 2 of ...`. */
export const shortReason = (message: string): string => (isDeleted(message) ? 'This was deleted' : (/^[^,.\n]+/.exec(message)?.[0] ?? message))
