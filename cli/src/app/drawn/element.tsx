import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { cn } from '../lib/cn.js'
import { Markdown } from '../components/markdown.js'
import type { PressInput } from '../../shared/schemas.js'

type Props = Readonly<Record<string, unknown>>

export type Press = (handler: number, input: PressInput) => void

const PressContext = createContext<Press>(() => undefined)

const elementKey = '$cmodElement'

const handlerKey = '$cmodHandler'

const agentColorKey = /^([a-z]+)_FOR_SUBAGENTS_ONLY$/

const themeKeys: ReadonlySet<string> = new Set(['text', 'inverseText', 'inactive', 'subtle', 'suggestion', 'remember', 'success', 'error', 'warning', 'merged', 'claude', 'permission', 'planMode', 'autoAccept', 'promptBorder', 'bashBorder', 'ide', 'diffAdded', 'diffRemoved', 'info', 'primary', 'secondary', 'accent', 'border', 'background', 'foreground', 'destructive', 'input'])

const spaceSteps: Readonly<Record<string, number>> = { xs: 0.25, sm: 0.5, md: 1, lg: 1.5, xl: 2 }

const flexValues: Readonly<Record<string, ReadonlySet<string>>> = {
  flexDirection: new Set(['row', 'column', 'row-reverse', 'column-reverse']),
  flexWrap: new Set(['nowrap', 'wrap', 'wrap-reverse']),
  alignItems: new Set(['flex-start', 'center', 'flex-end', 'stretch']),
  alignSelf: new Set(['flex-start', 'center', 'flex-end', 'auto']),
  justifyContent: new Set(['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly']),
}

const sides = [
  ['Top', 'Y', 'down'],
  ['Right', 'X', 'across'],
  ['Bottom', 'Y', 'down'],
  ['Left', 'X', 'across'],
] as const

const linkSchemes = /^(https?:|mailto:)/i

const cellText = /[\u2500-\u259f\ue0b0-\ue0d4]| {2,}/

const base64 = /^[A-Za-z0-9+/]*={0,2}$/

const tones: ReadonlySet<unknown> = new Set(['neutral', 'info', 'success', 'warning', 'critical', 'off'])

const toneColors: Readonly<Record<string, string>> = { neutral: 'var(--muted)', info: 'var(--info)', success: 'var(--success)', warning: 'var(--warning)', critical: 'var(--danger)', off: 'var(--faint)' }

const toneOf = (value: unknown) => (tones.has(value) ? (value as string) : 'neutral')

const textOr = (value: unknown, fallback = '') => (typeof value === 'string' ? value : fallback)

const numberOr = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback)

export const handlerOf = (value: unknown): number | undefined => {
  const marker = typeof value === 'object' && value !== null ? (value as Props)[handlerKey] : undefined
  return typeof marker === 'number' ? marker : undefined
}

const across = (cells: number) => `${cells}ch`

const down = (cells: number) => `calc(${cells} * var(--row))`

function cellsOf(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  return typeof value === 'string' ? spaceSteps[value] : undefined
}

function sizeOf(value: unknown, axis: 'across' | 'down'): string | undefined {
  if (typeof value === 'string' && /^\d+(\.\d+)?%$/.test(value)) return value
  const cells = typeof value === 'number' && Number.isFinite(value) ? value : undefined
  return cells === undefined ? undefined : axis === 'across' ? across(cells) : down(cells)
}

export function colorOf(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const agentColor = agentColorKey.exec(value)?.[1]
  if (agentColor !== undefined) return agentColor
  if (themeKeys.has(value) || /^[a-z]+[A-Z][A-Za-z]*$/.test(value)) return `var(--${value})`
  return /^#[0-9a-f]{3,8}$/i.test(value) || /^(rgb|hsl)a?\([\d\s.,%]+\)$/i.test(value) || /^[a-z]+$/.test(value) ? value : undefined
}

const dimmed = (color: string) => `color-mix(in srgb, ${color} 55%, transparent)`

