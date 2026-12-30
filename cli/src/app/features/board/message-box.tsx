import { Part, PlainComposer } from '../../components/part.js'
import { DirectComposer, useAsked } from '../../components/direct-conversation.js'
import { startThread } from '../../lib/send.js'
import { ChannelComposer } from './channel-composer.js'

export function MessageBox({ direct, channel, isWritable, asked, toEnd, open }: { readonly direct: string | undefined; readonly channel: string | undefined; readonly isWritable: boolean; readonly asked: ReturnType<typeof useAsked>; readonly toEnd: () => void; readonly open: (id: string) => void }) {
  return (
    <>
    {direct !== undefined && channel !== undefined && (
      <Part name="the message box of a direct message" of={channel} plain={() => <PlainComposer draft={`channel:${channel}`} label="Message" action="Send" onSend={(text) => (void startThread(channel!, { text }, { box: `channel:${channel}`, draft: text }, asked.asking === undefined ? [] : [asked.asking.id]), toEnd())} />}>
        <DirectComposer key={channel} channel={channel} agent={direct} asked={asked} onSent={toEnd} />
      </Part>
    )}
    {direct === undefined && channel !== undefined && isWritable && !channel.includes(':') && <Part name="the message box of a channel" of={channel} plain={() => <PlainComposer draft={`channel:${channel}`} label={`New thread in #${channel}. The first line is its title.`} action="Post" onSend={(text) => void startThread(channel!, { text }, { box: `channel:${channel}`, draft: text }).then(({ id }) => open(id))} />}><ChannelComposer channel={channel} onPosted={(id) => open(id)} /></Part>}
    </>
  )
}
