const placed = 'attachment:'

const attachments = '/api/board/attachments/'

export const attachmentHref = (id: string) => `${attachments}${encodeURIComponent(id)}`

/** Where a picture placed in a post's text loads from: `attachment:<id>` names one of the Board's. */
export const pictureSrc = (src: string): string => (src.startsWith(placed) ? attachmentHref(src.slice(placed.length)) : src)

/** The attachments a post's text does not already place, so a picture draws once. */
export const unplaced = <T extends { readonly id: string }>(text: string, attachments: readonly T[]): readonly T[] => attachments.filter((each) => !new RegExp(`!\\[[^\\]\\n]*\\]\\(${placed}${each.id}`).test(text))

/** The attachments a post's text places. */
export const placedIn = (text: string): readonly string[] => [...text.matchAll(/\]\(attachment:([\w-]+)/g)].map(([, id]) => id!)

export type PictureSize = { readonly width: number; readonly height: number }

/** From how many pictures on a post shows one at a time, with the others in a strip below it. */
export const many = 4

/** The widest and the tallest a picture is drawn in a post. T3 Code's width, so the words around it stay on the screen. */
const widest = 480
const tallest = 420

/** The box a picture takes before it loads: its own size, no wider than the widest, no taller than the tallest, and never wider than the post. */
export const boxOf = ({ width, height }: PictureSize) => ({ width: Math.min(width, widest, (tallest * width) / height), aspectRatio: `${width} / ${height}` })
