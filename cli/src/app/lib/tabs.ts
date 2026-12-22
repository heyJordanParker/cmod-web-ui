import { cn } from './utils.js'

export const tabLook = (isOn: boolean) => cn('shrink-0 border-b-2 px-2 py-2 text-[13px]', isOn ? 'border-primary font-medium' : 'border-transparent text-muted-foreground hover:text-foreground')
