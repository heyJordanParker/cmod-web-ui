import { z } from 'zod'

/** An error of one part of a page, as the page sends it to the server. */
export const faultSchema = z.object({ part: z.string().min(1).max(100), message: z.string().max(2_000), details: z.string().max(8_000), version: z.string().min(1).max(100) })

export type Fault = z.infer<typeof faultSchema>

export const faultOf = (part: string, error: unknown, version: string, where = ''): Fault => ({
  part,
  message: (error instanceof Error ? error.message : String(error)).slice(0, 2_000) || 'An error with no words',
  details: `${error instanceof Error ? (error.stack ?? '') : ''}\n${where}`.trim().slice(0, 8_000),
  version,
})

export const promptOf = ({ part, message, details, version }: Fault): string =>
  [`The web app could not draw one part of a page: ${part}. The person reads it as plain text now, and was not told. Find the cause, and file it with /triage.`, `Error: ${message}`, `Version of the page: ${version}`, `\`\`\`\n${details}\n\`\`\``].join('\n\n')
