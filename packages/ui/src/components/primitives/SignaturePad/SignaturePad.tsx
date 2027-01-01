import { useMessages } from '@lib/i18n/context';
import { commonText, signaturePadText } from '@lib/i18n/messages';
import { useRef, useState, type PointerEvent } from 'react';

import { Button } from '../Button';
import { Input } from '../Form';

export type SignaturePadProps = {
  /** Called with a PNG data URL whenever the signature changes. */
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
    if (canvasRef.current) onChange(canvasRef.current.toDataURL('image/png'));
  };

  const write = (next: string) => {
    setName(next);
    erase();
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
    isDrawing.current = false;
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
          if (name) {
            setName('');
            erase();
          }
          isDrawing.current = true;
          const ctx = canvasRef.current?.getContext('2d');
          ctx?.beginPath();
          ctx?.moveTo(...pointOf(event));
        }}
        onPointerMove={(event) => {
          const ctx = canvasRef.current?.getContext('2d');
          if (!ctx || !isDrawing.current) return;
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          ctx.strokeStyle = 'currentColor';
          ctx.lineTo(...pointOf(event));
          ctx.stroke();
          report();
        }}
        onPointerUp={stop}
        onPointerLeave={stop}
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
            report();
          }}
        >
          {clearLabel}
        </Button>
      </div>
    </div>
  );
}
