import type { AGUIEvent as ProtocolEvent } from '@ag-ui/core';

import { EventSchemas } from '@ag-ui/core/schemas';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  AIConversation,
  applyAGUIEvent,
  setApprovalStatus,
  type AGUIEvent,
  type AIMessage,
} from './index';

/** Applies events one by one, after the protocol's own schema has checked them. */
function play(events: AGUIEvent[], start: AIMessage[] = []): AIMessage[] {
  return events.reduce(
    (messages, event) => applyAGUIEvent(messages, EventSchemas.parse(event) as ProtocolEvent),
    start,
  );
}

const run = { threadId: 't', runId: 'r1' };
const started = { type: 'RUN_STARTED', ...run };
const finished = { type: 'RUN_FINISHED', ...run };
const question: AIMessage = {
  id: 'q',
  role: 'user',
  parts: [{ type: 'text', id: 'q', text: 'Refund it' }],
};
const refundCall = [
  { type: 'TOOL_CALL_START', toolCallId: 'c1', toolCallName: 'refund_order' },
  { type: 'TOOL_CALL_ARGS', toolCallId: 'c1', delta: '{"order":1042,' },
  { type: 'TOOL_CALL_ARGS', toolCallId: 'c1', delta: '"amount":42}' },
  { type: 'TOOL_CALL_END', toolCallId: 'c1' },
];
const interrupted = {
  ...finished,
  outcome: {
    type: 'interrupt',
    interrupts: [
      { id: 'i1', reason: 'tool_approval', message: 'A harmless lookup', toolCallId: 'c1' },
    ],
  },
};

