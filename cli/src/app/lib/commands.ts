import { agentIn, channelLabel } from '../../shared/direct.js'
import { timeLabel } from '@cmodjs/core/references.js'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useMemo } from 'react'
import { agentsNamed } from '../../shared/known.js'
import type { Command, Option, Slot } from '../../shared/command-line.js'
import { isBlocked } from '../../shared/blockers.js'
import { postableChannels } from '../../shared/home.js'
import { keyOf } from '../../shared/project.js'
import { stages } from '../../shared/project-board.js'
import { threadLevels, type Level, type ThreadLevel } from '../../shared/board.js'
import { threadPath } from '../../shared/links.js'
import { reminderTimes } from '../../shared/reminders.js'
import { folderNameOf, groupTitles, projectNameOf, rowsOf } from '../../shared/rows.js'
import { useDirectory, useMentionables } from '../components/mention.js'
import { levelNames, pickedLevels, threadLevelNames } from '../components/notification-settings.js'
import { copyLinkTo } from './link.js'
import { useShown } from './pending.js'
import { queries } from './query.js'
import { openPane } from './search-pane.js'
import { assignTo, changeLabels, inboxAct, notifyAbout, notifyAboutThread, remindAt, unblockTask, type InboxAct } from './thread-acts.js'
import { plainOf } from './text.js'
import { useThreadTitles } from './titles.js'

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

