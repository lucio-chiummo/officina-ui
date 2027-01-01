import { useCopyToClipboard } from '@hooks/useCopyToClipboard';
import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { Check, Copy } from 'lucide-react';
import { forwardRef } from 'react';

import { Button, type ButtonProps } from '../Button';
import { toast } from '../Toast';

export type CopyButtonProps = Omit<ButtonProps, 'onClick'> & {
  /** String written to the clipboard on click. */
  value: string;
  /** Label shown briefly after a successful copy. */
  copiedLabel?: string;
  /** Default button label. */
  copyLabel?: string;
};

export const CopyButton = forwardRef<HTMLButtonElement, CopyButtonProps>(function CopyButton(
  { value, copiedLabel: copiedLabelProp, copyLabel: copyLabelProp, children, ...props },
  ref,
) {
  const t = useMessages('common', commonText);
  const copiedLabel = copiedLabelProp ?? t.copied;
  const copyLabel = copyLabelProp ?? t.copy;
  const { copied, copy } = useCopyToClipboard(1500);
  return (
    <Button
      variant="secondary"
      size="sm"
      {...props}
      ref={ref}
      onClick={() => {
        void copy(value).then((ok) => {
          if (!ok) toast.error(t.copyFailed);
        });
      }}
    >
      {copied ? <Check className="oui:size-3.5" /> : <Copy className="oui:size-3.5" />}
      {children ?? (copied ? copiedLabel : copyLabel)}
    </Button>
  );
});
