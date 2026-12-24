const placed = 'attachment:'

const attachments = '/api/board/attachments/'

export const attachmentHref = (id: string) => `${attachments}${encodeURIComponent(id)}`

export const isAttachmentHref = (href: string) => href.startsWith(attachments)

/** Where a picture placed in a post's text loads from: `attachment:<id>` names one of the Board's. */
export const pictureSrc = (src: string): string => (src.startsWith(placed) ? attachmentHref(src.slice(placed.length)) : src)

/** The attachments a post's text does not already place, so a picture draws once. */
export const unplaced = <T extends { readonly id: string }>(text: string, attachments: readonly T[]): readonly T[] => attachments.filter((each) => !new RegExp(`!\\[[^\\]\\n]*\\]\\(${placed}${each.id}`).test(text))

/** The attachments a post's text places. */
export const placedIn = (text: string): readonly string[] => [...text.matchAll(/\]\(attachment:([\w-]+)/g)].map(([, id]) => id!)

export type PictureSize = { readonly width: number; readonly height: number }

/** The tallest a picture is drawn in a post. */
const tallest = 420

/** The box a picture takes before it loads: its own size, no taller than the tallest, and never wider than the post. */
export const boxOf = ({ width, height }: PictureSize) => ({ width: Math.min(width, (tallest * width) / height), aspectRatio: `${width} / ${height}` })