function boxStyle(props: Props): CSSProperties {
  const style: Record<string, string> = {}
  for (const [prop, allowed] of Object.entries(flexValues)) if (typeof props[prop] === 'string' && allowed.has(props[prop])) style[prop] = props[prop]
  if (typeof props['flexGrow'] === 'number') style['flexGrow'] = String(props['flexGrow'])
  if (typeof props['flexShrink'] === 'number') style['flexShrink'] = String(props['flexShrink'])
  const columnGap = cellsOf(props['columnGap'] ?? props['gap'])
  const rowGap = cellsOf(props['rowGap'] ?? props['gap'])
  if (columnGap !== undefined) style['columnGap'] = across(columnGap)
  if (rowGap !== undefined) style['rowGap'] = down(rowGap * 0.5)
  for (const [name, axis] of [
    ['width', 'across'],
    ['height', 'down'],
    ['minWidth', 'across'],
    ['minHeight', 'down'],
  ] as const) {
    const size = sizeOf(props[name], axis)
    if (size !== undefined) style[name] = size
  }
  const hasBorder = typeof props['borderStyle'] === 'string'
  for (const [side, axis, unit] of sides) {
    const margin = cellsOf(props[`margin${side}`] ?? props[`margin${axis}`] ?? props['margin'])
    const padding = (cellsOf(props[`padding${side}`] ?? props[`padding${axis}`] ?? props['padding']) ?? 0) + (hasBorder ? 1 : 0)
    if (margin !== undefined) style[`margin${side}`] = unit === 'across' ? across(margin) : down(margin * 0.5)
    if (padding > 0) style[`padding${side}`] = unit === 'across' ? across(padding) : down(padding * 0.5)
  }
  if (hasBorder) {
    const color = colorOf(props['borderColor']) ?? 'var(--line)'
    style['--border-color'] = props['borderDimColor'] === true ? dimmed(color) : color
    style['--border-style'] = props['borderStyle'] === 'double' ? 'double' : props['borderStyle'] === 'classic' || props['borderStyle'] === 'dashed' ? 'dashed' : 'solid'
  }
  const background = colorOf(props['backgroundColor'])
  if (background !== undefined) style['background'] = background
  if (props['overflow'] === 'hidden') style['overflow'] = 'hidden'
  if (props['display'] === 'none') style['display'] = 'none'
  if (props['position'] === 'absolute') {
    style['position'] = 'absolute'
    for (const [name, axis] of [
      ['top', 'down'],
      ['bottom', 'down'],
      ['left', 'across'],
      ['right', 'across'],
    ] as const) {
      const size = sizeOf(props[name], axis)
      if (size !== undefined) style[name] = size
    }
  }
  return style as CSSProperties
}

function textStyle(props: Props): CSSProperties {
  const color = colorOf(props['color'])
  const background = colorOf(props['backgroundColor'])
  const isDim = props['dimColor'] === true
  const foreground = color === undefined && !isDim ? undefined : isDim ? dimmed(color ?? 'var(--fg)') : color
  const isInverse = props['inverse'] === true
  const weights: Readonly<Record<string, number>> = { regular: 400, medium: 500, semibold: 600, bold: 700 }
  const weight = typeof props['weight'] === 'string' ? weights[props['weight']] : undefined
  const lines = [props['underline'] === true ? 'underline' : '', props['strikethrough'] === true ? 'line-through' : ''].filter((line) => line !== '')
  const style: CSSProperties = {}
  const shownColor = isInverse ? (background ?? 'var(--bg)') : foreground
  const shownBackground = isInverse ? (foreground ?? 'var(--fg)') : background
  if (shownColor !== undefined) style.color = shownColor
  if (shownBackground !== undefined) Object.assign(style, { background: shownBackground, borderRadius: '4px', padding: '0 0.3em' })
  if (weight !== undefined) style.fontWeight = weight
  else if (props['bold'] === true) style.fontWeight = 600
  if (props['italic'] === true) style.fontStyle = 'italic'
  if (lines.length > 0) style.textDecoration = lines.join(' ')
  if (props['tabular'] === true) style.fontVariantNumeric = 'tabular-nums'
  return style
}

