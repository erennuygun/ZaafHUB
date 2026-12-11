import { fileURLToPath } from 'node:url';
import { createApplication } from './server.js';

const port = Number(process.env.ZAAFHUB_PORT ?? 8790);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid API port.');
const allowLan = process.env.ZAAFHUB_ALLOW_LAN === '1';
const app = createApplication({
  port,
  allowLan,
  dataDirectory: process.env.ZAAFHUB_DATA_DIR || fileURLToPath(new URL('../../../.data', import.meta.url)),
  webDirectory: fileURLToPath(new URL('../../web/dist/', import.meta.url)),
});
app.server.listen(port, allowLan ? '0.0.0.0' : '127.0.0.1', () =>
  console.log(`ZaafHUB · http://127.0.0.1:${port}`),
);
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, () => void app.close().then(() => process.exit(0)));
