import type { BoardMessage } from './board.js'

export const priorities = ['urgent', 'high', 'medium', 'low'] as const

export type Priority = (typeof priorities)[number]

export const priorityNames: Readonly<Record<Priority, string>> = { urgent: 'Urgent', high: 'High', medium: 'Medium', low: 'Low' }

export const isPriority = (value: string | undefined): value is Priority => priorities.some((each) => each === value)

export const priorityOf = ({ labels }: Pick<BoardMessage, 'labels'>): Priority | null => (isPriority(labels['priority']) ? labels['priority'] : null)
