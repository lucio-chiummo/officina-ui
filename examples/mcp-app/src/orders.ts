import { z } from 'zod';

/** What the tools answer, and what the app shows. The server and the app share it. */
export const ordersSchema = z.object({
  orders: z.array(
    z.object({
      id: z.string(),
      customer: z.string(),
      amount: z.number(),
      currency: z.string(),
      status: z.enum(['paid', 'refunded']),
    }),
  ),
});

export type Order = z.infer<typeof ordersSchema>['orders'][number];
