import { Check, ChevronUp, CornerDownLeft } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import type { Answer } from '../../shared/answers.js'
import { nextAt, stepOf } from '../../shared/row-step.js'
import { plainOf } from '../lib/text.js'

/** A press leaves the cursor in the message box. */
const keepCursor = (event: MouseEvent) => event.preventDefault()

function AnswerList({ answers, at, isFolded, onUnfold, onPick }: { readonly answers: readonly Answer[]; readonly at: number | null; readonly isFolded: boolean; readonly onUnfold: () => void; readonly onPick: (answer: Answer) => void }) {
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (at !== null) list.current?.children[at]?.scrollIntoView({ block: 'nearest' })
  }, [at])
  if (isFolded)
    return (
      <button type="button" className="answers-fold" onMouseDown={keepCursor} onClick={onUnfold}>
        {answers.length} quick answers <ChevronUp className="size-4" />
      </button>
    )
  return (
    <div ref={list} role="group" aria-label="Quick answers" className="answers">
      {answers.map((answer, index) => (
        <button key={index} type="button" className="answer" data-at={index === at} onMouseDown={keepCursor} onClick={() => onPick(answer)}>
          {answers.length === 1 && <Check className="answer__icon" />}
          <span className="answer__words">
            <span className="answer__name">
              {plainOf(answer.text, [])}
              {answer.isRecommended && <span className="answer__mark"> Recommended</span>}
            </span>
            {answer.line !== '' && <span className="answer__line">{plainOf(answer.line, [])}</span>}
          </span>
          <CornerDownLeft className="answer__enter" aria-hidden />
        </button>
      ))}
    </div>
  )
}

/**
 * The quick answers on a message box, and the keys that pick one while the box is empty. They fold to one line while the person types, and on a phone while the box is tapped.
 * `onSend` gets the answer, and whether ⌘ asked for the next thread too.
 */
export function useQuickAnswers(answers: readonly Answer[], isEmpty: boolean, onSend: (answer: Answer, isNext: boolean) => void) {
  const [picked, setPicked] = useState<number | null>(null)
  const [isUnfolded, setUnfolded] = useState(false)
  const [isTapped, setTapped] = useState(false)
  const isTyping = !isEmpty || isTapped
  useEffect(() => {
    if (!isTyping) setUnfolded(false)
  }, [isTyping])
  const at = isEmpty && picked !== null && picked < answers.length ? picked : null
  const send = (answer: Answer, isNext: boolean) => (setPicked(null), onSend(answer, isNext))
  const isInBox = (target: EventTarget) => (target as HTMLElement).closest('[data-message-box]') !== null
  return {
    list: answers.length > 0 && <AnswerList answers={answers} at={at} isFolded={answers.length > 1 && isTyping && !isUnfolded} onUnfold={() => setUnfolded(true)} onPick={(answer) => send(answer, false)} />,
    hint: at !== null ? '↵ sends this answer · Esc goes back to typing' : answers.length > 0 && isEmpty ? '↑ quick answers · ↵ sends · ⇧↵ new line' : '↵ sends · ⇧↵ new line',
    onFocus: (event: React.FocusEvent) => setTapped(isInBox(event.target) && matchMedia('(pointer: coarse)').matches),
    onBlur: () => setTapped(false),
    onKeys: (event: KeyboardEvent) => {
      if (answers.length === 0 || !isEmpty || event.nativeEvent.isComposing || !isInBox(event.target)) return
      const does = (run: () => void) => (event.preventDefault(), event.stopPropagation(), run())
      const step = stepOf(event)
      if (step === -1) return does(() => setPicked(at === null ? Math.max(answers.findIndex((each) => each.isRecommended), 0) : nextAt(answers.length, at, -1)))
      if (at === null) return
      if (step === 1) return does(() => setPicked(at === answers.length - 1 ? null : nextAt(answers.length, at, 1)))
      if (event.key === 'Escape') return does(() => setPicked(null))
      if (event.key === 'Enter' && !event.shiftKey) return does(() => send(answers[at]!, event.metaKey || event.ctrlKey))
      if (event.key.length === 1) setPicked(null)
    },
  }
}
