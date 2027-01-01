import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from '@modelcontextprotocol/ext-apps/server';
import {
  hostHeaderValidation,
  localhostOriginValidation,
  toNodeHandler,
} from '@modelcontextprotocol/node';
import {
  createMcpHandler,
  localhostAllowedHostnames,
  McpServer,
} from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { z } from 'zod';

import { ordersSchema, type Order } from './src/orders';

// Example data, the same for everyone. Yours comes from your API, for the signed-in user.
const orders: Order[] = [
  { id: '1042', customer: 'Ada Lovelace', amount: 42, currency: 'EUR', status: 'paid' },
  { id: '1043', customer: 'Grace Hopper', amount: 129.5, currency: 'EUR', status: 'paid' },
  { id: '1044', customer: 'Alan Turing', amount: 18, currency: 'EUR', status: 'refunded' },
];

const APP_URI = 'ui://orders/app.html';

const answer = (text: string) => ({
  content: [{ type: 'text' as const, text }], // For the model, and for hosts without apps.
  structuredContent: { orders }, // For the app.
});

function createOrdersServer() {
  const server = new McpServer({ name: 'orders', version: '1.0.0' });

  registerAppTool(
    server,
    'show_orders',
    {
      title: 'Show orders',
      description: 'Shows the latest orders. The user can refund them there.',
      inputSchema: z.object({}),
      outputSchema: ordersSchema,
      annotations: { readOnlyHint: true },
      _meta: { ui: { resourceUri: APP_URI } },
    },
    () =>
      answer(
        orders
          .map((o) => `#${o.id} ${o.customer}: ${o.amount} ${o.currency}, ${o.status}`)
          .join('\n'),
      ),
  );

  registerAppTool(
    server,
    'refund_order',
    {
      title: 'Refund order',
      description: 'Refunds an order in full.',
      inputSchema: z.object({ id: z.string() }),
      outputSchema: ordersSchema,
      annotations: { destructiveHint: true, idempotentHint: true },
      // Hosts do not offer this tool to the model: only a click in the app refunds.
      // That depends on the host, so your API must still check what the user may do.
      _meta: { ui: { resourceUri: APP_URI, visibility: ['app'] } },
    },
    ({ id }) => {
      const order = orders.find((one) => one.id === id);
      if (!order) return { isError: true, content: [{ type: 'text', text: `No order ${id}.` }] };
      order.status = 'refunded';
      return answer(`Refunded order #${id}.`);
    },
  );

  registerAppResource(server, 'Orders', APP_URI, {}, async () => ({
    contents: [
      {
        uri: APP_URI,
        mimeType: RESOURCE_MIME_TYPE,
        text: await readFile(new URL('dist/index.html', import.meta.url), 'utf8'),
      },
    ],
  }));

  return server;
}

if (process.argv.includes('--stdio')) {
  serveStdio(createOrdersServer);
} else {
  const port = Number(process.env['PORT'] ?? 3001);
  // Behind a tunnel or a proxy, set ALLOWED_HOST to its host name.
  const publicHost = process.env['ALLOWED_HOST'];
  const hosts = [...localhostAllowedHostnames(), ...(publicHost ? [publicHost] : [])];
  // Without these checks, any website the user opens could call a server on their machine.
  const isHostAllowed = hostHeaderValidation(hosts);
  const isOriginAllowed = localhostOriginValidation();
  const handle = toNodeHandler(createMcpHandler(createOrdersServer));

  createServer((request, response) => {
    if (request.url?.split('?')[0] !== '/mcp') {
      response.writeHead(404).end();
    } else if (isHostAllowed(request, response) && isOriginAllowed(request, response)) {
      void handle(request, response);
    }
  }).listen(port, '127.0.0.1', () =>
    process.stdout.write(`MCP server on http://localhost:${port}/mcp\n`),
  );
}
