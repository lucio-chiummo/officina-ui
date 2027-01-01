import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { de as germanDates } from 'date-fns/locale/de';
import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { de } from '../../lib/i18n/locales/de';
import { Accordion } from './Accordion';
import { Avatar } from './Avatar';
import { CountdownTimer } from './CountdownTimer';
import { GanttChart } from './GanttChart';
import { InfiniteScroll } from './InfiniteScroll';
import { RowActions } from './Menu';
import { NotificationCenter } from './NotificationCenter';
import { OfficinaProvider } from './OfficinaProvider';
import { Rating } from './Rating';
import { Panel, PanelHandle, ResizablePanels } from './ResizablePanels';
import { TagInput } from './TagInput';
import { Wizard } from './Wizard';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('Avatar', () => {
  it('shows the initials when the image fails, and tries again with a new src', () => {
    const { container, rerender } = render(<Avatar src="/gone.jpg" name="Ada Lovelace" />);
    fireEvent.error(container.querySelector('img')!);
    expect(screen.getByText('AL')).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();

    rerender(<Avatar src="/new.jpg" name="Ada Lovelace" />);
    expect(container.querySelector('img')).toHaveAttribute('src', '/new.jpg');
  });
});

describe('Accordion with one open panel', () => {
  const items = (name: string) => [
    { id: `${name}1`, title: `${name} first`, content: `${name} one` },
    { id: `${name}2`, title: `${name} second`, content: `${name} two` },
  ];
  const expanded = (name: string) =>
    screen.getByRole('button', { name }).getAttribute('aria-expanded');

  it('closes its own open panel and leaves other accordions alone', async () => {
    render(
      <>
        <Accordion allowMultiple={false} items={items('A')} />
        <Accordion allowMultiple={false} items={items('B')} />
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'A second' }));
    expect(expanded('A first')).toBe('false');
    expect(expanded('A second')).toBe('true');
    expect(expanded('B first')).toBe('true');

    await userEvent.click(screen.getByRole('button', { name: 'A second' }));
    expect(expanded('A second')).toBe('false');
  });

  it('keeps nested accordions apart, in both directions', async () => {
    render(
      <Accordion
        allowMultiple={false}
        items={[
          {
            id: 'outer',
            title: 'Outer first',
            content: <Accordion allowMultiple={false} items={items('Inner')} />,
          },
          { id: 'other', title: 'Outer second', content: 'Other' },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Inner second' }));
    expect(expanded('Outer first')).toBe('true');
    expect(expanded('Inner first')).toBe('false');
    expect(expanded('Inner second')).toBe('true');
    await userEvent.click(screen.getByRole('button', { name: 'Outer second' }));
    expect(expanded('Outer first')).toBe('false');
    expect(expanded('Outer second')).toBe('true');
  });
});

describe('Rating', () => {
  const stars = (container: HTMLElement) =>
    [...container.querySelectorAll('[data-fill]')].map((star) => star.getAttribute('data-fill'));

  it('draws half stars', () => {
    const { container } = render(<Rating value={2.5} readOnly max={4} />);
    expect(stars(container)).toEqual(['full', 'full', 'half', 'empty']);
  });

  const clickAt = (star: Element, clientX: number) => {
    vi.spyOn(star, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 0, 20, 20));
    fireEvent.click(star, { clientX });
  };

  it('sets half stars by clicking the first half of a star, with precision 0.5', () => {
    const onChange = vi.fn();
    const { container } = render(<Rating value={0} onChange={onChange} precision={0.5} />);
    const third = container.querySelectorAll('button')[2]!;
    clickAt(third, 105);
    clickAt(third, 115);
    expect(onChange.mock.calls).toEqual([[2.5], [3]]);
  });

  it('swaps the halves in right-to-left text', () => {
    const onChange = vi.fn();
    const { container } = render(
      <div dir="rtl">
        <Rating value={0} onChange={onChange} precision={0.5} />
      </div>,
    );
    clickAt(container.querySelectorAll('button')[2]!, 115);
    expect(onChange).toHaveBeenCalledWith(2.5);
  });

  it('sets whole stars by default', () => {
    const onChange = vi.fn();
    const { container } = render(<Rating value={0} onChange={onChange} />);
    clickAt(container.querySelectorAll('button')[2]!, 105);
    expect(onChange).toHaveBeenCalledWith(3);
  });
});

