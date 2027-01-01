import type { aiConversationText } from '@officina/ui/internal';

import { useEffect, useRef, useState } from 'react';

import type { AIMessage } from './types';

type Seen = { length: number; status: AIMessage['status']; approvals: Set<string> };

const KEEP = 30;

const textOf = (message: AIMessage) =>
  message.parts.map((part) => (part.type === 'text' ? part.text : '')).join('\n');

const waiting = (message: AIMessage) =>
  message.parts.flatMap((part) =>
    part.type === 'approval' && part.approval.status === 'pending' ? [part.approval] : [],
  );

/** Where the last complete sentence or line ends. */
function sentenceEnd(text: string): number {
  let end = 0;
  for (const match of text.matchAll(/[.!?…؟](?=\s)|[。！？\n]/g)) end = match.index + 1;
  return end;
}

/** Markdown without the signs a screen reader would read out. */
function plain(markdown: string): string {
  return markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^[ \t]*(?:#{1,6}|>|[-*+])[ \t]+/gm, '')
    .replace(/[*`~|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Lines for a live region. An answer is read sentence by sentence as it arrives: a live region on
 * the text itself would repeat or cut off words with every token.
 */
export function useAnnouncements(messages: AIMessage[], t: typeof aiConversationText) {
  const seen = useRef<Map<string, Seen> | null>(null);
  const nextId = useRef(0);
  const [lines, setLines] = useState<{ id: number; text: string }[]>([]);

  useEffect(() => {
    // Whatever is there at the start is for reading, not for announcing.
    const first = seen.current === null;
    const known = (seen.current ??= new Map<string, Seen>());
    const added: string[] = [];

    for (const message of messages) {
      if (message.role !== 'assistant') continue;
      const text = textOf(message);
      const streaming = message.status === 'streaming';
      const end = streaming ? sentenceEnd(text) : text.length;
      const before = known.get(message.id);
      const approvals = waiting(message);
      known.set(message.id, {
        length: Math.max(end, before?.length ?? 0),
        status: message.status,
        approvals: new Set([
          ...(before?.approvals ?? []),
          ...approvals.map((approval) => approval.id),
        ]),
      });
      if (first) continue;

      if (!before && streaming && end === 0) added.push(t.replying);
      added.push(plain(text.slice(before?.length ?? 0, end)));
      for (const approval of approvals) {
        if (!before?.approvals.has(approval.id)) added.push(t.approvalWaiting(approval.title));
      }
      if (message.status !== before?.status) {
        if (message.status === 'error') added.push(message.error ?? t.error);
        if (message.status === 'stopped') added.push(t.stopped);
      }
    }

    const spoken = added.filter(Boolean).map((text) => ({ id: nextId.current++, text }));
    if (spoken.length > 0) setLines((current) => [...current, ...spoken].slice(-KEEP));
  }, [messages, t]);

  return lines;
}
