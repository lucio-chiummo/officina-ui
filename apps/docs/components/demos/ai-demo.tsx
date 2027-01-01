'use client';

import { AIConversation, type AIMessage, type AIPart } from '@officina/ai';
import { useEffect, useRef, useState } from 'react';

const ANSWER =
  'Order **1042** arrived damaged on 3 May. Our [refund policy](https://example.com/refunds) covers this, so a full refund is possible.';

const START: AIMessage[] = [
  { id: 'q1', role: 'user', parts: [{ type: 'text', text: 'Can we refund order 1042?' }] },
  {
    id: 'a1',
    role: 'assistant',
    parts: [
      {
        type: 'tool',
        tool: {
          id: 'search',
          title: 'Look up order',
          status: 'done',
          input: { order: 1042 },
          output: { status: 'delivered', total: '42.00 EUR', note: 'Reported damaged' },
        },
      },
      { type: 'text', text: ANSWER },
      {
        type: 'sources',
        sources: [{ id: 's1', title: 'Refund policy', url: 'https://example.com/refunds' }],
      },
      {
        type: 'approval',
        approval: {
          id: 'refund',
          title: 'Refund order 1042?',
          description: 'The customer gets the money back within three days.',
          details: { order: 1042, amount: '42.00 EUR' },
          status: 'pending',
        },
      },
    ],
  },
];

const REPLY =
  'This demo has no model behind it. In your app, add the text to the last message as it arrives.\n\n- Answers can use **Markdown**.\n- Scroll up, and the list stops following the text.';

export function AIConversationDemo() {
  const [messages, setMessages] = useState(START);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);

  const change = (id: string, update: (message: AIMessage) => AIMessage) =>
    setMessages((list) => list.map((message) => (message.id === id ? update(message) : message)));

  const reply = (id: string) => {
    const words = REPLY.split(/(?<= )/);
    let shown = 0;
    clearInterval(timer.current);
    timer.current = setInterval(() => {
      shown += 1;
      const parts: AIPart[] = [{ type: 'text', text: words.slice(0, shown).join('') }];
      const done = shown >= words.length;
      if (done) clearInterval(timer.current);
      change(id, (message) => ({ ...message, parts, status: done ? 'done' : 'streaming' }));
    }, 60);
  };

  const decide = (status: 'approved' | 'denied') => (_approvalId: string, messageId: string) =>
    change(messageId, (message) => ({
      ...message,
      parts: message.parts.map((part) =>
        part.type === 'approval' ? { ...part, approval: { ...part.approval, status } } : part,
      ),
    }));

  return (
    <AIConversation
      className="h-[34rem] w-full max-w-xl"
      messages={messages}
      linkDomains={['example.com']}
      onSend={(text) => {
        const id = crypto.randomUUID();
        setMessages((list) => [
          ...list,
          { id: `${id}-q`, role: 'user', parts: [{ type: 'text', text }] },
          { id, role: 'assistant', status: 'streaming', parts: [] },
        ]);
        reply(id);
      }}
      onStop={() => {
        clearInterval(timer.current);
        const last = messages.at(-1);
        if (last) change(last.id, (message) => ({ ...message, status: 'stopped' }));
      }}
      onRetry={(id) => {
        change(id, (message) => ({ ...message, status: 'streaming', parts: [] }));
        reply(id);
      }}
      onApprove={decide('approved')}
      onDeny={decide('denied')}
      onFeedback={(id, feedback) =>
        change(id, ({ feedback: _old, ...message }) => ({
          ...message,
          ...(feedback && { feedback }),
        }))
      }
    />
  );
}
