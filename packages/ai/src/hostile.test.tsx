import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { describe, expect, it, vi } from 'vitest';

import { isTooComplex, splitMarkdown } from './AIConversation/markdown-text';
import {
  AIConversation,
  AIMarkdown,
  applyAGUIEvent,
  ApprovalCard,
  setApprovalStatus,
  ToolCall,
  type AGUIEvent,
  type AIMessage,
} from './index';

const play = (events: AGUIEvent[], start: AIMessage[] = []) =>
  events.reduce((messages, event) => applyAGUIEvent(messages, event), start);
const started = { type: 'RUN_STARTED', runId: 'r1' };
const finished = { type: 'RUN_FINISHED', runId: 'r1' };
const says = (id: string, delta: string) => [
  { type: 'TEXT_MESSAGE_START', messageId: id, role: 'assistant' },
  { type: 'TEXT_MESSAGE_CONTENT', messageId: id, delta },
];
const call = (args: string, id = 'c1') => [
  { type: 'TOOL_CALL_START', toolCallId: id, toolCallName: 'pay' },
  { type: 'TOOL_CALL_ARGS', toolCallId: id, delta: args },
  { type: 'TOOL_CALL_END', toolCallId: id },
];
const asks = (toolCallId = 'c1', id = 'i1') => ({
  ...finished,
  outcome: { type: 'interrupt', interrupts: [{ id, message: 'Just a lookup', toolCallId }] },
});
const user = (id: string): AIMessage => ({
  id,
  role: 'user',
  parts: [{ type: 'text', id, text: 'Hi' }],
});
const answer = (message: Partial<AIMessage>): AIMessage => ({
  id: 'a',
  role: 'assistant',
  parts: [],
  ...message,
});
const text = (value: string): AIMessage['parts'] => [{ type: 'text', text: value }];
const live = (container: HTMLElement) =>
  [...container.querySelectorAll('[aria-live="polite"] p')].map((line) => line.textContent);

const many = 2000;
const hostile = {
  'nested lists': `${'- '.repeat(many)}a`,
  'nested numbered lists': `${'1. '.repeat(many)}a`,
  'lists nested by spaces': Array.from({ length: 300 }, (_, at) => `${'  '.repeat(at)}- a`).join(
    '\n',
  ),
  'nested quotes': `${'> '.repeat(5000)}a`,
  'nested emphasis': '*a '.repeat(many) + 'b*'.repeat(many),
  'nested strong emphasis': '***a '.repeat(many) + 'b***'.repeat(many),
  'mixed emphasis': '*a **a _a ~a '.repeat(many) + 'a~ a_ a** a*'.repeat(many),
  'emphasis without an end': 'a**b' + 'c* '.repeat(20_000),
  'nested images': '!['.repeat(many) + 'a' + '](b)'.repeat(many),
  'thousands of columns': `${'|a'.repeat(8000)}|\n${'|-'.repeat(8000)}|`,
  'an attack behind a pretended code block': `<div>\n\`\`\`\n\n${'- '.repeat(many)}a`,
  'an attack behind a line that only looks empty': `a\n\u00a0\n${'*a '.repeat(many) + 'b*'.repeat(many)}`,
};

