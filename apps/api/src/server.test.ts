import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { MODEL_CHECK_PROMPT } from '@zaafhub/shared';
import { createApplication } from './server.js';

async function listen(app: ReturnType<typeof createApplication>) {
  app.server.listen(0, '127.0.0.1');
  await once(app.server, 'listening');
  return `http://127.0.0.1:${(app.server.address() as AddressInfo).port}`;
}

function client(origin: string, headers: Record<string, string> = {}) {
  return async (url: string, method = 'GET', body?: unknown) =>
    fetch(origin + url, {
      method,
      headers: body === undefined ? headers : { ...headers, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(3000),
    });
}

test('mobile pairing codes are single-use and paired devices can be revoked after restart', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'zaafhub-release-'));
  let app = createApplication({ dataDirectory: directory });
  t.after(async () => {
    await app.close();
    await rm(directory, { recursive: true, force: true });
  });
  const origin = await listen(app);
  const anonymous = client(origin);
  const session = await (await client(origin, { 'x-zaafhub-client': 'web' })('/api/bootstrap')).json();
  const web = client(origin, { 'x-zaafhub-control': session.controlToken });
  assert.equal((await anonymous('/api/mobile/session')).status, 401);

  const pair = await (await web('/api/device/code', 'POST', {})).json();
  const device = await (await anonymous('/api/device/pair', 'POST', { code: pair.code })).json();
  assert.equal((await anonymous('/api/device/pair', 'POST', { code: pair.code })).status, 401);
  const headers = { authorization: `Bearer ${device.token}` };
  const mobile = client(origin, headers);
  assert.deepEqual(await (await mobile('/api/mobile/session')).json(), { paired: true });

  await app.close();
  app = createApplication({ dataDirectory: directory });
  const restarted = await listen(app);
  const currentDevice = client(restarted, headers);
  assert.deepEqual(await (await currentDevice('/api/mobile/session')).json(), { paired: true });
  const renewed = await (await client(restarted, { 'x-zaafhub-client': 'web' })('/api/bootstrap')).json();
  const control = client(restarted, { 'x-zaafhub-control': renewed.controlToken });
  assert.equal((await control('/api/device/revoke', 'POST', {})).status, 200);
  assert.equal((await currentDevice('/api/mobile/session')).status, 401);
});

test('the removed training data and routes are no longer served', async (t) => {
  const app = createApplication({ dataDirectory: ':memory:' });
  t.after(() => app.close());
  const origin = await listen(app);
  const bootstrap = await (
    await client(origin, { 'x-zaafhub-client': 'web' })('/api/bootstrap?study=1')
  ).json();
  assert.deepEqual(Object.keys(bootstrap), ['controlToken']);
  const web = client(origin, { 'x-zaafhub-control': bootstrap.controlToken });
  assert.deepEqual(await (await web('/api/health')).json(), { name: 'ZaafHUB', mode: 'training' });
  assert.equal((await web('/api/mobile/catalog')).status, 404);
  assert.equal((await web('/api/tasks/web-01/answer', 'POST', { choice: 0 })).status, 404);
});

test('hosted provider routing and credentials are isolated by provider', async (t) => {
  const reply = 'Enforce tenant membership before reading a document.';
  const calls: string[] = [];
  const transport: typeof fetch = async (input, init) => {
    const url = String(input);
    calls.push(url);
    assert.equal(init?.redirect, 'error');
    const key = 'fixture-provider-key';
    const headers = new Headers(init?.headers);
    assert.ok(
      headers.get('authorization') === `Bearer ${key}` ||
        headers.get('x-api-key') === key ||
        headers.get('x-goog-api-key') === key,
    );
    if (init?.method === 'GET') {
      if (url.includes('googleapis'))
        return Response.json({
          models: [{ name: 'models/gemini-fixture', supportedGenerationMethods: ['generateContent'] }],
        });
      const id = url.includes('anthropic')
        ? 'claude-opus-fixture'
        : url.includes('deepseek')
          ? 'deepseek-fixture'
          : 'gpt-6.2-sol';
      return Response.json({ data: [{ id }] });
    }
    const inputBody = String(init?.body);
    assert.ok(inputBody.includes(MODEL_CHECK_PROMPT));
    assert.ok(!inputBody.includes('ignored user prompt'));
    if (url.endsWith('/responses'))
      return Response.json({
        output: [{ type: 'message', content: [{ type: 'output_text', text: reply }] }],
      });
    if (url.endsWith('/messages')) return Response.json({ content: [{ type: 'text', text: reply }] });
    if (url.endsWith(':generateContent'))
      return Response.json({ candidates: [{ content: { parts: [{ text: reply }] } }] });
    if (url.endsWith('/chat/completions'))
      return Response.json({ choices: [{ message: { content: reply } }] });
    throw new Error('Unexpected provider route');
  };
  const app = createApplication({ dataDirectory: ':memory:', transport });
  t.after(() => app.close());
  const origin = await listen(app);
  const session = await (await client(origin, { 'x-zaafhub-client': 'web' })('/api/bootstrap')).json();
  const web = client(origin, { 'x-zaafhub-control': session.controlToken });
  const prefix = '/api/control/model-connections';

  for (const [provider, model] of Object.entries({
    openai: 'gpt-6.2-sol',
    codex: 'gpt-6.2-sol',
    claude: 'claude-opus-fixture',
    gemini: 'gemini-fixture',
    deepseek: 'deepseek-fixture',
  })) {
    const saved = await web(`${prefix}/${provider}`, 'PATCH', { model, apiKey: 'fixture-provider-key' });
    assert.equal(saved.status, 200);
    assert.doesNotMatch(await saved.text(), /fixture-provider-key/);
    const listing = await web(`${prefix}/${provider}/models`, 'POST', {});
    assert.deepEqual(await listing.json(), { models: [model] });
    const checked = await web(`${prefix}/${provider}/check`, 'POST', { prompt: 'ignored user prompt' });
    assert.deepEqual(await checked.json(), { model, text: reply });
  }
  assert.equal(calls.length, 10);
  assert.ok(
    calls.every((url) =>
      [
        'api.openai.com',
        'api.anthropic.com',
        'api.deepseek.com',
        'generativelanguage.googleapis.com',
      ].includes(new URL(url).hostname),
    ),
  );
  assert.equal((await web(`${prefix}/claude`, 'DELETE', {})).status, 200);
  assert.equal((await web(`${prefix}/claude/models`, 'POST', {})).status, 400);
});

test('every catalogued vulnerability is reachable and solves its challenge', async (t) => {
  const app = createApplication({ dataDirectory: ':memory:' });
  t.after(() => app.close());
  const origin = await listen(app);
  const child = spawn(process.execPath, ['scripts/verify-challenges.mjs'], {
    env: { ...process.env, ZH_BASE: origin, ZH_PLAYER: 'test-suite' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', (chunk) => (output += chunk.toString()));
  child.stderr.on('data', (chunk) => (output += chunk.toString()));
  const code = await new Promise<number | null>((resolve) => child.on('exit', resolve));
  assert.equal(code, 0, output);
  assert.match(output, /Solved 151\/151/);
});
