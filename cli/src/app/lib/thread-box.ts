const boxOf = (thread: string) => document.querySelector<HTMLElement>(`form[data-draft="thread:${thread}"] .message-box[contenteditable]`)

export const hasBox = (thread: string) => boxOf(thread) !== null

/** Puts the cursor in the message box of an open thread because the person asked to reply, on a phone too. */
export const replyIn = (thread: string) => boxOf(thread)?.focus({ preventScroll: true })

/** Puts the cursor in the message box of a thread that is open already. */
export const writeIn = (thread: string) => matchMedia('(pointer: fine)').matches && replyIn(thread)

/** Whether a thread or a direct message that opens may take the cursor: never on a phone, whose keyboard would cover it, and never from a box outside both. */
export const canTakeCursor = () => {
  const box = document.activeElement?.closest('input:not([type=checkbox]), textarea, [contenteditable]')
  return matchMedia('(pointer: fine)').matches && (box == null || box.closest('[role=dialog], form[data-draft^="thread:"], form[data-draft^="reply:"], form[data-draft^="channel:dm/"]') !== null)
}