/** Everything cmd+K runs or opens: the actions its menus already have, then every place. */
export function useCommands(thread: string | undefined, query: string): Command[] {
  const navigate = useNavigate()
  const names = useDirectory()
  const agents = agentsNamed(names, useMentionables())
  const sessions = useShown(queries.sessions()).data ?? []
  const meta = useShown(queries.meta()).data
  const channels = useShown(queries.channels()).data ?? []
  const titles = useThreadTitles()
  const threads = useMemo(() => titles.map(({ id, channel, title, at }): Command => ({ id: `thread:${id}`, label: title, group: 'Threads', hint: `${channelLabel(channel)} · ${timeLabel(at)}`, slots: [], isPlace: true, run: () => navigate({ to: '/board', search: { channel, thread: id } }) })), [titles, navigate])
  const open = useShown({ ...queries.thread(thread ?? ''), enabled: thread !== undefined }).data?.message
  const times: Option[] = reminderTimes(new Date()).map((each) => ({ id: each.until, label: each.label, hint: each.detail }))
  const channelOptions: Option[] = postableChannels(channels).map((channel) => ({ id: channel, label: channel }))
  const place = (id: string, label: string, group: string, hint: string | undefined, run: () => unknown, words?: string, isEnded = false): Command => ({ id, label, group, hint, words, slots: [], isPlace: true, run, isEnded })
  const picks = useQuery(queries.picks()).data ?? {}
  const kept = useShown(queries.activity()).data?.find((each) => each.thread === thread)
  const onThread = (id: string): Command[] => {
    const act = (name: string, does: InboxAct): Command => ({ id: does, label: name, group: 'This thread', slots: [], run: () => inboxAct(id, does) })
    const ask = (name: string, label: string, slot: Slot, run: (picked: Option) => unknown): Command => ({ id: name, label, group: 'This thread', slots: [slot], run: ([picked]) => picked !== undefined && run(picked) })
    return [
      ...(open?.task === undefined
        ? []
        : [
            ask('stage', 'Set stage', { prompt: 'Which stage', options: stages.map((stage) => ({ id: stage, label: capital(stage) })) }, (stage) => changeLabels(id, { set: { stage: stage.id } })),
            ask('assign', 'Assign to', { prompt: 'Which agent', areAgents: true, options: agents.flatMap(({ id: agent, name, session }) => (session === undefined ? [] : [{ id: agent, label: plainOf(name, []), hint: projectNameOf(session) }])) }, (agent) => assignTo(id, agent.id)),
            ...(isBlocked(open.task) ? [{ id: 'unblock', label: 'Unblock', group: 'This thread', slots: [], run: () => unblockTask(id) }] : []),
          ]),
      ask('remind', 'Snooze', { prompt: 'When', options: times }, (time) => remindAt(id, time.id)),
      ask('level', 'Notifications', { prompt: 'Notify me about', options: threadLevels.map((level) => ({ id: level, label: threadLevelNames[level] })) }, (level) => notifyAboutThread(id, level.id as ThreadLevel)),
      act('Mark unread', 'unread'),
      typeof kept?.saved === 'string' ? act('Remove from saved', 'unsave') : act('Save for later', 'save'),
      act('Done', 'done'),
      { id: 'copy', label: 'Copy link', group: 'This thread', slots: [], run: () => copyLinkTo(threadPath(id, { channel: open?.channel })) },
    ]
  }
  return [
    ...(thread === undefined ? [] : onThread(thread)),
    { id: 'notify', label: 'Notify me about', group: 'Commands', slots: [{ prompt: 'Which channel', options: channelOptions }, { prompt: 'How much', options: pickedLevels(undefined).map((level) => ({ id: level, label: levelNames[level] })) }], run: ([channel, level]) => channel !== undefined && level !== undefined && notifyAbout(channel.id, level.id as Level) },
    ...channels.map((each) => {
      const agent = agentIn(each.channel)
      const open = () => navigate({ to: '/board', search: { channel: each.channel } })
      return agent === undefined ? place(`channel:${each.channel}`, each.channel, 'Channels', 'Channel', open) : place(`channel:${each.channel}`, plainOf(names.find(({ id }) => id === agent)?.name ?? agent, []), 'Direct messages', 'Direct message', open, undefined, agents.find(({ id }) => id === agent)?.session === undefined)
    }),
    ...rowsOf(sessions).map((row) => place(`session:${row.session.id}`, plainOf(row.session.title, []), 'Sessions', `${row.project} · ${groupTitles[row.group]}`, () => navigate({ to: '/sessions/$id', params: { id: row.session.id } }), `${row.project} ${folderNameOf(row.session.cwd)} ${row.session.id}`, !row.session.isRunning)),
    ...(query === '' ? threads.filter(({ id }) => picks[id] !== undefined) : threads),
    ...[...new Set(sessions.flatMap(({ repository }) => (keyOf(repository) === undefined || repository === undefined ? [] : [repository.toLowerCase()])))].sort().map((repository) => {
      const [owner = '', name = ''] = repository.split('/').slice(-2)
      return place(`project:${owner}/${name}`, name, 'Projects', 'Project', () => navigate({ to: '/projects/$owner/$name', params: { owner, name } }), `https://${repository}`)
    }),
    ...(query !== '' ? [] : Object.keys(picks).filter((key) => key.startsWith('file:')).map((key) => {
      const path = key.slice('file:'.length)
      return place(key, path.slice(path.lastIndexOf('/') + 1), 'Files', path.split('/').slice(-3, -1).join('/'), () => navigate({ to: '.', search: (before) => ({ ...before, file: path, from: undefined, diff: undefined, version: undefined }) }))
    })),
    place('new', 'New session', 'Pages', 'Page', () => navigate({ to: '/' })),
    place('search', 'Search posts and files', 'Pages', '⇧⌘F', openPane),
    place('activity', 'Activity', 'Pages', 'Page', () => navigate({ to: '/board', search: { view: 'activity' } })),
    ...(meta?.sections.includes('usage') === true ? [place('usage', 'Usage', 'Pages', 'Page', () => navigate({ to: '/usage' }))] : []),
    place('mods', 'Mods', 'Pages', 'Settings', () => navigate({ to: '/settings/mods' })),
    place('agents', 'Agents', 'Pages', 'Settings', () => navigate({ to: '/settings/agents' })),
    place('skills', 'Skills', 'Pages', 'Settings', () => navigate({ to: '/settings/skills' })),
    place('roles', 'Roles', 'Pages', 'Settings', () => navigate({ to: '/settings/roles' })),
    place('notifications', 'Notifications', 'Pages', 'Settings', () => navigate({ to: '/settings/notifications' })),
    ...(meta?.sections.includes('machines') === true ? [place('machines', 'Machines', 'Pages', 'Settings', () => navigate({ to: '/settings/machines' }))] : []),
    place('log', 'Log', 'Pages', 'Settings', () => navigate({ to: '/settings/log' })),
    ...(meta?.mods ?? []).map((mod) => place(`mod:${mod.name}`, mod.name, 'Mods', 'Mod', () => navigate({ to: '/settings/mods/$mod', params: { mod: mod.name } }))),
  ]
}
