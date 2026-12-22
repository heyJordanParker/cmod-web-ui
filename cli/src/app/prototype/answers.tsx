import { Check, ChevronUp, CornerDownLeft } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { BoardMessage } from '../../shared/board.js'
import type { Settings } from './settings.js'

export type Choice = { readonly label: string; readonly line: string; readonly isRecommended: boolean }

const button = /<button\b([^>]*)>([\s\S]*?)<\/button>\n?/g

export const choicesOf = (post: BoardMessage): readonly Choice[] => {
  const written = [...post.text.matchAll(button)].map(([, attrs = '', label = '']) => ({ label: label.trim(), line: /title="([^"]*)"/.exec(attrs)?.[1] ?? '', isRecommended: /class="[^"]*\bprimary\b/.test(attrs) }))
  return written.length === 0 && post.labels['proposal'] !== undefined ? [{ label: 'Approve', line: '', isRecommended: false }] : written
}

export const withoutChoices = (text: string) => text.replace(button, '').trimEnd()

/** The last post that asks, until a person replies after it. */
export const askingIn = (posts: readonly BoardMessage[]): BoardMessage | undefined => {
  const last = posts.findLast((each) => each.by.actor === 'person' || choicesOf(each).length > 0)
  return last?.by.actor === 'person' ? undefined : last
}

export function AnswerList({ choices, at, isFolded, settings, onUnfold, onPick }: { readonly choices: readonly Choice[]; readonly at: number | null; readonly isFolded: boolean; readonly settings: Settings; readonly onUnfold: () => void; readonly onPick: (choice: Choice) => void }) {
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (at !== null) list.current?.children[at]?.scrollIntoView({ block: 'nearest' })
  }, [at])
  const keep = (event: React.PointerEvent | React.MouseEvent) => event.preventDefault()
  const isOne = choices.length === 1
  if (isFolded && !isOne)
    return (
      <button type="button" className="answers-fold" onMouseDown={keep} onClick={onUnfold}>
        {choices.length} quick answers <ChevronUp className="size-4" />
      </button>
    )
  return (
    <div ref={list} role="group" aria-label="Quick answers" className="answers" data-one={isOne} data-lines={settings.lines} style={{ '--most': settings.most } as React.CSSProperties}>
      {choices.map((choice, index) => (
        <button key={choice.label} type="button" className="answer" data-at={index === at} onMouseDown={keep} onClick={() => onPick(choice)}>
          {isOne && <Check className="answer__icon" />}
          {settings.numbers && !isOne && <span className="answer__number">{index + 1}</span>}
          <span className="answer__words">
            <span className="answer__name">
              {choice.label}
              {choice.isRecommended && <span className="answer__mark"> Recommended</span>}
            </span>
            {choice.line !== '' && <span className="answer__line">{choice.line}</span>}
          </span>
          <CornerDownLeft className="answer__enter" aria-hidden />
        </button>
      ))}
    </div>
  )
}
