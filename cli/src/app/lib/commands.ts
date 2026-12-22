import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { agentsOf, chipTitle, fromNow, mentionIdOf, plainReferences } from '../../shared/mentions.js'
import type { Command, Option } from '../../shared/command-line.js'
import { postableChannels } from '../../shared/home.js'
import { levels } from '../../shared/board.js'
import { threadPath } from '../../shared/links.js'
import { reminderTimes } from '../../shared/reminders.js'
import { groupTitles, rowsOf } from '../../shared/rows.js'
import { useMentionables } from '../components/mention.js'
import { levelNames } from '../components/notification-settings.js'
import { api, read } from './api.js'
import { copyLinkTo } from './link.js'
import { queries, queryClient } from './query.js'
import { titleOf } from './text.js'

const stages = ['triage', 'backlog', 'todo', 'design', 'review', 'build', 'verify', 'release']

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

const refreshed = <Answer>(answer: Promise<Answer>) => answer.finally(() => void queryClient.invalidateQueries({ queryKey: ['board'] }))

/** Everything cmd+K runs or opens: the actions its menus already have, then every place. */
export function useCommands(thread: string | undefined, query: string): Command[] {
  const navigate = useNavigate()
  const agents = agentsOf(useMentionables())
  const sessions = useQuery(queries.sessions()).data ?? []
  const meta = useQuery(queries.meta()).data
  const channels = useQuery(queries.channels()).data ?? []
  const threads = useQuery(queries.threads([], [])).data?.threads ?? []
  const open = useQuery({ ...queries.thread(thread ?? ''), enabled: thread !== undefined }).data?.message
  const times: Option[] = reminderTimes(new Date()).map((each) => ({ id: each.until, label: each.label, hint: each.detail }))
  const channelOptions: Option[] = postableChannels(channels).map((channel) => ({ id: channel, label: channel }))
  const place = (id: string, label: string, group: string, hint: string | undefined, run: () => unknown, words?: string): Command => ({ id, label, group, hint, words, slots: [], isPlace: true, run })
  const onThread = (id: string): Command[] => {
    const param = { id }
    const inbox = (does: 'follow' | 'done' | 'save' | 'unread') => () => refreshed(read(api.board.inbox[':id'][does].$post({ param })))
    const group = 'This thread'
    return [
      ...(open?.task === undefined
        ? []
        : [
            { id: 'stage', label: 'Set stage', group, slots: [{ prompt: 'Which stage', options: stages.map((stage) => ({ id: stage, label: capital(stage) })) }], run: ([stage]: readonly Option[]) => refreshed(read(api.board.threads[':id'].labels.$post({ param, json: { set: { stage: stage?.id ?? '' } } }))) },
            { id: 'assign', label: 'Assign to', group, slots: [{ prompt: 'Which agent', options: agents.map((agent) => ({ id: mentionIdOf(agent), label: agent.title, hint: agent.project.split('/').at(-1) })) }], run: ([agent]: readonly Option[]) => refreshed(read(api.board.tasks[':id'].assign.$post({ param, json: { to: agent?.id ?? null } }))) },
            ...(open.task.state === 'blocked' ? [{ id: 'unblock', label: 'Unblock', group, slots: [], run: () => refreshed(read(api.board.tasks[':id'].unblock.$post({ param }))) }] : []),
          ]),
      { id: 'remind', label: 'Remind me about this', group, slots: [{ prompt: 'When', options: times }], run: ([time]) => refreshed(read(api.board.inbox[':id'].snooze.$post({ param, json: { until: time?.id ?? null } }))) },
      { id: 'follow', label: 'Follow', group, slots: [], run: inbox('follow') },
      { id: 'unread', label: 'Mark unread', group, slots: [], run: inbox('unread') },
      { id: 'save', label: 'Save for later', group, slots: [], run: inbox('save') },
      { id: 'clear', label: 'Clear from Activity', group, slots: [], run: inbox('done') },
      { id: 'copy', label: 'Copy link', group, slots: [], run: () => copyLinkTo(threadPath(id, { channel: open?.channel })) },
    ]
  }
  return [
    ...(thread === undefined ? [] : onThread(thread)),
    { id: 'notify', label: 'Notify me about', group: 'Commands', slots: [{ prompt: 'Which channel', options: channelOptions }, { prompt: 'How much', options: levels.map((level) => ({ id: level, label: levelNames[level] })) }], run: ([channel, level]) => refreshed(read(api.board.inbox.level.$put({ json: { channel: channel?.id ?? '', level: (level?.id ?? 'mentions') as (typeof levels)[number] } }))) },
    ...channels.map((each) => place(`channel:${each.channel}`, each.channel, 'Channels', 'Channel', () => navigate({ to: '/board', search: { channel: each.channel } }))),
    ...rowsOf(sessions).map((row) => place(`session:${row.session.id}`, row.session.title, 'Sessions', `${row.project} · ${groupTitles[row.group]}`, () => navigate({ to: '/sessions/$id', params: { id: row.session.id } }), `${row.project} ${row.session.id}`)),
    ...(query === '' ? [] : threads.map(({ message, last }) => place(`thread:${message.id}`, chipTitle(plainReferences(titleOf(message.text), sessions)), 'Threads', `#${message.channel} · ${fromNow((last ?? message).createdAt, new Date())}`, () => navigate({ to: '/board', search: { channel: message.channel, thread: message.id } })))),
    place('new', 'New session', 'Pages', 'Page', () => navigate({ to: '/' })),
    place('activity', 'Activity', 'Pages', 'Page', () => navigate({ to: '/board', search: { view: 'activity' } })),
    ...(meta?.sections.includes('usage') === true ? [place('usage', 'Usage', 'Pages', 'Page', () => navigate({ to: '/usage' }))] : []),
    place('mods', 'Mods', 'Pages', 'Settings', () => navigate({ to: '/settings/mods' })),
    ...(meta?.sections.includes('machines') === true ? [place('machines', 'Machines', 'Pages', 'Settings', () => navigate({ to: '/settings/machines' }))] : []),
    place('log', 'Log', 'Pages', 'Settings', () => navigate({ to: '/settings/log' })),
    ...(meta?.mods ?? []).map((mod) => place(`mod:${mod.name}`, mod.name, 'Mods', 'Mod', () => navigate({ to: '/settings/mods/$mod', params: { mod: mod.name } }))),
  ]
}
