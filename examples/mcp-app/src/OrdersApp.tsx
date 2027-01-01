import type { App, McpUiHostContext } from '@modelcontextprotocol/ext-apps';

import { useApp } from '@modelcontextprotocol/ext-apps/react';
import { Alert } from '@officina/ui/alert';
import { Badge } from '@officina/ui/badge';
import { Button } from '@officina/ui/button';
import { OfficinaProvider } from '@officina/ui/officina-provider';
import { Spinner } from '@officina/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@officina/ui/table';
import { useEffect, useState } from 'react';

import { applyHostTheme } from './host-theme';
import { ordersSchema, type Order } from './orders';

export function OrdersApp() {
  const [orders, setOrders] = useState<Order[]>();
  const [locale, setLocale] = useState<string>();
  const [failed, setFailed] = useState(false);

  const show = (result: { isError?: boolean; structuredContent?: unknown }) => {
    const parsed = ordersSchema.safeParse(result.structuredContent);
    const ok = !result.isError && parsed.success;
    if (ok) setOrders(parsed.data.orders);
    setFailed(!ok);
    return ok;
  };

  const followHost = (context: McpUiHostContext | undefined) => {
    if (!context) return;
    applyHostTheme(context);
    if (context.locale) setLocale(context.locale);
  };

  const { app, error } = useApp({
    appInfo: { name: 'orders', version: '1.0.0' },
    capabilities: {},
    onAppCreated: (created) => {
      // The result of show_orders, which opened the app.
      created.addEventListener('toolresult', show);
      created.addEventListener('toolcancelled', () => setFailed(true));
      // Sends only what changed, such as the theme.
      created.addEventListener('hostcontextchanged', followHost);
    },
  });

  useEffect(() => followHost(app?.getHostContext()), [app]);

  const refund = async (connected: App, order: Order) => {
    try {
      const result = await connected.callServerTool({
        name: 'refund_order',
        arguments: { id: order.id },
      });
      if (!show(result)) return;
    } catch {
      setFailed(true);
      return;
    }
    // So the model knows, without starting a new answer. Not every host supports it.
    await connected
      .updateModelContext({
        content: [{ type: 'text', text: `The user refunded order #${order.id}.` }],
      })
      .catch(() => undefined);
  };

  return (
    <OfficinaProvider {...(locale ? { locale } : {})}>
      <main>
        {(failed || error) && <Alert variant="danger">That did not work. Please try again.</Alert>}
        {app && orders ? (
          <OrdersTable orders={orders} locale={locale} onRefund={(order) => refund(app, order)} />
        ) : (
          !failed && !error && <Spinner />
        )}
      </main>
    </OfficinaProvider>
  );
}

type OrdersTableProps = {
  orders: Order[];
  locale: string | undefined;
  onRefund: (order: Order) => Promise<void>;
};

function OrdersTable({ orders, locale, onRefund }: OrdersTableProps) {
  // Asks in the row. The host makes the frame as high as the app, so a dialog would be cut off.
  const [asking, setAsking] = useState<string>();
  const [busy, setBusy] = useState(false);

  const confirm = async (order: Order) => {
    setBusy(true);
    await onRefund(order);
    setBusy(false);
    setAsking(undefined);
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Order</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead>Amount</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((order) => {
          const amount = new Intl.NumberFormat(locale, {
            style: 'currency',
            currency: order.currency,
          }).format(order.amount);
          return (
            <TableRow key={order.id}>
              <TableCell>#{order.id}</TableCell>
              <TableCell>{order.customer}</TableCell>
              <TableCell>{amount}</TableCell>
              <TableCell>
                {order.status === 'refunded' ? (
                  <Badge variant="success">Refunded</Badge>
                ) : asking === order.id ? (
                  <span className="actions">
                    <Button size="sm" isLoading={busy} onClick={() => void confirm(order)}>
                      Refund {amount}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => setAsking(undefined)}
                    >
                      Cancel
                    </Button>
                  </span>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => setAsking(order.id)}
                  >
                    Refund…
                  </Button>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
