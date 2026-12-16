import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { z } from 'zod'
import { api, read } from '../lib/api.js'

const protocolVersion = '2026-01-26'

const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:">`

const requestSchema = z.object({ jsonrpc: z.literal('2.0'), id: z.union([z.string(), z.number()]).optional(), method: z.string(), params: z.unknown().optional() })

const toolCallSchema = z.object({ name: z.string(), arguments: z.record(z.string(), z.unknown()).default({}) })

function withPolicy(html: string): string {
  return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (head) => `${head}${policy}`) : `${policy}${html}`
}

export function AppFrame({ place, mod, uri, title }: { readonly place: string; readonly mod: string; readonly uri: string; readonly title: string }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const resource = useQuery({ queryKey: ['resource', place, uri], queryFn: () => read(api.ui[':place'].resource.$get({ param: { place }, query: { uri } })) })
  const html = resource.data?.contents.find((content) => content.mimeType.startsWith('text/html'))?.text

  useEffect(() => {
    const answer = (id: string | number, result: unknown) => frame.current?.contentWindow?.postMessage({ jsonrpc: '2.0', id, result }, '*')
    const fail = (id: string | number, message: string) => frame.current?.contentWindow?.postMessage({ jsonrpc: '2.0', id, error: { code: -32000, message } }, '*')
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return
      const request = requestSchema.safeParse(event.data)
      if (!request.success || request.data.id === undefined) return
      const { id, method, params } = request.data
      if (method === 'ui/initialize') {
        answer(id, { protocolVersion, hostInfo: { name: 'cmod-web-ui', version: '0.1.0' }, hostCapabilities: { openLinks: {}, serverTools: {} }, hostContext: { theme: matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark', displayMode: 'inline' } })
        return
      }
      if (method === 'tools/call') {
        const call = toolCallSchema.safeParse(params)
        if (!call.success) return fail(id, 'tools/call takes { name, arguments }.')
        read(api.ui[':place'].tool.$post({ param: { place }, json: { mod, name: call.data.name, arguments: call.data.arguments } }))
          .then(({ result }) => answer(id, result))
          .catch((error: unknown) => fail(id, error instanceof Error ? error.message : String(error)))
        return
      }
      if (method === 'ui/open-link') {
        const url = z.object({ url: z.url() }).safeParse(params)
        if (!url.success || !url.data.url.startsWith('https:')) return fail(id, 'ui/open-link opens only an https: url.')
        window.open(url.data.url, '_blank', 'noopener,noreferrer')
        answer(id, {})
        return
      }
      fail(id, `cmod-web-ui answers no ${method}.`)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [place, mod])

  if (resource.isError) return <p className="text-danger">{resource.error.message}</p>
  if (html === undefined) return <p className="text-muted">Loading {title}…</p>
  return <iframe ref={frame} title={title} sandbox="allow-scripts" srcDoc={withPolicy(html)} className="h-[calc(100dvh-10rem)] w-full rounded-lg border border-line bg-white" />
}
