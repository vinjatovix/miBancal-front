import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { build } from 'vite';

import { catalogStubResponse } from './catalogStub.ts';

const HOST = '127.0.0.1';

const server = createServer((request, response) => {
  const { status, body } = catalogStubResponse(
    new URL(request.url ?? '/', `http://${HOST}`)
  );
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(body));
});

await new Promise<void>((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, HOST, resolve);
});

try {
  const { port } = server.address() as AddressInfo;
  process.env.SITE_ENV = 'production';
  process.env.VITE_API_URL = `http://${HOST}:${port}`;
  await build();
} finally {
  server.closeAllConnections();
  server.close();
}
