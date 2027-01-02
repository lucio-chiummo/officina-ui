import { Button } from '@officina/ui/button';
import { Combobox, type ComboboxOption } from '@officina/ui/combobox';
import { cn, useMessages, commonText, savedViewsText } from '@officina/ui/internal';
import { toast } from '@officina/ui/toast';
import { Copy, Pin, Save } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { SavedView } from '../filters-core';

import { useOptionalFiltersContext } from './FiltersContext';

export type { SavedView } from '../filters-core';

export type SavedViewsStorage = {
  /** The stored views. People can save a view once it has answered. */
  load: () => Promise<SavedView[]>;
  /** Replaces the stored views with these. */
  save: (views: SavedView[]) => Promise<void>;
};

export type LegacySavedView = { id: string; label: string; filters: unknown };

type ContextSavedViewsProps = {
  /** Query-string key the active view serializes filters into. */
  urlKey: string;
  /** Storage adapter for persisting saved views. Defaults to localStorage. */
  storage?: SavedViewsStorage;
  /** Label for the save-view action. */
  saveLabel?: string;
  /** Label for the update-current-view action. */
  updateLabel?: string;
  /** Label for the share-view action. */
  shareLabel?: string;
  /** Called with a shareable URL when the user shares a view. */
  onShare?: (url: string) => void;
  /** Extra classes for the container. */
  className?: string;
};

type LegacySavedViewsProps = {
  /** Storage key used to persist views (legacy controlled mode). */
  storageKey: string;
  /** Id of the active saved view, or null (controlled). */
  value: string | null;
  /** Called with the selected view (or null when cleared). */
  onChange: (view: LegacySavedView | null) => void;
  /** Current filter state captured when saving a new view. */
  currentFilters: unknown;
  /** Label for the save-view action. */
  saveLabel?: string;
  /** Placeholder for the view selector. */
  placeholder?: string;
};

export type SavedViewsProps = ContextSavedViewsProps | LegacySavedViewsProps;

const createId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const stableStringify = (value: unknown) => JSON.stringify(value);

const storageKeyFor = (urlKey: string) => `officina.filters.views.${urlKey}`;

const readViews = <T,>(key: string): T[] => {
  if (typeof window === 'undefined') return [];
  try {
    // Reading it fails too when the browser blocks storage.
    const views: unknown = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    return Array.isArray(views) ? (views as T[]) : [];
  } catch {
    return [];
  }
};

const writeViews = (key: string, views: unknown[]) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(views));
  } catch {
    // Blocked or full: the views last until the page closes.
  }
};

const shareUrl = (urlKey: string, encodedUrl: string): string => {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  if (encodedUrl) url.searchParams.set(urlKey, encodedUrl);
  else url.searchParams.delete(urlKey);
  return url.toString();
};

function LegacySavedViews({
  storageKey,
  value,
  onChange,
  currentFilters,
  saveLabel: saveLabelProp,
  placeholder,
}: LegacySavedViewsProps) {
  const t = useMessages('savedViews', savedViewsText);
  const saveLabel = saveLabelProp ?? t.save;
  const [views, setViews] = useState<LegacySavedView[]>([]);

  const encodeFilters = (filters: unknown) => {
    try {
      return btoa(encodeURIComponent(JSON.stringify(filters)));
    } catch {
      return '';
    }
  };
  useEffect(() => {
    setViews(readViews<LegacySavedView>(storageKey));
  }, [storageKey]);
  const persist = (next: LegacySavedView[]) => {
    setViews(next);
    writeViews(storageKey, next);
  };
  const options = useMemo<ComboboxOption<string>[]>(
    () => views.map((view) => ({ value: view.id, label: view.label })),
    [views],
  );
  return (
    <div className="oui:flex oui:min-w-0 oui:items-center oui:gap-2">
      <Combobox
        className="oui:min-w-48 oui:flex-1"
        options={options}
        value={value}
        onChange={(id) => onChange(views.find((view) => view.id === id) ?? null)}
        {...(placeholder ? { placeholder } : {})}
        aria-label={t.label}
      />
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          const id = createId();
          const existing = views.find(
            (view) => JSON.stringify(view.filters) === JSON.stringify(currentFilters),
          );
          if (existing) {
            onChange(existing);
            return;
          }
          const next = [
            ...views,
            { id, label: `${saveLabel} ${views.length + 1}`, filters: currentFilters },
          ];
          persist(next);
          const params = new URLSearchParams(window.location.search);
          params.set('view', id);
          const encoded = encodeFilters(currentFilters);
          if (encoded) params.set('filters', encoded);
          window.history.replaceState(
            window.history.state,
            '',
            `${window.location.pathname}?${params.toString()}${window.location.hash}`,
          );
        }}
      >
        <Save className="oui:size-4" />
        {saveLabel}
      </Button>
    </div>
  );
}

