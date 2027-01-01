import { useMessages } from '@lib/i18n/context';
import { barcodeText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';

export interface BarcodeProps {
  /** Value encoded as a barcode. */
  value: string;
  /** Bar height in pixels. */
  height?: number;
  className?: string;
}

export function Barcode({ value, height = 72, className }: BarcodeProps) {
  const t = useMessages('barcode', barcodeText);
  const bits = Array.from(value).flatMap((char) =>
    char.charCodeAt(0).toString(2).padStart(8, '0').split(''),
  );
  const bars: Array<{ x: number }> = [];
  for (let x = 0; x < bits.length; x += 1) {
    if (bits[x] === '1') bars.push({ x: x * 2 });
  }
  return (
    <div
      className={cn(
        // Always black on white, in every theme: scanners need dark bars on a light quiet zone.
        'oui:inline-flex oui:flex-col oui:items-center oui:gap-2 oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-white oui:p-3',
        className,
      )}
    >
      <svg
        role="img"
        aria-label={t.label(value)}
        height={height}
        width={Math.max(bits.length * 2, 120)}
      >
        {bars.map((bar) => (
          <rect
            key={`${value}-${bar.x}`}
            x={bar.x}
            y={0}
            width={1.5}
            height={height}
            fill="black"
          />
        ))}
      </svg>
      <span className="oui:font-mono oui:text-xs oui:text-black">{value}</span>
    </div>
  );
}
