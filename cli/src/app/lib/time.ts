export function ago(at: string): string {
  const then = Date.parse(at)
  if (Number.isNaN(then)) return ''
  const seconds = Math.max(0, Math.round((Date.now() - then) / 1000))
  if (seconds < 60) return 'now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes}m`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h`
  return `${Math.round(hours / 24)}d`
}

export function clock(at: string): string {
  const then = new Date(at)
  return Number.isNaN(then.getTime()) ? '' : then.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}
