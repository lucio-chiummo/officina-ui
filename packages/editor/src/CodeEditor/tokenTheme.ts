import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import { EditorView, type Extension } from '@uiw/react-codemirror';

/**
 * A CodeMirror theme made of Officina's design tokens. It follows whatever theme
 * the page or a container sets (light, dark, more contrast) without any script,
 * and its colours are the token pairs that check:contrast verifies.
 */
const base = EditorView.theme({
  '&': { backgroundColor: 'var(--color-bg-base)', color: 'var(--color-fg-base)' },
  '.cm-content': { caretColor: 'var(--color-fg-base)' },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--color-fg-base)' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
    backgroundColor: 'var(--color-accent-muted)',
  },
  '.cm-activeLine': { backgroundColor: 'var(--color-bg-subtle)' },
  '.cm-gutters': {
    backgroundColor: 'var(--color-bg-subtle)',
    color: 'var(--color-fg-subtle)',
    borderRight: '1px solid var(--color-border)',
  },
  '.cm-activeLineGutter': {
    backgroundColor: 'var(--color-bg-muted)',
    color: 'var(--color-fg-base)',
  },
  '.cm-placeholder': { color: 'var(--color-fg-subtle)' },
  '.cm-tooltip': {
    backgroundColor: 'var(--color-bg-base)',
    color: 'var(--color-fg-base)',
    border: '1px solid var(--color-border-strong)',
  },
});

const highlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.operatorKeyword, tags.modifier], color: 'var(--color-accent-fg)' },
  { tag: [tags.string, tags.special(tags.string), tags.regexp], color: 'var(--color-success-fg)' },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: 'var(--color-warning-fg)' },
  { tag: [tags.comment, tags.meta], color: 'var(--color-fg-subtle)', fontStyle: 'italic' },
  {
    tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.attributeName],
    color: 'var(--color-info-fg)',
  },
  { tag: [tags.typeName, tags.className, tags.tagName], color: 'var(--color-danger-fg)' },
  { tag: [tags.propertyName, tags.attributeValue], color: 'var(--color-fg-base)' },
  { tag: tags.invalid, color: 'var(--color-danger-fg)', textDecoration: 'underline' },
]);

export const tokenTheme: Extension = [base, syntaxHighlighting(highlight)];
