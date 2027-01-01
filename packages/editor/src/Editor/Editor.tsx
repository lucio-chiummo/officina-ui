import { Button } from '@officina/ui/form';
import { cn, useMessages, useOfficina, editorText } from '@officina/ui/internal';
/**
 * Editor — TipTap rich-text wrapper. Bold/italic/lists/headings.
 * Why: PLAN-MINIMAL §1.6.
 */
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect } from 'react';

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
  const editor = useEditor({
    // Tiptap inserts a <style> tag: a strict content security policy needs its nonce.
    ...(nonce ? { injectNonce: nonce } : {}),
    extensions: [StarterKit.configure({ link: { openOnClick: false, autolink: true } })],
    content: value,
    editorProps: {
      attributes: {
        'aria-label': t.label,
        class:
          'oui:richtext oui:richtext-sm oui:dark:richtext-invert oui:max-w-none oui:min-h-32 oui:px-3 oui:py-2 oui:focus:outline-none',
      },
    },
    onUpdate: ({ editor: ed }) => onChange(ed.getHTML()),
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [editor, value]);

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
          variant={editor.isActive('bold') ? 'primary' : 'ghost'}
          onClick={() => editor.chain().focus().toggleBold().run()}
          aria-label={t.bold}
        >
          B
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor.isActive('italic') ? 'primary' : 'ghost'}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          aria-label={t.italic}
        >
          I
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor.isActive('heading', { level: 2 }) ? 'primary' : 'ghost'}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          H2
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor.isActive('bulletList') ? 'primary' : 'ghost'}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          aria-label={t.bulletList}
        >
          • List
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor.isActive('orderedList') ? 'primary' : 'ghost'}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          aria-label={t.numberedList}
        >
          1. List
        </Button>
        <Button
          type="button"
          size="sm"
          variant={editor.isActive('blockquote') ? 'primary' : 'ghost'}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          {t.quote}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => {
            const url = window.prompt(t.linkPrompt) ?? '';
            if (!url) return;
            editor.chain().focus().setLink({ href: url }).run();
          }}
        >
          {t.link}
        </Button>
      </div>
      <EditorContent editor={editor} placeholder={placeholder} />
    </div>
  );
}