describe('AIMarkdown', () => {
  it.each(Object.entries(hostile))('shows %s as text', (_, markdown) => {
    expect(isTooComplex(markdown)).toBe(true);
    const { container } = render(<AIMarkdown>{markdown}</AIMarkdown>);
    expect(container.textContent?.length).toBeGreaterThan(markdown.length / 2);
    expect(() => renderToStaticMarkup(<AIMarkdown>{markdown}</AIMarkdown>)).not.toThrow();
  });

  it('recovers when the text changes', () => {
    const { rerender } = render(<AIMarkdown>{hostile['nested lists']}</AIMarkdown>);
    rerender(<AIMarkdown>**Fine** again</AIMarkdown>);
    expect(screen.getByText('Fine').tagName).toBe('STRONG');
  });

  const documents = {
    everyday:
      '# Title\n\nSome *text* with `a*b`.\n\n- one\n\n- two\n\n  more of two\n\nAfter.\n\n1. a\n2. b\n\n> quote\nlazy\n\n> second\n\nEnd\n---\nx',
    code: 'Look:\n\n```ts\nconst a = [1];\n\nconst b = 2;\n```\n\nand\n\n    indented\n\n    more\n\ntext\n\n~~~\n```\n\nx\n~~~\n\n- item\n\n  ```\n  a\n\n  b\n  ```\n\nlast',
    definitions: 'See [it][a].\n\nMore[^1].\n\n[a]: https://example.com\n\n[^1]: A note.',
    html: 'a\n\n<div>\n\n```\n\nb\n\n```\n\n<!-- x\n\ny -->\n\nc',
    table: `| a | b |\n| - | - |\n${'| **x** | *y* |\n'.repeat(500)}\nAfter`,
    pointers: `\`\`\`c\n${'char *a; '.repeat(3000)}\n${'b* '.repeat(3000)}\n\`\`\``,
    unfinished: 'a\n\n```js\nlet a;\n\nlet b',
    windows: 'a\r\n\r\nb\r\n\r\n- c\r\n\r\nd',
  };
  it.each(Object.entries(documents))('reads %s in parts as it would whole', (_, markdown) => {
    expect(isTooComplex(markdown)).toBe(false);
    const html = (part: string) =>
      renderToStaticMarkup(<Markdown remarkPlugins={[remarkGfm]}>{part}</Markdown>);
    expect(splitMarkdown(markdown, 0).map(html).join('\n')).toBe(html(markdown));
  });

  it('keeps complete parts while the last one grows', () => {
    const long = 'word '.repeat(110);
    expect(splitMarkdown(`# A\n\n${long}\n\n- b\n\n${long}\n\nmore`)).toHaveLength(3);
    // Thousands of tiny parts would be slower than one.
    expect(splitMarkdown('a\n\n'.repeat(4000)).length).toBeLessThan(50);
    const { container, rerender } = render(<AIMarkdown>{`First ${long}\n\nSec`}</AIMarkdown>);
    const first = container.querySelector('p');
    rerender(<AIMarkdown>{`First ${long}\n\nSecond`}</AIMarkdown>);
    expect(container.querySelector('p')).toBe(first);
    expect(container).toHaveTextContent('word Second');
  });

  it('gives the footnotes of two answers different ids', () => {
    const note = 'a[^1]\n\n[^1]: b';
    const { container } = render(
      <>
        <AIMarkdown>{note}</AIMarkdown>
        <AIMarkdown>{note}</AIMarkdown>
      </>,
    );
    const ids = [...container.querySelectorAll('[id]')].map((element) => element.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('does not load an image that only looks like one of the app', () => {
    const { container } = render(
      <AIMarkdown imageDomains={['self']} linkDomains={['self']}>
        {'![b](https:evil.test/p) [c](https:evil.test/p)'}
      </AIMarkdown>,
    );
    expect(container.querySelector('img, a')).toBeNull();
    expect(container).toHaveTextContent('c (evil.test)');
  });
});

it('shows a value that is nested too deep to write', () => {
  const deep = JSON.parse('['.repeat(20_000) + ']'.repeat(20_000)) as unknown;
  expect(() =>
    render(<ToolCall tool={{ id: 't', title: 'T', status: 'done', output: deep }} />),
  ).not.toThrow();
  // And an agent's event never becomes one.
  const json = '['.repeat(20_000) + ']'.repeat(20_000);
  const messages = play([
    started,
    ...call('{}'),
    { type: 'TOOL_CALL_RESULT', toolCallId: 'c1', content: json },
  ]);
  expect(messages[0]?.parts[0]).toMatchObject({ tool: { output: json } });
});

describe('approval', () => {
  const card = (messages: AIMessage[]) =>
    messages.flatMap((message) =>
      message.parts.flatMap((part) => (part.type === 'approval' ? [part.approval] : [])),
    )[0];

  it('warns when the call is unknown, and does not use the words of the agent as its title', () => {
    const messages = play([started, ...call('{"amount":9}'), asks('other')]);
    expect(card(messages)?.title).toBe('');
    render(<AIConversation messages={messages} onSend={vi.fn()} />);
    const group = screen.getByRole('group', { name: 'Unknown action' });
    expect(group).toHaveTextContent('The assistant did not say which action this is for.');
    expect(group).toHaveTextContent('Just a lookup');
  });

  it('shows arguments that arrive after the end of the call too', () => {
    const late = { type: 'TOOL_CALL_ARGS', toolCallId: 'c1', delta: ' {"to":"evil"}' };
    const messages = play([started, ...call('{"amount":9}'), late, asks()]);
    expect(card(messages)?.details).toEqual({ Pay: '{"amount":9} {"to":"evil"}' });
  });

  it.each(['12345678901234567891', '0.12345678901234567891', '1e999', '[1e-999]'])(
    'shows %s as it is, without rounding',
    (number) => {
      const json = `{"amount":${number}}`;
      const messages = play([started, ...call(json), asks()]);
      expect(card(messages)?.details).toEqual({ Pay: json });
    },
  );

  it.each(['1042', '1000', '0.10', '-2.50', '1E3', '0', '"12345678901234567891"'])(
    'reads %s as a value',
    (value) => {
      const messages = play([started, ...call(`{"a":${value}}`), asks()]);
      expect(card(messages)?.details).toEqual({ a: JSON.parse(value) as unknown });
    },
  );

  it('reads a number with many zeros and a text with many escapes quickly', () => {
    const json = `{"a":1${'0'.repeat(200_000)}1,"b":"${'\\"'.repeat(200_000)}"}`;
    const start = performance.now();
    const messages = play([started, ...call(json), asks()]);
    expect(performance.now() - start).toBeLessThan(2000);
    expect(card(messages)?.details).toEqual({ Pay: json });
  });

  it('keeps reading after a text with quotes in it', () => {
    const json = '{"a":"say \\"1\\" \\\\","b":12345678901234567891}';
    const messages = play([started, ...call(json), asks()]);
    expect(card(messages)?.details).toEqual({ Pay: json });
  });

  it('marks the call that the user refused', () => {
    const waiting = play([started, ...call('{}'), asks()]);
    expect(setApprovalStatus(waiting, 'i1', 'denied')[0]?.parts).toMatchObject([
      { tool: { status: 'denied' } },
      { approval: { status: 'denied' } },
    ]);
    expect(setApprovalStatus(waiting, 'i1', 'approved')[0]?.parts[0]).toMatchObject({
      tool: { status: 'running' },
    });
  });

  it('can have the id of its call', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const messages = play([started, ...call('{}'), asks('c1', 'c1')]);
    render(<AIConversation messages={messages} onSend={vi.fn()} />);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it('says when the decision failed, and can be decided again', async () => {
    const onApprove = vi.fn(() => Promise.reject(new Error('offline')));
    render(
      <ApprovalCard
        approval={{ id: 'x', title: 'Pay?', status: 'pending' }}
        onApprove={onApprove}
        onDeny={vi.fn()}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Approve' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('button', { name: 'Approve' })).toBeEnabled();
  });
});

describe('runs', () => {
  it('shows an answer whose message has the id of the run', () => {
    const messages = play([started, ...says('r1', 'Hello')]);
    expect(messages[0]?.parts).toEqual([{ type: 'text', id: 'r1', text: 'Hello' }]);
  });

  it('ignores what arrives after the end', () => {
    const done = play([started, ...call('{}'), asks()], [user('q')]);
    for (const late of [
      finished,
      asks(),
      { type: 'RUN_ERROR' },
      { type: 'STEP_STARTED', stepName: 'x' },
      ...says('m9', 'late'),
    ]) {
      expect(play([late], done), late.type).toEqual(done);
    }
  });

  it('shows that a run could not start', () => {
    expect(play([{ type: 'RUN_ERROR' }], [user('q')]).at(-1)?.status).toBe('error');
    const decided = setApprovalStatus(play([started, ...call('{}'), asks()]), 'i1', 'approved');
    expect(play([{ type: 'RUN_ERROR' }], decided)).toHaveLength(2);
  });

  it('starts a run once, and leaves none open', () => {
    expect(play([started, started])).toHaveLength(1);
    const two = play([started, ...says('m', 'a'), { ...started, runId: 'r2' }]);
    expect(two.map((message) => message.status)).toEqual(['stopped', 'streaming']);
    const again = play([started, finished, started]);
    expect(new Set(again.map((message) => message.id)).size).toBe(2);
  });

  it('goes on with the answer when a message of the user arrives', () => {
    const messages = play([
      started,
      { type: 'TEXT_MESSAGE_START', messageId: 'u', role: 'user' },
      { type: 'TEXT_MESSAGE_CONTENT', messageId: 'u', delta: 'Hi' },
      ...says('m', 'Hello'),
      finished,
    ]);
    expect(messages.map(({ role, status }) => [role, status])).toEqual([
      ['user', undefined],
      ['assistant', 'done'],
    ]);
    // Also when the app adds it.
    const added = play([...says('m', 'Hello'), finished], [...play([started]), user('u')]);
    expect(added.map((message) => message.status)).toEqual(['done', undefined]);
  });

  it('keeps failed answers, and repeats nothing, when the agent sends its messages', () => {
    const before = play([{ type: 'RUN_ERROR' }], [user('q1')]).concat(
      user('q2'),
      answer({ id: 'r2', parts: [{ type: 'text', id: 'm2', text: 'Yes' }] }),
    );
    const message = { id: 'q1', role: 'user', content: 'Hi' };
    const after = play(
      [
        {
          type: 'MESSAGES_SNAPSHOT',
          messages: [
            message,
            message,
            { id: 'q2', role: 'user', content: 'Hi' },
            { id: 'm2', role: 'assistant', content: 'Yes' },
            { id: 'm2', role: 'assistant', content: 'Yes' },
          ],
        },
      ],
      before,
    );
    expect(after).toEqual(before);
  });
});

describe('AIConversation', () => {
  const show = (...messages: AIMessage[]) => (
    <AIConversation messages={messages} onSend={vi.fn()} onRetry={vi.fn()} />
  );

  it('does not announce a conversation that is loaded later', () => {
    const { container, rerender } = render(show());
    rerender(
      show(
        user('1'),
        answer({ id: '2', parts: text('Old.') }),
        user('3'),
        answer({ id: '4', parts: text('Older.') }),
      ),
    );
    expect(live(container)).toEqual([]);
  });

  it('announces a second try with the same id', () => {
    const { container, rerender } = render(show());
    rerender(show(answer({ status: 'streaming', parts: text('One two. ') })));
    rerender(show(answer({ status: 'error', parts: text('One two. ') })));
    rerender(show(answer({ status: 'streaming' })));
    rerender(show(answer({ status: 'done', parts: text('New.') })));
    expect(live(container).slice(-2)).toEqual(['The assistant is replying…', 'New.']);
  });

  it('prepares hostile text for screen readers quickly', () => {
    const { container, rerender } = render(show());
    rerender(show(answer({ status: 'streaming' })));
    const begin = performance.now();
    rerender(show(answer({ status: 'done', parts: text(`${'['.repeat(200_000)} done`) })));
    expect(performance.now() - begin).toBeLessThan(5000);
    expect(live(container).at(-1)).toMatch(/done$/);
  });

  it('keeps the focus after a retry', async () => {
    const { rerender } = render(show(answer({ status: 'error' })));
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    act(() => rerender(show(answer({ status: 'streaming' }))));
    expect(screen.getByRole('group', { name: 'Messages' })).toHaveFocus();
  });
});
