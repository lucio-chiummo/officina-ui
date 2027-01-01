import { hostOf, isAllowedUrl } from '@officina/ui/internal';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { describe, expect, it, vi } from 'vitest';

import { AIConversation, AIMarkdown, ApprovalCard, type AIMessage, type Approval } from './index';

const answer = (message: Partial<AIMessage>): AIMessage => ({
  id: 'a',
  role: 'assistant',
  parts: [],
  ...message,
});
const text = (value: string): AIMessage['parts'] => [{ type: 'text', text: value }];

const live = (container: HTMLElement) =>
  [...container.querySelectorAll('[aria-live="polite"] p')].map((line) => line.textContent);

describe('isAllowedUrl', () => {
  it.each([
    'https://example.com/a',
    'https://docs.example.com',
    'https://EXAMPLE.com',
    'https://example.com:8443/a',
  ])('allows %s', (url) => expect(isAllowedUrl(url, ['example.com'])).toBe(true));

  it.each([
    'https://evil.test',
    'https://notexample.com',
    'https://example.com.evil.test',
    'https://example.com@evil.test',
    'https://evil.test\\@example.com',
    '//evil.test',
    '/\\evil.test',
    'http://example.com',
    'javascript:alert(1)',
    'java\nscript:alert(1)',
    'data:text/html,x',
    '/relative',
    'https:example.com/a',
    'https:/example.com/a',
    '',
    undefined,
  ])('refuses %s', (url) => expect(isAllowedUrl(url, ['example.com'])).toBe(false));

  it('allows relative URLs only with self, which covers nothing else', () => {
    expect(isAllowedUrl('/orders/1', ['self'])).toBe(true);
    expect(isAllowedUrl('//evil.test', ['self'])).toBe(false);
    expect(isAllowedUrl('https://self', ['self'])).toBe(false);
  });

  it.each([
    'https:evil.test',
    'https:/evil.test',
    'HTTPS:evil.test',
    ' https:evil.test',
    '\u0001https:evil.test',
    'ht\ntps:evil.test',
    'https\t:evil.test',
    'https:\n/evil.test',
    'https:\\evil.test',
    'https:\\\\evil.test',
    'http:evil.test',
  ])('does not take %j for a page of the app', (url) => {
    expect(isAllowedUrl(url, ['self'])).toBe(false);
    expect(hostOf(url)).toBe('evil.test');
  });

  it('allows nothing by default', () => {
    expect(isAllowedUrl('https://example.com')).toBe(false);
  });
});

describe('AIMarkdown', () => {
  it('shows links and images of other domains as text, and requests nothing', () => {
    const { container } = render(
      <AIMarkdown linkDomains={['example.com']} imageDomains={['example.com']}>
        {
          '[Good](https://example.com/a) [Bad](https://evil.test/x) ![Good](https://example.com/a.png) ![secret](https://evil.test/?q=secret) <img src="https://evil.test/raw">'
        }
      </AIMarkdown>,
    );
    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      'https://example.com/a',
    ]);
    expect(container).toHaveTextContent('Bad (evil.test)');
    expect([...container.querySelectorAll('img')].map((img) => img.getAttribute('src'))).toEqual([
      'https://example.com/a.png',
    ]);
    expect(container).toHaveTextContent('Image not shown: secret');
  });
});