describe('TagInput', () => {
  function Tags(props: {
    maxTags?: number;
    delimiter?: RegExp;
    validate?: (tag: string) => string | null;
  }) {
    const [tags, setTags] = useState(['x']);
    return (
      <>
        <TagInput value={tags} onChange={setTags} aria-label="Tags" {...props} />
        <output>{tags.join('|')}</output>
      </>
    );
  }
  const paste = async (text: string) => {
    await userEvent.click(screen.getByLabelText('Tags'));
    await userEvent.paste(text);
  };

  it('splits pasted text into tags, without duplicates', async () => {
    render(<Tags />);
    await paste('a, b,x,,a;c');
    expect(screen.getByRole('status')).toHaveTextContent('x|a|b|c');
    expect(screen.getByLabelText('Tags')).toHaveValue('');
  });

  it('splits pasted lines, which a text field would join', async () => {
    render(<Tags />);
    await paste('a\r\nb\nc');
    expect(screen.getByRole('status')).toHaveTextContent('x|a|b|c');
  });

  it('keeps what does not fit or is not valid in the field', async () => {
    render(<Tags maxTags={3} validate={(tag) => (tag === 'bad' ? 'Not allowed' : null)} />);
    await paste('a,bad,b,c');
    expect(screen.getByRole('status')).toHaveTextContent('x|a|b');
    expect(screen.getByText('Not allowed')).toBeInTheDocument();
    expect(screen.getByLabelText('Tags')).toHaveValue('bad,c');
  });

  it('accepts a global pattern with a group', async () => {
    render(<Tags delimiter={/( )/g} />);
    await paste('a b c');
    expect(screen.getByRole('status')).toHaveTextContent('x|a|b|c');
  });
});

describe('RowActions', () => {
  const icon = <svg />;

  it('renders an action with an href as a link', () => {
    render(<RowActions actions={[{ label: 'Open', icon, href: '/orders/1' }]} />);
    expect(screen.getByRole('link', { name: 'Open' })).toHaveAttribute('href', '/orders/1');
  });

  it('renders a disabled link as a disabled button', () => {
    render(<RowActions actions={[{ label: 'Open', icon, href: '/orders/1', disabled: true }]} />);
    expect(screen.getByRole('button', { name: 'Open' })).toBeDisabled();
    expect(screen.queryByRole('link')).toBeNull();
  });
});

