import { useMessages } from '@lib/i18n/context';
import { qrCodeText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { QRCodeSVG } from 'qrcode.react';
import { type ComponentPropsWithoutRef, forwardRef } from 'react';

export type QRCodeProps = ComponentPropsWithoutRef<'div'> & {
  /**
   * Data encoded into the QR code: up to 2,953 bytes. A note takes the place of the code when it is
   * longer.
   */
  value: string;
  /** Width and height of the code in pixels. */
  size?: number;
  /** Accessible label describing the code. */
  label?: string;
};

/** What the largest code holds, by the kind of characters. */
function fits(value: string): boolean {
  if (/^\d*$/.test(value)) return value.length <= 7089;
  if (/^[0-9A-Z $%*+\-./:]*$/.test(value)) return value.length <= 4296;
  return new TextEncoder().encode(value).length <= 2953;
}

export const QRCode = forwardRef<HTMLDivElement, QRCodeProps>(function QRCode(
  { value, size = 160, label, className, ...props },
  ref,
) {
  const t = useMessages('qrCode', qrCodeText);
  return (
    <div
      ref={ref}
      {...props}
      className={cn(
        'oui:inline-flex oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-3',
        className,
      )}
    >
      {fits(value) ? (
        // Scanners need a light margin of four modules, also on a dark page.
        <QRCodeSVG
          value={value}
          size={size}
          marginSize={4}
          role="img"
          aria-label={label ?? t.label}
        />
      ) : (
        <p
          className="oui:grid oui:place-items-center oui:text-center oui:text-sm oui:text-[var(--color-fg-muted)]"
          style={{ width: size, height: size }}
        >
          {t.tooLong}
        </p>
      )}
    </div>
  );
});
