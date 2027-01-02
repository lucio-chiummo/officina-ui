import { Button } from '@officina/ui/form';
import { cn, useMessages, useOfficina, editorText } from '@officina/ui/internal';
/**
 * Editor — TipTap rich-text wrapper. Bold/italic/lists/headings.
 * Why: PLAN-MINIMAL §1.6.
 */
import { Placeholder } from '@tiptap/extensions';
import {
  createDocument,
  EditorContent,
  useEditor,
  useEditorState,
  type Editor as TiptapEditor,
} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect, useRef } from 'react';

/** People write `example.com`, which a browser takes for a page of this site. */
function toHref(address: string): string {
  if (/^[^\s@:/?#]+@[^\s@:/?#]+\.[^\s@:/?#]+$/.test(address)) return `mailto:${address}`;
  const isDomain = /^([\p{L}\p{N}-]+\.)+\p{L}{2,}(:\d+)?([/?#]|$)/u.test(address);
  return isDomain ? `https://${address}` : address;
}

/** Undo is for what the user did: it must not bring back the document that was here before. */
function forgetHistory({ state, view }: TiptapEditor) {
  // A plugin that is taken out and put back starts again. Its key is not in the types.
  const others = state.plugins.filter(
    (plugin) => !(plugin as unknown as { key: string }).key.startsWith('history$'),
  );
  view.updateState(state.reconfigure({ plugins: others }).reconfigure({ plugins: state.plugins }));
}

type EditorProps = {
  /** Editor content as an HTML string (controlled). */
  value: string;
  /** Called with the updated HTML on every change. */
  onChange: (html: string) => void;
  /** Placeholder shown while the editor is empty. */
  placeholder?: string;
  /** Extra classes for the editor wrapper. */
  className?: string;
};

export function Editor({ value, onChange, placeholder, className }: EditorProps) {
  const t = useMessages('editor', editorText);
  const { nonce } = useOfficina();
  // Tiptap keeps the extensions of the first render, so they read the current text here.
  const placeholderRef = useRef(placeholder);
  const editor = useEditor({
    // Tiptap inserts a <style> tag: a strict content security policy needs its nonce.
    ...(nonce ? { injectNonce: nonce } : {}),
    extensions: [
      StarterKit.configure({ link: { openOnClick: false, autolink: true } }),
      Placeholder.configure({ placeholder: () => placeholderRef.current ?? '' }),
    ],
    content: value,
    editorProps: {
      attributes: {
        'aria-label': t.label,
        ...(placeholder ? { 'aria-placeholder': placeholder } : {}),
        class:
          'oui:richtext oui:richtext-sm oui:dark:richtext-invert oui:max-w-none oui:min-h-32 oui:px-3 oui:py-2 oui:focus:outline-none oui:[&_.is-editor-empty]:before:pointer-events-none oui:[&_.is-editor-empty]:before:float-start oui:[&_.is-editor-empty]:before:h-0 oui:[&_.is-editor-empty]:before:text-[var(--color-fg-subtle)] oui:[&_.is-editor-empty]:before:content-[attr(data-placeholder)]',
      },
    },
    onUpdate: ({ editor: ed }) => onChange(ed.getHTML()),
  });

  useEffect(() => {
    if (!editor || value === editor.getHTML()) return;
    // An app can store the same content in other words, such as without the attributes its
    // sanitizer removes. Setting it again would move the cursor to the end with every key.
    const isSame = (['full', false] as const).some((preserveWhitespace) =>
      createDocument(value, editor.schema, { preserveWhitespace }).eq(editor.state.doc),
    );
    if (isSame) return;
    editor.commands.setContent(value, { emitUpdate: false });
    forgetHistory(editor);
  }, [editor, value]);

  useEffect(() => {
    if (placeholderRef.current === placeholder) return;
    placeholderRef.current = placeholder;
    // An empty change, which draws the placeholder again.
    editor?.view.dispatch(editor.state.tr);
  }, [editor, placeholder]);

  // The editor does not render again when only the cursor moves.
  const active = useEditorState({
    editor,
    selector: ({ editor: ed }) =>
      ed && {
        bold: ed.isActive('bold'),
        italic: ed.isActive('italic'),
        heading: ed.isActive('heading', { level: 2 }),
        bulletList: ed.isActive('bulletList'),
        orderedList: ed.isActive('orderedList'),
        blockquote: ed.isActive('blockquote'),
        link: ed.isActive('link'),
      },
  });

  if (!editor) return null;

  return (
    <div
      className={cn(
        'oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)]',
        className,
      )}
    >
      <div className="oui:flex oui:flex-wrap oui:gap-1 oui:border-b oui:border-[var(--color-border)] oui:p-1">
        <Button
          type="button"
          size="sm"
          variant={active?.bold ? 'primary' : 'ghost'}
          aria-pressed={active?.bold ?? false}
          onClick={() => editor.chain().focus().toggleBold().run()}
          aria-label={t.bold}
        >
          B
        </Button>
        <Button
          type="button"
          size="sm"
          variant={active?.italic ? 'primary' : 'ghost'}
          aria-pressed={active?.italic ?? false}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          aria-label={t.italic}
        >
          I
        </Button>
        <Button
          type="button"
          size="sm"
          variant={active?.heading ? 'primary' : 'ghost'}
          aria-pressed={active?.heading ?? false}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          H2
        </Button>
        <Button
          type="button"
          size="sm"
          variant={active?.bulletList ? 'primary' : 'ghost'}
          aria-pressed={active?.bulletList ?? false}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          aria-label={t.bulletList}
        >
          • {t.list}
        </Button>
        <Button
          type="button"
          size="sm"
          variant={active?.orderedList ? 'primary' : 'ghost'}
          aria-pressed={active?.orderedList ?? false}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          aria-label={t.numberedList}
        >
          1. {t.list}
        </Button>
        <Button
          type="button"
          size="sm"
          variant={active?.blockquote ? 'primary' : 'ghost'}
          aria-pressed={active?.blockquote ?? false}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          {t.quote}
        </Button>
        <Button
          type="button"
          size="sm"
          variant={active?.link ? 'primary' : 'ghost'}
          aria-pressed={active?.link ?? false}
          onClick={() => {
            const { href = '' } = editor.getAttributes('link') as { href?: string };
            const url = window.prompt(t.linkPrompt, href);
            if (url === null) return;
            // The whole link, wherever the cursor is in it. Without an address it is a link no more.
            const chain = editor.chain().focus().extendMarkRange('link');
            const address = url.trim();
            if (!address) {
              chain.unsetLink().run();
              return;
            }
            const link = { href: toHref(address) };
            if (!editor.can().setLink(link)) return;
            if (!editor.state.selection.empty || editor.isActive('link')) {
              chain.setLink(link).run();
              return;
            }
            // Nothing is selected, so the address is the text. What is typed next is not a link.
            const { from } = editor.state.selection;
            const to = from + address.length;
            chain
              .insertContent({ type: 'text', text: address })
              .setTextSelection({ from, to })
              .setLink(link)
              .setTextSelection(to)
              .unsetMark('link')
              .run();
          }}
        >
          {t.link}
        </Button>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
