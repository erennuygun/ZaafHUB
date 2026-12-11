let token = '';

export async function api<T>(path: string, method = 'GET', data?: unknown): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: {
      'x-zaafhub-client': 'web',
      ...(token ? { 'x-zaafhub-control': token } : {}),
      ...(data === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'The request failed.');
  return result as T;
}

export async function bootstrap() {
  const result = await api<{ controlToken: string }>('/api/bootstrap');
  token = result.controlToken;
}