function Node({ tree }: { readonly tree: unknown }): ReactNode {
  if (tree === null || tree === undefined || typeof tree === 'boolean') return null
  if (typeof tree === 'string' || typeof tree === 'number') return tree
  if (Array.isArray(tree)) return tree.map((each: unknown, index) => <Node key={keyOf(each) ?? index} tree={each} />)
  if (typeof tree !== 'object') return null
  const fields = tree as Props
  const name = fields[elementKey]
  if (typeof name !== 'string') return null
  const props = (typeof fields['props'] === 'object' && fields['props'] !== null ? fields['props'] : {}) as Props
  const Draw = elements[name]
  if (Draw !== undefined) return <Draw props={props} />
  return props['fallback'] === undefined || props['fallback'] === 'drop' ? null : <Node tree={props['fallback']} />
}

function keyOf(tree: unknown): string | undefined {
  const props = typeof tree === 'object' && tree !== null ? (tree as Props)['props'] : undefined
  const key = typeof props === 'object' && props !== null ? (props as Props)['key'] : undefined
  return typeof key === 'string' ? key : undefined
}

const children = (props: Props) => <Node tree={props['children']} />

function Field({ props }: { readonly props: Props }) {
  const press = useContext(PressContext)
  const given = textOr(props['value'])
  const [value, setValue] = useState(given)
  useEffect(() => setValue(given), [given])
  const rows = typeof props['rows'] === 'number' && props['rows'] > 1 ? Math.floor(props['rows']) : 1
  const onInput = handlerOf(props['onInput'])
  const onSubmit = handlerOf(props['onSubmit'])
  const key = textOr(props['key'])
  const change = (next: string) => {
    setValue(next)
    if (onInput !== undefined) press(onInput, { key, value: next, kind: 'change' })
  }
  const submit = () => {
    if (onSubmit !== undefined) press(onSubmit, { key, value, kind: 'submit' })
  }
  const shared = {
    value,
    placeholder: textOr(props['placeholder']),
    autoFocus: props['autoFocus'] === true,
    className: 'w-full rounded-md border border-line bg-raised px-2.5 py-1.5 text-fg placeholder:text-faint focus:border-accent focus:outline-none',
  }
  return (
    <label className="flex w-full flex-col gap-1">
      {typeof props['label'] === 'string' && <span className="text-xs text-muted">{props['label']}</span>}
      {rows > 1 ? (
        <textarea
          {...shared}
          rows={rows}
          onChange={(event) => change(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit()
          }}
        />
      ) : (
        <input
          {...shared}
          type={props['sensitive'] === true ? 'password' : 'text'}
          onChange={(event) => change(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') submit()
          }}
        />
      )}
    </label>
  )
}

