export class ProviderError extends Error {
  constructor(
    message: string,
    public status = 502,
  ) {
    super(message);
  }
}

export async function requestModelJSON(
  url: string,
  headers: Record<string, string>,
  body?: unknown,
  timeout = 7000,
  transport: typeof fetch = fetch,
): Promise<unknown> {
  try {
    const response = await transport(url, {
      method: body === undefined ? 'GET' : 'POST',
      headers: body === undefined ? headers : { ...headers, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
      redirect: 'error',
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw new ProviderError(`Model provider returned HTTP ${response.status}.`);
    }
    const reader = response.body?.getReader();
    if (!reader) throw new ProviderError('The model provider returned an empty response.');
    const chunks: Uint8Array[] = [];
    let length = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.length;
        if (length > 1_048_576) throw new ProviderError('The model response exceeds 1 MiB.');
        chunks.push(value);
      }
    } finally {
      await reader.cancel().catch(() => {});
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch (error) {
    if (error instanceof ProviderError) throw error;
    throw new ProviderError('The model request failed or returned invalid JSON.');
  }
}
