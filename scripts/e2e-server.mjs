import { fileURLToPath } from 'node:url';
import { createApplication } from '../apps/api/dist/server.js';

const app = createApplication({
  dataDirectory: ':memory:',
  port: 18902,
  webDirectory: fileURLToPath(new URL('../apps/web/dist', import.meta.url)),
});
app.server.listen(18902, '127.0.0.1');
process.once('SIGTERM', () => void app.close().then(() => process.exit(0)));
