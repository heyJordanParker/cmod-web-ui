import { SendButton } from '../../components/part.js'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useAttachments } from '../../components/attach.js'
import { Composer } from '../../components/composer.js'
import { useDirectory } from '../../components/mention.js'
import { encodeMentions } from '../../../shared/mentions.js'
import { useChannels } from '../../data/board.js'
import { Header } from '../shell/header.js'
import { NativeSelect, NativeSelectOption } from '../../components/ui/native-select.js'
import { draftText } from '../../lib/drafts.js'
import { startThread, type Body } from '../../lib/send.js'
import { homeChannel, postableChannels } from '../../../shared/home.js'
import { stored } from '../../lib/storage.js'

export function BoardHome() {
  const navigate = useNavigate({ from: '/board' })
  const channels = useChannels()
  const postable = postableChannels(channels.data ?? [])
  const [picked, setPicked] = useState(() => stored.homeChannel.read())
  const channel = homeChannel(postable, picked)
  const directory = useDirectory()
  const attached = useAttachments('home')
  const post = useMutation({
    mutationFn: ({ body, draft }: { readonly body: Body; readonly draft: string }) => startThread(channel, body, { box: 'home', draft }),
    onSuccess: (message) => {
      stored.homeChannel.write(channel)
      void navigate({ search: { channel, thread: message.id } })
    },
  })
  const canPost = channel !== '' && !post.isPending
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Header>
        <h1 className="font-medium">New message</h1>
      </Header>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-4 pb-[12vh]">
        <form
          data-draft="home"
          className="flex w-full max-w-2xl flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            const text = draftText('home')
            if (canPost && text.trim() !== '') post.mutate({ body: { text: encodeMentions(text, directory) }, draft: text })
          }}
        >
          <h2 className="text-center text-2xl font-semibold tracking-tight">Post to the Board</h2>
          <Composer draft="home" placeholder="Write a message. The first line is its title." audience={{ channel }} attached={attached}>
            <label className="flex min-w-0 items-center gap-1 rounded-control ps-2 text-[13px] text-muted-foreground hover:bg-accent focus-within:bg-accent">
              <span aria-hidden>#</span>
              <NativeSelect unstyled value={channel} onChange={(event) => setPicked(event.target.value)} aria-label="Channel" className="h-6.5 max-w-56 text-foreground">
                {postable.length === 0 && <NativeSelectOption value="">No channel yet</NativeSelectOption>}
                {postable.map((each) => (
                  <NativeSelectOption key={each} value={each}>
                    {each}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </label>
            <span className="ml-auto text-xs text-muted-foreground/70 pointer-coarse:hidden">↵ posts · ⇧↵ new line</span>
            <SendButton draft="home" isReady={canPost} className="press rounded-md bg-primary px-3 py-1 text-[13px] font-medium text-primary-foreground disabled:opacity-40">
              Post
            </SendButton>
          </Composer>
        </form>
      </div>
    </div>
  )
}
