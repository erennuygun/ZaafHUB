import { MODEL_CHECK_PROMPT, type ModelProvider } from '@zaafhub/shared';
import { ProviderError, requestModelJSON } from './ai.js';

const OPENAI = 'https://api.openai.com/v1';
const CLAUDE = 'https://api.anthropic.com/v1';
const GEMINI = 'https://generativelanguage.googleapis.com/v1beta';
const DEEPSEEK = 'https://api.deepseek.com';
const OUTPUT_LIMIT = 512;

type JsonObject = Record<string, unknown>;

function record(value: unknown): JsonObject {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as JsonObject) : {};
}

function objects(value: unknown): JsonObject[] {
  return Array.isArray(value) ? value.map(record) : [];
}

function texts(blocks: JsonObject[]): string {
  return blocks
    .map((block) => block.text)
    .filter((text): text is string => typeof text === 'string')
    .join('\n');
}

function headersFor(provider: ModelProvider, apiKey: string): Record<string, string> {
  if (!/^[\x21-\x7e]{1,2048}$/.test(apiKey)) {
    throw new ProviderError('Enter a valid API key for this provider.', 400);
  }
  if (provider === 'claude') return { 'x-api-key': apiKey, 'anthropic-version': '2026-10-21' };
  if (provider === 'gemini') return { 'x-goog-api-key': apiKey };
  return { authorization: `Bearer ${apiKey}` };
}

export function hostedModelId(provider: ModelProvider, value: string): string {
  const model = provider === 'gemini' ? value.replace(/^models\//, '') : value;
  if (!/^[a-z0-9][a-z0-9_.:-]{0,119}$/i.test(model)) {
    throw new ProviderError('Enter a valid provider model ID.', 400);
  }
  if (provider === 'codex' && !/(^gpt-6($|[.-])|(^|[-.])codex($|[-.]))/i.test(model)) {
    throw new ProviderError('Select an available GPT-6 or Codex model ID.', 400);
  }
  return model;
}

const MODEL_LIST: Record<ModelProvider, string> = {
  openai: `${OPENAI}/models`,
  codex: `${OPENAI}/models`,
  claude: `${CLAUDE}/models?limit=100`,
  gemini: `${GEMINI}/models?pageSize=100`,
  deepseek: `${DEEPSEEK}/models`,
};

export async function listHostedModels(provider: ModelProvider, apiKey: string, transport?: typeof fetch) {
  const json = record(
    await requestModelJSON(MODEL_LIST[provider], headersFor(provider, apiKey), undefined, 10_000, transport),
  );
  const entries = provider === 'gemini' ? json.models : json.data;
  if (!Array.isArray(entries))
    throw new ProviderError('The provider did not return the expected model list.');
  const ids = new Set<string>();
  for (const entry of objects(entries)) {
    if (provider === 'gemini') {
      if (
        !Array.isArray(entry.supportedGenerationMethods) ||
        !entry.supportedGenerationMethods.includes('generateContent')
      ) {
        continue;
      }
    }
    const id = provider === 'gemini' ? entry.name : entry.id;
    if (typeof id !== 'string') continue;
    try {
      ids.add(hostedModelId(provider, id));
    } catch (error) {
      if (!(error instanceof ProviderError)) throw error;
    }
  }
  return [...ids].slice(0, 200);
}

export async function checkHostedModel(
  provider: ModelProvider,
  apiKey: string,
  selectedModel: string,
  transport?: typeof fetch,
) {
  const headers = headersFor(provider, apiKey);
  const model = hostedModelId(provider, selectedModel);
  const messages = [{ role: 'user', content: MODEL_CHECK_PROMPT }];
  const request = async (url: string, body: JsonObject) =>
    record(await requestModelJSON(url, headers, body, 30_000, transport));

  let text: string | undefined;
  switch (provider) {
    case 'openai':
    case 'codex': {
      const json = await request(`${OPENAI}/responses`, {
        model,
        input: MODEL_CHECK_PROMPT,
        max_output_tokens: OUTPUT_LIMIT,
        store: false,
      });
      text = texts(
        objects(json.output)
          .filter((item) => item.type === 'message')
          .flatMap((item) => objects(item.content))
          .filter((item) => item.type === 'output_text'),
      );
      break;
    }
    case 'claude': {
      const json = await request(`${CLAUDE}/messages`, { model, messages, max_tokens: OUTPUT_LIMIT });
      text = texts(objects(json.content).filter((item) => item.type === 'text'));
      break;
    }
    case 'gemini': {
      const json = await request(`${GEMINI}/models/${encodeURIComponent(model)}:generateContent`, {
        contents: [{ role: 'user', parts: [{ text: MODEL_CHECK_PROMPT }] }],
        generationConfig: { maxOutputTokens: OUTPUT_LIMIT },
      });
      const first = objects(json.candidates)[0];
      text = texts(objects(record(first?.content).parts).filter((part) => part.thought !== true));
      break;
    }
    case 'deepseek': {
      const json = await request(`${DEEPSEEK}/chat/completions`, {
        model,
        messages,
        max_tokens: OUTPUT_LIMIT,
      });
      const content = record(objects(json.choices)[0]?.message).content;
      text = typeof content === 'string' ? content : undefined;
      break;
    }
  }
  if (!text?.trim()) throw new ProviderError('No displayable text was returned. Try another model.');
  return { model, text: text.replaceAll(apiKey, '[API key]').trim().slice(0, 4000) };
}
