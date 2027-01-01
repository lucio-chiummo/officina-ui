import { useMessages } from '@lib/i18n/context';
import { qrCodeText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { QRCodeSVG } from 'qrcode.react';
import { type ComponentPropsWithoutRef, forwardRef } from 'react';

export type QRCodeProps = ComponentPropsWithoutRef<'div'> & {
  /** Data encoded into the QR code. */
  value: string;
  /** Width and height of the code in pixels. */
  size?: number;
  /** Accessible label describing the code. */
  label?: string;
};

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
      {/* Scanners need a light margin of four modules, also on a dark page. */}
      <QRCodeSVG
        value={value}
        size={size}
        marginSize={4}
        role="img"
        aria-label={label ?? t.label}
      />
    </div>
  );
});