describe('ApprovalCard', () => {
  const approval: Approval = {
    id: 'refund',
    title: 'Refund order 1042?',
    details: { amount: 42 },
    status: 'pending',
  };

  it('runs the action once, only after a click, and keeps the focus', async () => {
    const user = userEvent.setup();
    let finish = () => {};
    const onApprove = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const card = (status: Approval['status']) => (
      <ApprovalCard approval={{ ...approval, status }} onApprove={onApprove} onDeny={vi.fn()} />
    );
    const { rerender } = render(card('pending'));
    expect(document.body).toHaveFocus();
    expect(onApprove).not.toHaveBeenCalled();

    const button = screen.getByRole('button', { name: 'Approve' });
    await user.dblClick(button);
    expect(onApprove).toHaveBeenCalledExactlyOnceWith('refund');
    expect(screen.getByRole('button', { name: 'Deny' })).toBeDisabled();

    rerender(card('approved'));
    await act(() => {
      finish();
      return Promise.resolve();
    });
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('Approved')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Refund order 1042?' })).toHaveFocus();
  });

  it('can be decided again when the app fails to save the decision', async () => {
    const user = userEvent.setup();
    const onDeny = vi.fn(() => Promise.resolve());
    render(<ApprovalCard approval={approval} onApprove={vi.fn()} onDeny={onDeny} />);
    await user.click(screen.getByRole('button', { name: 'Deny' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Deny' })).toBeEnabled());
  });
});

describe('AIConversation', () => {
  it('announces an answer sentence by sentence, and nothing twice', () => {
    const old = answer({ id: 'old', parts: text('An old answer.') });
    const show = (...messages: AIMessage[]) => (
      <AIConversation messages={[old, ...messages]} onSend={vi.fn()} />
    );
    const { container, rerender } = render(show());
    expect(live(container)).toEqual([]);

    rerender(show(answer({ status: 'streaming' })));
    rerender(show(answer({ status: 'streaming', parts: text('It costs 3.5') })));
    expect(live(container)).toEqual(['The assistant is replying…']);

    rerender(show(answer({ status: 'streaming', parts: text('It costs 3.5 **euros**. That') })));
    rerender(show(answer({ status: 'done', parts: text('It costs 3.5 **euros**. That is all') })));
    rerender(show(answer({ status: 'done', parts: text('It costs 3.5 **euros**. That is all') })));
    expect(live(container)).toEqual([
      'The assistant is replying…',
      'It costs 3.5 euros.',
      'That is all',
    ]);
  });

  it('announces approvals and errors', () => {
    const { container, rerender } = render(<AIConversation messages={[]} onSend={vi.fn()} />);
    rerender(
      <AIConversation
        messages={[
          answer({
            status: 'error',
            error: 'The model is busy.',
            parts: [
              { type: 'approval', approval: { id: 'x', title: 'Send it?', status: 'pending' } },
            ],
          }),
        ]}
        onSend={vi.fn()}
      />,
    );
    expect(live(container)).toEqual(['Needs your approval: Send it?', 'The model is busy.']);
  });

  it('stops, retries, rates and approves', async () => {
    const user = userEvent.setup();
    const handlers = {
      onSend: vi.fn(),
      onStop: vi.fn(),
      onRetry: vi.fn(),
      onFeedback: vi.fn(),
      onApprove: vi.fn(),
    };
    const { rerender } = render(
      <AIConversation messages={[answer({ status: 'streaming' })]} {...handlers} />,
    );
    await user.click(screen.getByRole('button', { name: 'Stop generating' }));
    expect(handlers.onStop).toHaveBeenCalledOnce();
    expect(screen.getByRole('textbox')).toHaveFocus();

    rerender(<AIConversation messages={[answer({ status: 'error' })]} {...handlers} />);
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(handlers.onRetry).toHaveBeenCalledWith('a');

    rerender(
      <AIConversation
        messages={[
          answer({
            feedback: 'up',
            parts: [
              { type: 'approval', approval: { id: 'x', title: 'Send it?', status: 'pending' } },
            ],
          }),
        ]}
        {...handlers}
      />,
    );
    expect(screen.getByRole('button', { name: 'Helpful' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'Helpful' }));
    await user.click(screen.getByRole('button', { name: 'Not helpful' }));
    expect(handlers.onFeedback.mock.calls).toEqual([
      ['a', undefined],
      ['a', 'down'],
    ]);
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    expect(handlers.onApprove).toHaveBeenCalledWith('x', 'a');
  });

  it('says that it is an AI and has no accessibility violations', async () => {
    const { container } = render(
      <AIConversation
        messages={[
          { id: 'q', role: 'user', parts: text('How many orders?') },
          answer({
            parts: [
              { type: 'steps', steps: [{ id: '1', label: 'Read orders', status: 'done' }] },
              {
                type: 'tool',
                tool: { id: 't', title: 'Search', status: 'done', input: { q: 1 }, output: 'ok' },
              },
              ...text('# Orders\n\n| a | b |\n| - | - |\n| 1 | 2 |'),
              { type: 'sources', sources: [{ id: 's', title: 'Report', url: 'https://x.test' }] },
            ],
          }),
        ]}
        onSend={vi.fn()}
        onFeedback={vi.fn()}
      />,
    );
    expect(screen.getByText(/You are talking to an AI/)).toBeInTheDocument();
    expect(screen.getByText('Generated by AI')).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: 'Sources' })).queryByRole('link')).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });
});
