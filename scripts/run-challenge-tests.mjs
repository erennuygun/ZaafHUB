import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createApplication } from '../apps/api/dist/server.js';

const port = Number(process.env.ZAAFHUB_TEST_PORT ?? 18902);
const app = createApplication({
  dataDirectory: ':memory:',
  port,
  webDirectory: fileURLToPath(new URL('../apps/web/dist', import.meta.url)),
});
app.server.listen(port, '127.0.0.1');
await once(app.server, 'listening');
const child = spawn(process.execPath, ['scripts/verify-challenges.mjs'], {
  env: { ...process.env, ZH_BASE: `http://127.0.0.1:${port}`, ZH_PLAYER: 'challenge-suite' },
  stdio: 'inherit',
});
const code = await new Promise((resolve) => child.on('exit', resolve));
await app.close();
process.exit(code ?? 1);
