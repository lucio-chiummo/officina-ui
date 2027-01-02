import { useMessages } from '@lib/i18n/context';
import { barcodeText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { useMemo } from 'react';

import { encodeCode128 } from './code128';

export interface BarcodeProps {
  /**
   * Text to encode as Code 128: letters without accents, digits, spaces and ASCII punctuation.
   * With any other character only the text is shown, without bars.
   */
  value: string;
  /** Bar height in pixels. */
  height?: number;
  /** Width of the thinnest bar in pixels. Use whole numbers, for sharp edges. Defaults to 2. */
  barWidth?: number;
  className?: string;
}

export function Barcode({ value, height = 72, barWidth = 2, className }: BarcodeProps) {
  const t = useMessages('barcode', barcodeText);
  const code = useMemo(() => encodeCode128(value), [value]);
  return (
    <div
      className={cn(
        // Always black on white, in every theme: scanners need dark bars on a light quiet zone.
        'oui:inline-flex oui:max-w-full oui:flex-col oui:items-center oui:gap-2 oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-white oui:p-3 oui:forced-color-adjust-none',
        className,
      )}
    >
      {code ? (
        <svg
          role="img"
          aria-label={t.label(value)}
          height={height}
          width={code.width * barWidth}
          viewBox={`0 0 ${code.width} 1`}
          // In a narrow place the bars get thinner together, and stay readable.
          preserveAspectRatio="none"
          shapeRendering="crispEdges"
          className="oui:max-w-full"
        >
          {code.bars.map((bar) => (
            <rect key={bar.x} x={bar.x} y={0} width={bar.width} height={1} fill="black" />
          ))}
        </svg>
      ) : null}
      <span className="oui:max-w-full oui:font-mono oui:text-xs oui:break-words oui:text-black">
        {value}
      </span>
    </div>
  );
}
