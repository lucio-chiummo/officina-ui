import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { applyAGUIEvent, setApprovalStatus, type AGUIEvent } from './ag-ui';
import { AIConversation, type AIMessage } from './index';

const play = (events: AGUIEvent[], from: AIMessage[] = []) =>
  events.reduce((messages, event) => applyAGUIEvent(messages, event), from);

it('lets the user scroll away from an answer that streams, in small steps too', () => {
  const answer = (text: string) => (
    <AIConversation
      messages={[
        { id: 'a', role: 'assistant', status: 'streaming', parts: [{ type: 'text', text }] },
      ]}
      onSend={vi.fn()}
    />
  );
  const { rerender } = render(answer('One'));
  const list = screen.getByRole('group', { name: 'Messages' });
  // jsdom has no layout. A browser keeps the position inside the content like this.
  let height = 1000;
  let top = 0;
  Object.defineProperties(list, {
    clientHeight: { value: 200 },
    scrollHeight: { get: () => height },
    scrollTop: { get: () => top, set: (to: number) => (top = Math.min(to, height - 200)) },
  });
  const grow = (text: string) => {
    height += 20;
    rerender(answer(text));
  };
  const scroll = (to: number) => {
    list.scrollTop = to;
    fireEvent.scroll(list);
  };

  grow('One two');
  expect(top).toBe(820);
  fireEvent.scroll(list);
  scroll(812); // A touchpad moves a few pixels at a time.
  grow('One two three');
  expect(top).toBe(812);
  scroll(804);
  grow('One two three four');
  expect(top).toBe(804);

  scroll(850); // Back near the end: follow again.
  grow('One two three four five');
  expect(top).toBe(880);
});

it('still says that the user refused a call when the agent answers it', () => {
  const asked = play([
    { type: 'RUN_STARTED', runId: 'r1' },
    { type: 'TOOL_CALL_START', toolCallId: 'c1', toolCallName: 'refund_order' },
    { type: 'TOOL_CALL_ARGS', toolCallId: 'c1', delta: '{"order":1042}' },
    { type: 'TOOL_CALL_END', toolCallId: 'c1' },
    {
      type: 'RUN_FINISHED',
      outcome: { type: 'interrupt', interrupts: [{ id: 'i1', toolCallId: 'c1' }] },
    },
  ]);
  const refused = setApprovalStatus(asked, 'i1', 'denied');
  const content = 'The user refused.';
  const shown = [{ tool: { status: 'denied', output: content } }, {}];

  const answered = play([{ type: 'TOOL_CALL_RESULT', toolCallId: 'c1', content }], refused);
  expect(answered[0]?.parts).toMatchObject(shown);

  const call = { id: 'c1', function: { name: 'refund_order', arguments: '{"order":1042}' } };
  const snapshot = {
    type: 'MESSAGES_SNAPSHOT',
    messages: [
      { id: 'm1', role: 'assistant', toolCalls: [call] },
      { id: 'm2', role: 'tool', toolCallId: 'c1', content },
    ],
  };
  expect(play([snapshot], refused)[0]?.parts).toMatchObject(shown);
});

it('shows a subagent once when its start arrives twice', () => {
  const start = { type: 'SUBAGENT_STARTED', subagentRunId: 's1', name: 'researcher' };
  const [answer] = play([{ type: 'RUN_STARTED', runId: 'r1' }, start, start]);
  expect(answer?.parts).toMatchObject([{ steps: [{ id: 's1' }] }]);
});
