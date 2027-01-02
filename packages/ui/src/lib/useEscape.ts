import { useEffect, useRef } from 'react';

/** Dialogs of Headless UI, which closes them itself. Ours have the attribute. */
const libraryDialogs = () => [
  ...document.querySelectorAll('[aria-modal="true"]:not([data-officina-modal])'),
];

type Layer = {
  onEscape: () => void;
  /** The library's dialogs that were open before this layer, and so are below it. */
  below: Element[];
};

/** The open layers, the last one opened at the end. */
const layers: Layer[] = [];

function onKeyDown(event: KeyboardEvent) {
  // Composing text, such as Japanese, uses Escape itself.
  if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
  const layer = layers.at(-1);
  if (!layer) return;
  const focused = document.activeElement;
  const isCovered = libraryDialogs().some(
    (dialog) => dialog.contains(focused) && !layer.below.includes(dialog),
  );
  if (isCovered) return;
  // Headless UI dialogs listen on the window, and must not close as well.
  event.preventDefault();
  event.stopPropagation();
  layer.onEscape();
}

/** Calls `onEscape` when Escape is pressed and no layer was opened on top of this one. */
export function useEscape(open: boolean, onEscape: () => void): void {
  const latest = useRef(onEscape);
  useEffect(() => {
    latest.current = onEscape;
  });
  useEffect(() => {
    if (!open) return undefined;
    const layer: Layer = { onEscape: () => latest.current(), below: libraryDialogs() };
    if (layers.length === 0) document.addEventListener('keydown', onKeyDown);
    layers.push(layer);
    return () => {
      layers.splice(layers.indexOf(layer), 1);
      if (layers.length === 0) document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);
}
