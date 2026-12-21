import { ArrowRight, Ban, Bug, Check, CircleHelp, Clock, DollarSign, Eye, File, Flag, Folder, GitBranch, Heart, History, Info, Lightbulb, Link, List, Loader, Lock, Pencil, Play, Plus, Rocket, Search, Settings, Shield, Square, Star, Tag, Terminal, Trash2, TriangleAlert, Undo2, User, Wrench, X, Zap, type LucideIcon } from 'lucide-react'

export type Tone = 'success' | 'warning' | 'danger' | 'info'

const toneWords: Readonly<Record<Exclude<Tone, 'info'>, readonly string[]>> = {
  danger: ['failed', 'failing', 'fail', 'error', 'blocked', 'broken', 'unsafe', 'rejected', 'down', 'costs money', 'destructive', 'irreversible'],
  warning: ['needs you', 'decision', 'unverified', 'partial', 'skipped', 'in progress', 'pending', 'waiting', 'at risk', 'review', 'todo', 'stale', 'draft'],
  success: ['done', 'passed', 'pass', 'fixed', 'verified', 'observed', 'shipped', 'live', 'ready', 'merged', 'approved', 'safe', 'healthy', 'complete', 'completed', 'ok'],
}

const tones: readonly Tone[] = ['success', 'warning', 'danger', 'info']

export function toneOf(label: string, className = ''): Tone {
  const named = tones.find((tone) => className.split(/\s+/).includes(tone))
  if (named !== undefined) return named
  const word = label.replace(/\s+/g, ' ').trim().toLowerCase()
  for (const tone of ['danger', 'warning', 'success'] as const) if (toneWords[tone].some((known) => word === known || (word.startsWith(known) && /[ :]/.test(word.charAt(known.length))))) return tone
  return 'info'
}

const icons: Readonly<Record<string, LucideIcon>> = {
  check: Check,
  x: X,
  clock: Clock,
  eye: Eye,
  star: Star,
  wrench: Wrench,
  rocket: Rocket,
  ban: Ban,
  shield: Shield,
  user: User,
  branch: GitBranch,
  question: CircleHelp,
  warning: TriangleAlert,
  spinner: Loader,
  lightbulb: Lightbulb,
  plus: Plus,
  pencil: Pencil,
  trash: Trash2,
  lock: Lock,
  search: Search,
  terminal: Terminal,
  folder: Folder,
  file: File,
  bolt: Zap,
  'arrow-right': ArrowRight,
  undo: Undo2,
  list: List,
  info: Info,
  gear: Settings,
  tag: Tag,
  link: Link,
  bug: Bug,
  flag: Flag,
  heart: Heart,
  play: Play,
  stop: Square,
  history: History,
  dollar: DollarSign,
}

export const iconOf = (name: string): LucideIcon | undefined => icons[name]
