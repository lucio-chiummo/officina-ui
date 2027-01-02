'use client';

import { Chip } from '@officina/ui';
import { useState } from 'react';

export function ChipTones() {
  const [isShown, setIsShown] = useState(true);
  return (
    <>
      <Chip tone="neutral">Neutral</Chip>
      <Chip tone="info">Info</Chip>
      <Chip tone="success" variant="solid">
        Success
      </Chip>
      <Chip tone="warning" variant="outline">
        Warning
      </Chip>
      {isShown ? (
        <Chip tone="danger" onRemove={() => setIsShown(false)}>
          Removable
        </Chip>
      ) : null}
    </>
  );
}