function ContextSavedViews({
  urlKey,
  storage,
  saveLabel: saveLabelProp,
  updateLabel: updateLabelProp,
  shareLabel: shareLabelProp,
  onShare,
  className,
}: ContextSavedViewsProps) {
  const t = useMessages('savedViews', savedViewsText);
  const common = useMessages('common', commonText);
  const saveLabel = saveLabelProp ?? t.saveAs;
  const updateLabel = updateLabelProp ?? t.update;
  const shareLabel = shareLabelProp ?? t.share;
  const filters = useOptionalFiltersContext();
  const [views, setViews] = useState<SavedView[]>([]);
  /** Saving before that would replace the stored views, which are not known yet. */
  const [isLoaded, setIsLoaded] = useState(false);
  const latestText = useRef(t);
  latestText.current = t;
  const [activeViewId, setActiveViewId] = useState<string | null>(null);

  if (!filters) {
    throw new Error('SavedViews with urlKey must be used within FiltersProvider');
  }

  useEffect(() => {
    let alive = true;
    const load = storage
      ? storage.load()
      : Promise.resolve(readViews<SavedView>(storageKeyFor(urlKey)));
    load.then(
      (next) => {
        if (!alive) return;
        setViews(next);
        setIsLoaded(true);
      },
      () => {
        if (alive) toast.error(latestText.current.loadFailed);
      },
    );
    return () => {
      alive = false;
    };
  }, [storage, urlKey]);

  const persist = (next: SavedView[]) => {
    setViews(next);
    if (storage) storage.save(next).catch(() => toast.error(t.saveFailed));
    else writeViews(storageKeyFor(urlKey), next);
  };

  const activeView = views.find((view) => view.id === activeViewId) ?? null;
  const dirty =
    activeView !== null && stableStringify(activeView.state) !== stableStringify(filters.state);
  const pinnedViews = views.filter((view) => view.pinned);

  const saveAs = () => {
    const fallbackName = t.defaultName(views.length + 1);
    const name =
      typeof window === 'undefined'
        ? fallbackName
        : (window.prompt(t.saveAsPrompt, fallbackName)?.trim() ?? '');
    if (!name) return;
    const nextView: SavedView = {
      id: createId(),
      name,
      state: filters.state,
      pinned: true,
      createdAt: new Date().toISOString(),
    };
    persist([...views, nextView]);
    setActiveViewId(nextView.id);
  };

  const updateActive = () => {
    if (!activeView) return;
    persist(
      views.map((view) => (view.id === activeView.id ? { ...view, state: filters.state } : view)),
    );
  };

  const togglePin = () => {
    if (!activeView) return;
    persist(
      views.map((view) => (view.id === activeView.id ? { ...view, pinned: !view.pinned } : view)),
    );
  };

  const share = () => {
    const next = shareUrl(urlKey, filters.encodedUrl);
    if (next) onShare?.(next);
    const clipboard = typeof window === 'undefined' ? undefined : window.navigator.clipboard;
    if (!next || !clipboard?.writeText) return;
    clipboard.writeText(next).catch(() => toast.error(common.copyFailed));
  };

  const options = views.map<ComboboxOption<string>>((view) => ({
    value: view.id,
    label: view.name,
  }));

  return (
    <div className={cn('oui:space-y-2', className)}>
      {pinnedViews.length > 0 ? (
        <div role="group" aria-label={t.pinned} className="oui:flex oui:flex-wrap oui:gap-1.5">
          {pinnedViews.map((view) => (
            <button
              key={view.id}
              type="button"
              aria-pressed={view.id === activeViewId}
              onClick={() => {
                filters.setState(view.state);
                setActiveViewId(view.id);
              }}
              className={cn(
                'oui:h-8 oui:rounded-md oui:border oui:px-3 oui:text-xs oui:font-semibold oui:transition-colors',
                view.id === activeViewId
                  ? 'oui:border-[var(--color-accent)] oui:bg-[var(--color-accent-muted)] oui:text-[var(--color-accent-fg)]'
                  : 'oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:text-[var(--color-fg-muted)] oui:hover:bg-[var(--color-bg-muted)] oui:hover:text-[var(--color-fg-base)]',
              )}
            >
              {view.name}
            </button>
          ))}
        </div>
      ) : null}

      <div className="oui:flex oui:min-w-0 oui:flex-wrap oui:items-center oui:gap-2">
        <Combobox
          className="oui:min-w-48 oui:flex-1"
          options={options}
          value={activeViewId}
          onChange={(id) => {
            const view = views.find((item) => item.id === id);
            if (!view) {
              setActiveViewId(null);
              return;
            }
            filters.setState(view.state);
            setActiveViewId(view.id);
          }}
          placeholder={t.label}
          aria-label={t.label}
        />
        <Button variant="secondary" size="sm" onClick={saveAs} disabled={!isLoaded}>
          <Save className="oui:size-4" />
          {saveLabel}
        </Button>
        {activeView ? (
          <Button variant={dirty ? 'soft' : 'ghost'} size="sm" onClick={updateActive}>
            {updateLabel}
          </Button>
        ) : null}
        {activeView ? (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={activeView.pinned ? t.unpin : t.pin}
            onClick={togglePin}
          >
            <Pin className="oui:size-4" />
          </Button>
        ) : null}
        <Button variant="ghost" size="sm" onClick={share}>
          <Copy className="oui:size-4" />
          {shareLabel}
        </Button>
      </div>
    </div>
  );
}

export function SavedViews(props: SavedViewsProps) {
  if ('urlKey' in props) return <ContextSavedViews {...props} />;
  return <LegacySavedViews {...props} />;
}
