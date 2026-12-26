/** Whether a person writes there, so a letter or an arrow is part of their text. */
export const isTyping = (target: EventTarget | null): boolean => target instanceof Element && target.closest('input:not([type=checkbox]), textarea, select, [contenteditable=true]') !== null

/** A window, a menu, or a list of suggestions. */
const over = '[role=dialog]:not([hidden]), [role=menu], [role=option]'

/** Whether something lies over the screen, which then has the keys. */
export const isCovered = (): boolean => document.querySelector(over) !== null

/** Whether a key is for the screen itself: nobody writes, and nothing lies over it. What took the key may be gone from the page by now. */
export const isForScreen = ({ target, metaKey, ctrlKey, altKey }: KeyboardEvent): boolean => !metaKey && !ctrlKey && !altKey && !isTyping(target) && !isCovered() && !(target instanceof Element && target.closest(over) !== null)
