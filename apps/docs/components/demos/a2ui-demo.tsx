'use client';

import {
  A2UI_CATALOG_ID,
  A2UIRenderer,
  applyA2UIMessage,
  type A2UIActionMessage,
  type A2UISurfaces,
} from '@officina/a2ui';
import { useState } from 'react';

const reason = { '@path': '/return/reason' };
const needsReason = [{ condition: { '@call': 'required', args: { value: reason } } }];

// What an agent sends. Here it is fixed, so the demo works without one.
const START = {
  version: '1.0',
  createSurface: {
    surfaceId: 'return_order',
    catalogId: A2UI_CATALOG_ID,
    dataModel: {
      items: [
        { name: 'Desk lamp', count: '1', price: '€ 40.00' },
        { name: 'Light bulb', count: '2', price: '€ 9.00' },
      ],
      return: { pickup: true },
    },
    components: [
      {
        id: 'root',
        component: 'Card',
        title: 'Return order 1042',
        description: 'Delivered on 3 May. You can return it until 2 June.',
        children: ['content'],
      },
      {
        id: 'content',
        component: 'Stack',
        children: ['items', 'reason', 'note', 'pickup', 'send'],
      },
      {
        id: 'items',
        component: 'Table',
        columns: [
          { key: 'name', label: 'Product' },
          { key: 'count', label: 'Count', align: 'end' },
          { key: 'price', label: 'Price', align: 'end' },
        ],
        rows: { '@path': '/items' },
      },
      {
        id: 'reason',
        component: 'Select',
        label: 'Reason',
        required: true,
        value: reason,
        placeholder: 'Choose a reason',
        options: [
          { value: 'damaged', label: 'It arrived damaged' },
          { value: 'wrong', label: 'It is not what I ordered' },
          { value: 'other', label: 'Something else' },
        ],
        '@checks': needsReason,
      },
      {
        id: 'note',
        component: 'TextArea',
        label: 'Anything we should know?',
        value: { '@path': '/return/note' },
      },
      {
        id: 'pickup',
        component: 'Switch',
        label: 'Pick it up at my address',
        value: { '@path': '/return/pickup' },
      },
      {
        id: 'send',
        component: 'Button',
        text: 'Request return',
        variant: 'primary',
        action: { event: { name: 'request_return', context: { return: { '@path': '/return' } } } },
        '@checks': needsReason,
      },
    ],
  },
};

const ANSWER = {
  version: '1.0',
  updateComponents: {
    surfaceId: 'return_order',
    components: [
      { id: 'content', component: 'Stack', children: ['done', 'steps'] },
      {
        id: 'done',
        component: 'Alert',
        tone: 'success',
        title: 'Return requested',
        text: 'We sent the label to your email address.',
      },
      {
        id: 'steps',
        component: 'Steps',
        current: 1,
        items: [
          { label: 'Return requested' },
          { label: 'Package on its way to us' },
          { label: 'Money back' },
        ],
      },
    ],
  },
};

export function A2UIDemo() {
  const [surfaces, setSurfaces] = useState<A2UISurfaces>(() => applyA2UIMessage({}, START));
  const [sent, setSent] = useState<A2UIActionMessage>();

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <A2UIRenderer
        surfaces={surfaces}
        onSurfacesChange={setSurfaces}
        onAction={(message) => {
          setSent(message);
          setSurfaces((current) => applyA2UIMessage(current, ANSWER));
        }}
      />
      {sent && (
        <p className="text-sm break-words">
          The agent got <code>{JSON.stringify(sent.action.context)}</code>
        </p>
      )}
    </div>
  );
}