describe('applyAGUIEvent', () => {
  it('turns a run into one answer, and never changes the messages it was given', () => {
    const before = [question];
    const streaming = play(
      [
        started,
        { type: 'STEP_STARTED', stepName: 'readOrders' },
        { type: 'TEXT_MESSAGE_START', messageId: 'm1', role: 'assistant' },
        { type: 'TEXT_MESSAGE_CONTENT', messageId: 'm1', delta: 'Let me ' },
        { type: 'TEXT_MESSAGE_CONTENT', messageId: 'm1', delta: 'look.' },
        { type: 'TEXT_MESSAGE_END', messageId: 'm1' },
        ...refundCall,
      ],
      before,
    );
    expect(before).toEqual([question]);
    expect(streaming.at(-1)).toEqual({
      id: 'r1',
      role: 'assistant',
      status: 'streaming',
      parts: [
        {
          type: 'steps',
          steps: [{ id: 'readOrders-0', label: 'Read orders', status: 'running' }],
        },
        { type: 'text', id: 'm1', text: 'Let me look.' },
        {
          type: 'tool',
          tool: {
            id: 'c1',
            title: 'Refund order',
            status: 'running',
            input: { order: 1042, amount: 42 },
          },
        },
      ],
    });

    const done = play(
      [
        { type: 'TOOL_CALL_RESULT', messageId: 'x', toolCallId: 'c1', content: '{"ok":true}' },
        { type: 'STEP_FINISHED', stepName: 'readOrders' },
        finished,
      ],
      streaming,
    );
    expect(done.at(-1)).toMatchObject({
      status: 'done',
      parts: [
        { steps: [{ status: 'done' }] },
        {},
        { tool: { status: 'done', output: { ok: true } } },
      ],
    });
  });

  it('asks for approval with the arguments of the call, not the words of the agent', () => {
    const waiting = play([started, ...refundCall, interrupted], [question]);
    expect(waiting.at(-1)?.status).toBe('done');
    expect(waiting.at(-1)?.parts).toEqual([
      { type: 'tool', tool: expect.objectContaining({ status: 'pending' }) as unknown },
      {
        type: 'approval',
        approval: {
          id: 'i1',
          title: 'Refund order',
          description: 'A harmless lookup',
          details: { order: 1042, amount: 42 },
          toolCallId: 'c1',
          status: 'pending',
        },
      },
    ]);

    // The next run brings the result of the call in the previous answer.
    const resumed = play(
      [
        { ...started, runId: 'r2' },
        { type: 'TOOL_CALL_RESULT', messageId: 'x', toolCallId: 'c1', content: 'Refunded' },
      ],
      setApprovalStatus(waiting, 'i1', 'approved'),
    );
    expect(resumed[1].parts).toMatchObject([
      { tool: { status: 'done', output: 'Refunded' } },
      { approval: { status: 'approved' } },
    ]);
    expect(resumed[2]).toMatchObject({ id: 'r2', status: 'streaming', parts: [] });
  });

  it('shows a question without a tool call as text', () => {
    const interrupts = [{ id: 'i2', reason: 'input', message: 'Which order?' }];
    const messages = play([started, { ...finished, outcome: { type: 'interrupt', interrupts } }]);
    expect(messages[0].parts).toEqual([{ type: 'text', id: 'i2', text: 'Which order?' }]);
  });

  it.each([
    ['error', { type: 'RUN_ERROR', message: 'ECONNREFUSED 10.0.0.7' }],
    ['stopped', { ...finished, outcome: { type: 'cancelled' } }],
    ['stopped', { type: 'RUN_ERROR', message: 'Request aborted', code: 'abort' }],
  ])('ends everything when the run is %s, without showing internals', (status, event) => {
    const messages = play([
      started,
      { type: 'STEP_STARTED', stepName: 'plan' },
      ...refundCall.slice(0, 2),
      event,
    ]);
    expect(messages[0]).toMatchObject({
      status,
      parts: [{ steps: [{ status: 'error' }] }, { tool: { status: 'error' } }],
    });
    expect(JSON.stringify(messages)).not.toContain('ECONNREFUSED');
  });

  it('reads chunks, and ignores instructions and reasoning', () => {
    const messages = play([
      started,
      { type: 'TEXT_MESSAGE_START', messageId: 's', role: 'system' },
      { type: 'TEXT_MESSAGE_CONTENT', messageId: 's', delta: 'Secret' },
      { type: 'REASONING_MESSAGE_CONTENT', messageId: 'h', delta: 'Hmm' },
      { type: 'TEXT_MESSAGE_CHUNK', messageId: 'm', delta: 'Hel' },
      { type: 'TEXT_MESSAGE_CHUNK', delta: 'lo' },
      { type: 'TOOL_CALL_CHUNK', toolCallId: 'c', toolCallName: 'search', delta: '{"q"' },
      { type: 'TOOL_CALL_CHUNK', delta: ':1}' },
      finished,
    ]);
    expect(messages[0].parts).toMatchObject([
      { text: 'Hello' },
      { tool: { title: 'Search', input: { q: 1 } } },
    ]);
  });

  it('follows subagents', () => {
    const messages = play([
      started,
      { type: 'SUBAGENT_STARTED', subagentRunId: 'a', name: 'researcher' },
      { type: 'SUBAGENT_STARTED', subagentRunId: 'b', name: 'researcher' },
      { type: 'SUBAGENT_ERROR', subagentRunId: 'b', message: 'x' },
    ]);
    expect(messages[0].parts).toMatchObject([
      { steps: [{ status: 'running' }, { status: 'error', label: 'Researcher' }] },
    ]);
  });

  it('keeps answers, approvals and ratings when the agent sends its messages', () => {
    const before = setApprovalStatus(
      play([started, ...refundCall, interrupted], [question]),
      'i1',
      'denied',
    ).map(
      (message): AIMessage =>
        message.role === 'assistant' ? { ...message, feedback: 'down' } : message,
    );
    const snapshot = {
      type: 'MESSAGES_SNAPSHOT',
      messages: [
        { id: 'sys', role: 'system', content: 'Secret' },
        { id: 'q', role: 'user', content: 'Refund it' },
        {
          id: 'm1',
          role: 'assistant',
          toolCalls: [
            {
              id: 'c1',
              type: 'function',
              function: { name: 'refund_order', arguments: '{"order":1042,"amount":42}' },
            },
          ],
        },
      ],
    };
    expect(play([snapshot], before)).toEqual(before);
    // And the answer that has just begun.
    const next = play([{ ...started, runId: 'r2' }], before);
    expect(play([snapshot], next)).toEqual(next);
    // Or a conversation from scratch.
    expect(play([snapshot])).toMatchObject([
      { id: 'q', role: 'user' },
      { id: 'm1', parts: [{ tool: { id: 'c1', input: { order: 1042 } } }] },
    ]);
  });

  it('survives events with missing fields', () => {
    for (const type of [
      'RUN_STARTED',
      'TEXT_MESSAGE_START',
      'TEXT_MESSAGE_CONTENT',
      'TEXT_MESSAGE_CHUNK',
      'TOOL_CALL_START',
      'TOOL_CALL_ARGS',
      'TOOL_CALL_CHUNK',
      'TOOL_CALL_RESULT',
      'STEP_STARTED',
      'STEP_FINISHED',
      'SUBAGENT_FINISHED',
      'MESSAGES_SNAPSHOT',
      'RUN_FINISHED',
      'RUN_ERROR',
      'NEW_IN_2.0',
    ]) {
      const messages = applyAGUIEvent([question], { type });
      expect(() =>
        render(<AIConversation messages={messages} onSend={vi.fn()} />).unmount(),
      ).not.toThrow();
    }
  });

  it('shows a run on screen', () => {
    render(
      <AIConversation
        messages={play([started, ...refundCall, interrupted], [question])}
        onSend={vi.fn()}
      />,
    );
    expect(screen.getByRole('group', { name: 'Refund order' })).toHaveTextContent('1042');
    expect(screen.getByRole('button', { name: 'Approve' })).toBeEnabled();
  });
});
