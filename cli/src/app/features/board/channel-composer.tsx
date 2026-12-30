import { SendButton } from '../../components/part.js'
import { useMutation } from '@tanstack/react-query'
import { useAttachments } from '../../components/attach.js'
import { Composer } from '../../components/composer.js'
import { useDirectory } from '../../components/mention.js'
import { encodeMentions } from '../../../shared/mentions.js'
import { draftText } from '../../lib/drafts.js'
import { startThread, type Body } from '../../lib/send.js'

export function ChannelComposer({ channel, onPosted }: { readonly channel: string; readonly onPosted: (id: string) => void }) {
  const box = `channel:${channel}`
  const directory = useDirectory()
  const attached = useAttachments(box)
  const post = useMutation({
    mutationFn: ({ body, draft }: { readonly body: Body; readonly draft: string }) => startThread(channel, body, { box, draft }),
    onSuccess: (saved) => {
      onPosted(saved.id)
    },
  })
  return (
    <form
      className="shrink-0 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-5"
      onSubmit={(event) => {
        event.preventDefault()
        const text = draftText(box)
        if (text.trim() !== '') post.mutate({ body: { text: encodeMentions(text, directory) }, draft: text })
      }}
      data-draft={box}
    >
      <Composer draft={box} placeholder={`New thread in #${channel}. The first line is its title.`} audience={{ channel }} attached={attached}>
        <span className="text-xs text-muted-foreground/70 pointer-coarse:hidden">↵ posts · ⇧↵ new line</span>
        <SendButton draft={box} className="press rounded-md bg-primary px-3 py-1 text-[13px] font-medium text-primary-foreground disabled:opacity-40">
          Post
        </SendButton>
      </Composer>
    </form>
  )
}