describe('ResizablePanels', () => {
  const app = (
    <ResizablePanels direction="horizontal" autoSaveId="editor">
      <Panel defaultSize="30%">Sidebar</Panel>
      <PanelHandle />
      <Panel>Editor</Panel>
    </ResizablePanels>
  );
  const sidebar = (container: HTMLElement) =>
    Number(container.querySelector<HTMLElement>('[data-panel]')!.style.flexGrow);
  /** jsdom has no layout, and the library waits for a size. */
  const withLayout = () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(500);
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  };
  const grow = () => fireEvent.keyDown(screen.getByRole('separator'), { key: 'ArrowRight' });

  it('restores the sizes the user chose, also when generated ids have changed', () => {
    withLayout();
    const first = render(app);
    expect(sidebar(first.container)).toBe(30);
    grow();
    const chosen = sidebar(first.container);
    expect(chosen).toBeGreaterThan(30);
    first.unmount();

    expect(sidebar(render(app).container)).toBe(chosen);
  });

  it('does not save without an autoSaveId', () => {
    withLayout();
    render(
      <ResizablePanels direction="horizontal">
        <Panel>One</Panel>
        <PanelHandle />
        <Panel>Two</Panel>
      </ResizablePanels>,
    );
    grow();
    expect(localStorage).toHaveLength(0);
  });

  it.each(['nonsense', '{}', '[30]', '["a","b"]', '[-1,101]', '[0,0]'])(
    'ignores saved sizes it cannot use: %s',
    (saved) => {
      withLayout();
      localStorage.setItem('officina.panels.editor.2', saved);
      expect(sidebar(render(app).container)).toBe(30);
    },
  );

  it('works when storage is blocked', () => {
    withLayout();
    vi.stubGlobal('localStorage', {
      get getItem(): never {
        throw new DOMException('Blocked', 'SecurityError');
      },
      get setItem(): never {
        throw new DOMException('Blocked', 'SecurityError');
      },
      clear: () => {},
    });
    const { container } = render(app);
    grow();
    expect(sidebar(container)).toBeGreaterThan(30);
  });

  it('hydrates without a mismatch when sizes are saved', () => {
    const empty = renderToString(app);
    localStorage.setItem('officina.panels.editor.2', '[60,40]');
    expect(renderToString(app)).toBe(empty);

    withLayout();
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const container = document.createElement('div');
    container.innerHTML = empty;
    document.body.append(container);
    render(app, { container, hydrate: true });
    expect(error).not.toHaveBeenCalled();
    expect(sidebar(container)).toBe(60);
  });
});

describe('built-in text in another language', () => {
  const german = (children: React.ReactNode) =>
    render(
      <OfficinaProvider messages={de} locale="de-DE" dateLocale={germanDates}>
        {children}
      </OfficinaProvider>,
    );

  it('NotificationCenter', async () => {
    const ago = (seconds: number) => new Date(Date.now() - seconds * 1000);
    const { unmount } = german(
      <NotificationCenter
        notifications={[
          { id: '1', title: 'A', unread: true, timestamp: ago(5) },
          { id: '2', title: 'B', timestamp: ago(130) },
          { id: '3', title: 'C', timestamp: ago(7300) },
          { id: '4', title: 'D', timestamp: ago(90_000) },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Benachrichtigungen, 1 ungelesen' }));
    for (const text of ['gerade eben', 'vor 2 Min.', 'vor 2 Std.', 'vor 1 Tag'])
      expect(screen.getByText(text)).toBeInTheDocument();
    unmount();

    german(<NotificationCenter notifications={[]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Benachrichtigungen' }));
    expect(screen.getByText('Alles gelesen')).toBeInTheDocument();
  });

  it('Wizard', async () => {
    german(
      <Wizard
        steps={[
          { id: 'a', label: 'A', content: 'A', onNext: () => new Promise<boolean>(() => {}) },
          { id: 'b', label: 'B', content: 'B' },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));
    expect(screen.getByRole('button', { name: 'Bitte warten …' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('InfiniteScroll', () => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
    german(
      <InfiniteScroll hasMore isLoading onLoadMore={() => {}}>
        Items
      </InfiniteScroll>,
    );
    expect(screen.getByText('Wird geladen …')).toBeInTheDocument();
  });

  it('GanttChart', () => {
    german(
      <GanttChart
        items={[{ id: '1', label: 'A', start: new Date(2026, 2, 2), end: new Date(2026, 2, 4) }]}
      />,
    );
    expect(screen.getByText(/^März 2 - 3 Tage$|^2\. März - 3 Tage$/)).toBeInTheDocument();
  });

  it('CountdownTimer', () => {
    vi.spyOn(Date, 'now').mockReturnValue(0);
    german(<CountdownTimer target={new Date(93_784_000)} />);
    expect(screen.getByText('1 T. 2 Std. 3 Min. 4 Sek.')).toBeInTheDocument();
  });
});