function Choice({ props }: { readonly props: Props }) {
  const press = useContext(PressContext)
  const options = (Array.isArray(props['options']) ? props['options'] : []).flatMap((option: unknown) => {
    const each = option as Props
    return typeof each['value'] === 'string' ? [{ value: each['value'], label: textOr(each['label'], each['value']) }] : []
  })
  const onSelect = handlerOf(props['onSelect'])
  return (
    <label className="flex flex-col gap-1">
      {typeof props['label'] === 'string' && <span className="text-xs text-muted">{props['label']}</span>}
      <select
        className="rounded-md border border-line bg-raised px-2 py-1.5 text-fg focus:border-accent focus:outline-none"
        value={textOr(props['value'])}
        onChange={(event) => {
          if (onSelect !== undefined) press(onSelect, { key: textOr(props['key']), value: event.target.value })
        }}
      >
        {props['value'] === undefined && <option value="">{textOr(props['label'], 'Choose')}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function Pressable({ handler, pressKey, className, children: inner, label, disabled }: { readonly handler: unknown; readonly pressKey?: string; readonly className: string; readonly children: ReactNode; readonly label?: string; readonly disabled?: boolean }) {
  const press = useContext(PressContext)
  const number = handlerOf(handler)
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled === true || number === undefined}
      className={className}
      onClick={() => {
        if (number !== undefined) press(number, pressKey === undefined ? {} : { key: pressKey })
      }}
    >
      {inner}
    </button>
  )
}

const buttonClass = (props: Props) =>
  cn(
    'inline-flex items-center gap-1.5 rounded-md text-left transition-colors disabled:opacity-50',
    props['plain'] === true ? 'px-1 -mx-1 hover:bg-hover' : props['variant'] === 'primary' ? 'bg-accent px-2.5 py-1 font-medium text-accent-fg hover:brightness-110' : 'border border-line bg-raised px-2.5 py-1 hover:bg-hover',
    props['dimColor'] === true && 'text-muted',
  )

function PlainText({ tree }: { readonly tree: unknown }): string {
  if (typeof tree === 'string' || typeof tree === 'number') return String(tree)
  if (Array.isArray(tree)) return tree.map((each: unknown) => PlainText({ tree: each })).join('')
  if (typeof tree === 'object' && tree !== null) return PlainText({ tree: ((tree as Props)['props'] as Props | undefined)?.['children'] })
  return ''
}

const elements: Readonly<Record<string, (input: { readonly props: Props }) => ReactNode>> = {
  Box: ({ props }) => <div className={cn('d-box', typeof props['borderStyle'] === 'string' && 'd-bordered')} style={boxStyle(props)}>{children(props)}</div>,
  Text: ({ props }) => (
    <span className={cn(cellText.test(PlainText({ tree: props['children'] })) && 'font-mono whitespace-pre', typeof props['wrap'] === 'string' && props['wrap'] !== 'wrap' && 'd-cut', props['size'] === 'heading' && 'text-base font-semibold', props['size'] === 'title' && 'text-lg font-semibold', (props['size'] === 'caption' || props['size'] === 'footnote') && 'text-xs')} style={textStyle(props)}>
      {children(props)}
    </span>
  ),
  Button: ({ props }) => {
    const label = typeof props['label'] === 'string' ? props['label'] : undefined
    const shown = label ?? PlainText({ tree: props['children'] }).trim()
    const href = typeof props['href'] === 'string' && linkSchemes.test(props['href']) ? props['href'] : undefined
    if (href !== undefined)
      return (
        <a className={buttonClass(props)} href={href} target="_blank" rel="noopener noreferrer">
          {shown}
        </a>
      )
    return (
      <Pressable handler={props['onPress']} pressKey={textOr(props['key'], label ?? '')} className={buttonClass(props)}>
        {shown}
      </Pressable>
    )
  },
  Link: ({ props }) => {
    const href = textOr(props['href'])
    const shown = props['children'] === undefined ? textOr(props['label'], href) : children(props)
    return linkSchemes.test(href) ? (
      <a className="text-accent hover:underline" href={href} target="_blank" rel="noopener noreferrer">
        {shown}
      </a>
    ) : (
      <span>{shown}</span>
    )
  },
  Code: ({ props }) => {
    const lines = textOr(props['source']).split('\n')
    const isDiff = props['format'] === 'diff'
    const start = typeof props['startLine'] === 'number' ? props['startLine'] : undefined
    return (
      <pre className="d-code">
        {lines.map((line, index) => (
          <div key={index} className={isDiff ? (line.startsWith('+') ? 'added' : line.startsWith('-') ? 'removed' : '') : ''}>
            {start !== undefined && !isDiff && <span className="gutter">{String(start + index).padStart(String(start + lines.length).length)} </span>}
            {line || ' '}
          </div>
        ))}
      </pre>
    )
  },
  Markdown: ({ props }) => <MarkdownElement props={props} />,
  Input: ({ props }) => <Field props={props} />,
  Select: ({ props }) => <Choice props={props} />,
  Image: ({ props }) => {
    const source = props['source'] as Props | undefined
    const alt = textOr(props['label'] ?? props['alt'])
    if (typeof source?.['png'] === 'string' && base64.test(source['png'])) return <img className="max-w-full rounded" alt={alt} src={`data:image/png;base64,${source['png']}`} />
    return <span className="text-muted">{alt}</span>
  },
  Svg: ({ props }) => <img className="max-w-full" alt={textOr(props['label'])} src={`data:image/svg+xml,${encodeURIComponent(textOr(props['source']))}`} style={{ width: typeof props['width'] === 'number' ? props['width'] : undefined, height: typeof props['height'] === 'number' ? props['height'] : undefined }} />,
  Raster: ({ props }) => <span className="text-muted">{textOr(props['label'])}</span>,
  Tabs: ({ props }) => {
    const tabs = (Array.isArray(props['tabs']) ? props['tabs'] : []) as readonly Props[]
    return (
      <div className="flex flex-col gap-3">
        <div role="tablist" className="flex gap-1 border-b border-line">
          {tabs.map((tab) => (
            <Pressable
              key={textOr(tab['key'], textOr(tab['label']))}
              handler={tab['onSelect']}
              pressKey={`${textOr(props['key'])}tab:${textOr(tab['key'], textOr(tab['label']))}`}
              className={cn('-mb-px border-b-2 px-2.5 py-1.5 text-sm', tab['isSelected'] === true ? 'border-accent font-medium text-fg' : 'border-transparent text-muted hover:text-fg')}
            >
              {textOr(tab['label'])}
            </Pressable>
          ))}
        </div>
        <div role="tabpanel">{children(props)}</div>
      </div>
    )
  },
  Split: ({ props }) => (
    <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${Array.isArray(props['children']) ? props['children'].length : 1}, minmax(0, 1fr))` }}>
      {(Array.isArray(props['children']) ? props['children'] : [props['children']]).map((child: unknown, index) => (
        <div key={index} className="min-w-0">
          <Node tree={child} />
        </div>
      ))}
    </div>
  ),
  Panel: ({ props }) => (
    <section className="flex min-w-0 flex-1 flex-col gap-3 rounded-xl border border-line bg-panel p-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{textOr(props['title'])}</h3>
        {props['actions'] !== undefined && (
          <div className="flex flex-wrap gap-2">
            <Node tree={props['actions']} />
          </div>
        )}
      </header>
      {typeof props['description'] === 'string' && <p className="-mt-2 text-muted">{props['description']}</p>}
      <div className="flex min-w-0 flex-col">{children(props)}</div>
    </section>
  ),
  Toggle: ({ props }) => (
    <Pressable handler={props['onToggle']} pressKey={`${textOr(props['key'])}toggle:${textOr(props['label'])}`} className="inline-flex items-center gap-2 py-0.5">
      <span className={cn('relative h-4 w-7 rounded-full transition-colors', props['checked'] === true ? 'bg-accent' : 'bg-line')}>
        <span className={cn('absolute top-0.5 size-3 rounded-full bg-white transition-all', props['checked'] === true ? 'left-3.5' : 'left-0.5')} />
      </span>
      {textOr(props['label'])}
    </Pressable>
  ),
  Tooltip: ({ props }) => <span title={textOr(props['text'])}>{children(props)}</span>,
  Help: ({ props }) => (
    <span className="relative inline-flex">
      <Pressable handler={props['onToggle']} className="size-5 rounded-full border border-line text-xs text-muted" label="Help">
        ?
      </Pressable>
      {props['isOpen'] === true && <span className="absolute top-6 left-0 z-10 w-64 rounded-md border border-line bg-raised p-2 text-xs shadow-lg">{textOr(props['text'])}</span>}
    </span>
  ),
  Dialog: ({ props }) => (
    <div role="dialog" className="flex flex-col gap-3 rounded-xl border border-line bg-raised p-4">
      <h3 className="font-semibold">{textOr(props['title'])}</h3>
      <div>{children(props)}</div>
      <div className="flex gap-2">
        <Node tree={props['actions']} />
      </div>
    </div>
  ),
  Pagination: ({ props }) => (
    <nav className="flex items-center gap-3" aria-label="Pages">
      <Pressable handler={props['onPrevious']} className="rounded-md border border-line px-2 py-0.5 disabled:opacity-40">
        Previous
      </Pressable>
      <span className="text-muted">
        {numberOr(props['page'], 1)} of {numberOr(props['pages'], 1)}
      </span>
      <Pressable handler={props['onNext']} className="rounded-md border border-line px-2 py-0.5 disabled:opacity-40">
        Next
      </Pressable>
    </nav>
  ),
  Progress: ({ props }) => {
    const value = numberOr(props['value'], 0)
    const sections = Array.isArray(props['sections']) ? (props['sections'] as readonly Props[]) : [{ value }]
    return (
      <div className="flex h-1.5 overflow-hidden rounded-full bg-line" role="meter" aria-valuenow={value} aria-label={textOr(props['label'])} style={{ width: across(numberOr(props['width'], 24)) }}>
        {sections.map((section, index) => (
          <span key={index} style={{ width: `${numberOr(section['value'], 0)}%`, background: colorOf(section['color']) ?? (section['tone'] === undefined ? 'var(--accent)' : toneColors[toneOf(section['tone'])]) }} />
        ))}
      </div>
    )
  },
  List: ({ props }) => (
    <ul className="flex flex-col" aria-label={textOr(props['label'])}>
      {children(props)}
    </ul>
  ),
  ListItem: ({ props }) => {
    const depth = typeof props['depth'] === 'number' ? props['depth'] : undefined
    const isOpen = typeof props['isOpen'] === 'boolean' ? props['isOpen'] : undefined
    const inner = (
      <>
        {props['tone'] !== undefined && <span className="size-2 shrink-0 rounded-full" style={{ background: toneColors[toneOf(props['tone'])] }} />}
        {typeof props['leading'] === 'string' && <span className="text-muted">{props['leading']}</span>}
        <span className={cn('min-w-0 truncate', props['isSelected'] === true && 'font-medium')}>{textOr(props['label'])}</span>
        {typeof props['description'] === 'string' && <span className="ml-auto shrink-0 text-muted">{props['description']}</span>}
        {props['trailing'] !== undefined && (
          <span className="shrink-0">
            <Node tree={props['trailing']} />
          </span>
        )}
      </>
    )
    const rowClass = cn('flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-1 text-left', props['isSelected'] === true && 'bg-hover')
    return (
      <li className="flex items-center" style={depth === undefined ? undefined : { paddingLeft: `${depth * 1.25}rem` }}>
        {depth !== undefined &&
          (isOpen === undefined || handlerOf(props['onToggle']) === undefined ? (
            <span className="w-4" />
          ) : (
            <Pressable handler={props['onToggle']} pressKey={`${textOr(props['key'])}:toggle`} className="w-4 text-muted" label={isOpen ? 'Close' : 'Open'}>
              {isOpen ? '▾' : '▸'}
            </Pressable>
          ))}
        {handlerOf(props['onPress']) === undefined ? (
          <span className={rowClass}>{inner}</span>
        ) : (
          <Pressable handler={props['onPress']} pressKey={textOr(props['key'])} className={cn(rowClass, 'hover:bg-hover')}>
            {inner}
          </Pressable>
        )}
      </li>
    )
  },
  Badge: ({ props }) => {
    const color = colorOf(props['color']) ?? toneColors[toneOf(props['tone'])]
    return (
      <span className="inline-flex items-center rounded-full px-2 py-px text-xs font-medium" style={{ background: `color-mix(in srgb, ${color} 20%, transparent)`, color }}>
        {children(props)}
      </span>
    )
  },
  Banner: ({ props }) => {
    const color = toneColors[toneOf(props['tone'] ?? 'info')]
    return (
      <div role="status" className="flex flex-col gap-1.5 rounded-lg border p-3" style={{ borderColor: `color-mix(in srgb, ${color} 40%, transparent)`, background: `color-mix(in srgb, ${color} 8%, transparent)` }}>
        {typeof props['title'] === 'string' && <strong style={{ color }}>{props['title']}</strong>}
        <div>{children(props)}</div>
        {props['actions'] !== undefined && (
          <div className="flex gap-2">
            <Node tree={props['actions']} />
          </div>
        )}
      </div>
    )
  },
}

function MarkdownElement({ props }: { readonly props: Props }) {
  const press = useContext(PressContext)
  const onLink = handlerOf(props['onLinkPress'])
  const pressable = Array.isArray(props['pressableLinks']) ? props['pressableLinks'].filter((href): href is string => typeof href === 'string') : undefined
  return (
    <div className={cn(props['dimColor'] === true && 'text-muted')}>
      <Markdown
        text={textOr(props['text'])}
        onLink={
          onLink === undefined
            ? undefined
            : (href) => {
                if (pressable !== undefined && !pressable.includes(href)) return false
                press(onLink, { key: textOr(props['key']), link: { href } })
                return true
              }
        }
      />
    </div>
  )
}

export function Drawn({ drawing, press }: { readonly drawing: unknown; readonly press: Press }) {
  return (
    <PressContext.Provider value={press}>
      <div className="drawn flex min-w-0 flex-col">
        <Node tree={drawing} />
      </div>
    </PressContext.Provider>
  )
}
