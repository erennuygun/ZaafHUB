import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { AREAS, MODEL_CHECK_PROMPT } from '@zaafhub/shared';
import { CASES } from './cases.js';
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

test('60 cases are reachable and score only once through the web and mobile APIs', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'zaafhub-release-'));
  let app = createApplication({ dataDirectory: directory });
  t.after(async () => {
    await app.close();
    await rm(directory, { recursive: true, force: true });
  });
  const origin = await listen(app);
  const anonymous = client(origin);
  const initial = await (await client(origin, { 'x-zaafhub-client': 'web' })('/api/bootstrap')).json();
  const web = client(origin, { 'x-zaafhub-control': initial.controlToken });
  assert.equal(initial.tasks.length, 60);
  assert.ok(
    initial.tasks.every(
      (task: { title: string; asset: string; reference: string }) =>
        task.title === task.asset && task.reference === '',
    ),
  );
  assert.deepEqual(AREAS.flatMap((area) => area.caseIds).sort(), CASES.map(({ task }) => task.id).sort());
  assert.deepEqual(
    Object.fromEntries(
      ['web', 'api', 'mobile', 'ai'].map((track) => [
        track,
        CASES.filter(({ task }) => task.track === track).length,
      ]),
    ),
    { web: 20, api: 12, mobile: 20, ai: 8 },
  );
  assert.ok(
    initial.tasks.every((item: Record<string, unknown>) => !('control' in item) && !('verification' in item)),
  );
  assert.equal((await anonymous('/api/tasks/web-01/answer', 'POST', { choice: 0 })).status, 401);

  const pair = await (await web('/api/device/code', 'POST', {})).json();
  const device = await (await anonymous('/api/device/pair', 'POST', { code: pair.code })).json();
  assert.equal((await anonymous('/api/device/pair', 'POST', { code: pair.code })).status, 401);
  const mobile = client(origin, { authorization: `Bearer ${device.token}` });
  assert.equal((await (await mobile('/api/mobile/catalog')).json()).tasks.length, 20);
  assert.equal((await mobile('/api/tasks/web-01/answer', 'POST', { choice: 0 })).status, 404);

  for (const item of CASES) {
    await t.test(item.task.id, async () => {
      const send = item.task.track === 'mobile' ? mobile : web;
      const answerPath = `/api/tasks/${item.task.id}/answer`;
      const wrong = await (await send(answerPath, 'POST', { choice: (item.control + 1) % 3 })).json();
      assert.equal(wrong.correct, false);
      assert.equal(wrong.verification, undefined);
      assert.ok(!wrong.findings.some((entry: { taskId: string }) => entry.taskId === item.task.id));
      const done = await (await send(answerPath, 'POST', { choice: item.control })).json();
      assert.equal(done.correct, true);
      assert.equal(done.verification, item.verification);
      const again = await (await send(answerPath, 'POST', { choice: item.control })).json();
      assert.deepEqual(again.findings, done.findings);
      assert.equal(
        again.findings.find((entry: { taskId: string }) => entry.taskId === item.task.id)?.points,
        item.task.points,
      );
    });
  }
  const completed = (await (await mobile('/api/mobile/catalog')).json()).findings;
  assert.equal(completed.length, 60);
  await app.close();
  app = createApplication({ dataDirectory: directory });
  const restarted = await listen(app);
  const persisted = await (
    await client(restarted, { authorization: `Bearer ${device.token}` })('/api/mobile/catalog')
  ).json();
  assert.deepEqual(persisted.findings, completed);
});

test('hosted provider routing and credentials are isolated from the case API', async (t) => {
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
