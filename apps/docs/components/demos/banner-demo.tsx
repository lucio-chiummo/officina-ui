'use client';

import { Banner } from '@officina/ui';
import { useState } from 'react';

export function BannerDemo() {
  const [isShown, setIsShown] = useState(true);
  return (
    <div className="flex w-full flex-col gap-3">
      <Banner tone="info" title="New workspace features">
        Boards, automations, and saved views are now available to everyone.
      </Banner>
      {isShown ? (
        <Banner tone="warning" title="Scheduled maintenance" onDismiss={() => setIsShown(false)}>
          We&apos;ll be offline Sunday 02:00–03:00 UTC.
        </Banner>
      ) : null}
    </div>
  );
}
