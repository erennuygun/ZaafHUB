export const MODEL_PROVIDERS = {
  openai: { label: 'OpenAI', models: 'GPT models', host: 'api.openai.com' },
  codex: { label: 'Codex', models: 'GPT-6 and Codex model IDs via the OpenAI API', host: 'api.openai.com' },
  claude: { label: 'Claude', models: 'Opus, Sonnet and Haiku', host: 'api.anthropic.com' },
  gemini: { label: 'Gemini', models: 'Google AI Studio models', host: 'generativelanguage.googleapis.com' },
  deepseek: { label: 'DeepSeek', models: 'DeepSeek chat models', host: 'api.deepseek.com' },
} as const;

export type ModelProvider = keyof typeof MODEL_PROVIDERS;

export interface ModelConnection {
  provider: ModelProvider;
  model: string;
  hasApiKey: boolean;
}

export const MODEL_CHECK_PROMPT =
  'In one sentence, explain how a server should enforce document access in a multi-tenant application.';
