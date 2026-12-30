import { Folder } from 'lucide-react'

const hues = ['#9ca3af', '#f87171', '#fb923c', '#fbbf24', '#facc15', '#a3e635', '#4ade80', '#34d399', '#2dd4bf', '#22d3ee', '#38bdf8', '#60a5fa', '#818cf8', '#a78bfa', '#c084fc', '#e879f9', '#f472b6', '#fb7185']

const hueOf = (name: string): string => {
  let index = 0
  for (const glyph of name.normalize('NFKC').trim().toLowerCase() || 'project') index = (index * 31 + (glyph.codePointAt(0) ?? 0)) % hues.length
  return hues[index] ?? '#9ca3af'
}

const monogramOf = (name: string): string => {
  const words = name.normalize('NFKC').trim().match(/[\p{L}\p{N}]+/gu) ?? []
  const first = [...(words[0] ?? 'PR')]
  const second = first.slice(1).find((glyph) => /\p{N}/u.test(glyph)) ?? (words.length > 1 ? [...(words.at(-1) ?? '')][0] : first.at(-1)) ?? first[0] ?? ''
  return `${first[0] ?? ''}${second}`.toUpperCase().slice(0, 2)
}

export function Mark({ name, isFolder = false }: { readonly name: string; readonly isFolder?: boolean }) {
  if (isFolder) return <Folder className="size-4 shrink-0 p-px text-muted-foreground/70" />
  const hue = hueOf(name)
  return (
    <span className="flex size-4 shrink-0 items-center justify-center rounded-[4px] text-[8px] font-bold" style={{ color: hue, backgroundColor: `${hue}24` }}>
      {monogramOf(name)}
    </span>
  )
}

export const branchOf = (folder: string) => folder.split('/').filter(Boolean).at(-1) ?? folder
