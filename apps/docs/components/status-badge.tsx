import { Badge } from '@officina/ui/badge';

import type { Status } from '@/lib/status';

const VARIANT = { stable: 'success', beta: 'info', experimental: 'warning' } as const;

export function StatusBadge({ status }: { status: Status }) {
  return (
    <Badge variant={VARIANT[status]} className="capitalize">
      {status}
    </Badge>
  );
}
