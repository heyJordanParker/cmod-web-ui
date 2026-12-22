const placed = 'attachment:'

const attachments = '/api/board/attachments/'

export const attachmentHref = (id: string) => `${attachments}${encodeURIComponent(id)}`

export const isAttachmentHref = (href: string) => href.startsWith(attachments)

/** Where a picture placed in a post's text loads from: `attachment:<id>` names one of the Board's. */
export const pictureSrc = (src: string): string => (src.startsWith(placed) ? attachmentHref(src.slice(placed.length)) : src)

/** The attachments a post's text does not already place, so a picture draws once. */
export const unplaced = <T extends { readonly id: string }>(text: string, attachments: readonly T[]): readonly T[] => attachments.filter((each) => !text.includes(`](${placed}${each.id}`))
