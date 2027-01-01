import { useMessages } from '@lib/i18n/context';
import { commonText, signaturePadText } from '@lib/i18n/messages';
import { useRef, useState, type PointerEvent } from 'react';

import { Button } from '../Button';
import { Input } from '../Form';

export type SignaturePadProps = {
  /**
   * Called after each stroke with a PNG data URL: dark ink on a transparent background, in every
   * theme. Called with an empty string when the signature is cleared.
   */
  onChange: (dataUrl: string) => void;
  /** Label for the clear button. */
  clearLabel?: string;
  /** Accessible name of the drawing area. */
  'aria-label'?: string;
};

export function SignaturePad({
  onChange,
  clearLabel: clearLabelProp,
  'aria-label': ariaLabel,
}: SignaturePadProps) {
  const common = useMessages('common', commonText);
  const t = useMessages('signaturePad', signaturePadText);
  const clearLabel = clearLabelProp ?? common.clear;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const [name, setName] = useState('');

  /** Where the pointer is in the picture, which can be shown larger or smaller than it is. */
  const pointOf = (event: PointerEvent<HTMLCanvasElement>) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    return [
      ((event.clientX - left) * event.currentTarget.width) / width,
      ((event.clientY - top) * event.currentTarget.height) / height,
    ] as const;
  };

  const erase = () => {
    const canvas = canvasRef.current;
    canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
  };
  const report = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // The ink on the screen is light in the dark theme, and would be lost on white paper.
    const picture = document.createElement('canvas');
    picture.width = canvas.width;
    picture.height = canvas.height;
    const ctx = picture.getContext('2d');
    if (ctx) {
      ctx.drawImage(canvas, 0, 0);
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = 'black';
      ctx.fillRect(0, 0, picture.width, picture.height);
    }
    onChange(picture.toDataURL('image/png'));
  };

  const write = (next: string) => {
    setName(next);
    erase();
    if (!next.trim()) {
      onChange('');
      return;
    }
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.fillStyle = 'currentColor';
      ctx.font = 'italic 56px cursive';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(next, canvas.width / 2, canvas.height / 2, canvas.width - 40);
    }
    report();
  };

  const stop = () => {
    if (!isDrawing.current) return;
    isDrawing.current = false;
    report();
  };

  return (
    <div className="oui:space-y-2">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={ariaLabel ?? (name ? t.labelOf(name) : t.label)}
        width={640}
        height={180}
        className="oui:h-44 oui:w-full oui:touch-none oui:rounded-[var(--radius-lg)] oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:text-[var(--color-fg-base)]"
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary) return;
          // The stroke goes on when the pointer leaves the area and comes back.
          event.currentTarget.setPointerCapture(event.pointerId);
          if (name) {
            setName('');
            erase();
          }
          isDrawing.current = true;
          const ctx = canvasRef.current?.getContext('2d');
          if (!ctx) return;
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.strokeStyle = 'currentColor';
          ctx.beginPath();
          ctx.moveTo(...pointOf(event));
          // A tap leaves a dot, as on an "i".
          ctx.lineTo(...pointOf(event));
          ctx.stroke();
        }}
        onPointerMove={(event) => {
          const ctx = canvasRef.current?.getContext('2d');
          if (!ctx || !isDrawing.current || !event.isPrimary) return;
          ctx.lineTo(...pointOf(event));
          ctx.stroke();
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
      />
      <div className="oui:flex oui:items-center oui:gap-2">
        {/* Drawing needs a pointer and a steady hand. A typed name needs neither. */}
        <Input
          value={name}
          onChange={(event) => write(event.target.value)}
          aria-label={t.type}
          placeholder={t.type}
          autoComplete="name"
        />
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setName('');
            erase();
            onChange('');
          }}
        >
          {clearLabel}
        </Button>
      </div>
    </div>
  );
}
