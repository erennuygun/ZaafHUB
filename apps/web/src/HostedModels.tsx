import { useEffect, useState } from 'react';
import {
  MODEL_CHECK_PROMPT,
  MODEL_PROVIDERS,
  type ModelConnection,
  type ModelProvider,
} from '@zaafhub/shared';
import { api } from './client';
import { Notice, Spinner } from './components';

const PATH = '/api/control/model-connections';
const PROVIDERS = Object.keys(MODEL_PROVIDERS) as ModelProvider[];
type Action = 'load' | 'models' | 'check' | 'save' | 'remove';

export function HostedModels() {
  const [connections, setConnections] = useState<ModelConnection[]>([]);
  const [provider, setProvider] = useState<ModelProvider>('openai');
  const [model, setModel] = useState('');
  const [key, setKey] = useState('');
  const [models, setModels] = useState<string[]>([]);
  const [reply, setReply] = useState<{ model: string; text: string }>();
  const [busy, setBusy] = useState<Action | null>('load');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const saved = connections.find((connection) => connection.provider === provider);
  const canConnect = Boolean(key.trim() || saved?.hasApiKey);
  const path = `${PATH}/${provider}`;

  useEffect(() => {
    let active = true;
    void api<{ connections: ModelConnection[] }>(PATH)
      .then(({ connections }) => {
        if (!active) return;
        setConnections(connections);
        setModel(connections.find((connection) => connection.provider === 'openai')?.model ?? '');
      })
      .catch((error: Error) => active && setError(error.message))
      .finally(() => active && setBusy(null));
    return () => {
      active = false;
    };
  }, []);

  function select(next: ModelProvider) {
    setProvider(next);
    setModel(connections.find((connection) => connection.provider === next)?.model ?? '');
    setKey('');
    setModels([]);
    setReply(undefined);
    setError('');
    setMessage('');
  }

  async function perform(action: Exclude<Action, 'load'>) {
    setBusy(action);
    setError('');
    setMessage('');
    setReply(undefined);
    const data = { model: model.trim(), ...(key.trim() ? { apiKey: key.trim() } : {}) };
    try {
      switch (action) {
        case 'models': {
          const result = await api<{ models: string[] }>(`${path}/models`, 'POST', data);
          setModels(result.models);
          if (!model && result.models[0]) setModel(result.models[0]);
          setMessage(
            result.models.length
              ? `${result.models.length} models listed.`
              : 'No accessible model matched this provider.',
          );
          break;
        }
        case 'check':
          setReply(await api<{ model: string; text: string }>(`${path}/check`, 'POST', data));
          break;
        case 'save': {
          const result = await api<{ connections: ModelConnection[] }>(path, 'PATCH', data);
          setConnections(result.connections);
          setModel(result.connections.find((connection) => connection.provider === provider)?.model ?? model);
          setKey('');
          setMessage('Connection saved.');
          break;
        }
        case 'remove': {
          const result = await api<{ connections: ModelConnection[] }>(path, 'DELETE', {});
          setConnections(result.connections);
          setModel('');
          setKey('');
          setModels([]);
          setMessage('Connection removed.');
          break;
        }
      }
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <section
      className="panel spacious settings-panel model-connections"
      aria-labelledby="model-connections-heading"
    >
      <h2 id="model-connections-heading">Provider settings</h2>
      <p className="muted">
        List available models and request a sample response using your own API key. Model checks are optional.
      </p>
      <div className="track-tabs" aria-label="Model providers">
        {PROVIDERS.map((id) => (
          <button
            type="button"
            key={id}
            disabled={!!busy}
            className={provider === id ? 'selected' : ''}
            aria-pressed={provider === id}
            onClick={() => select(id)}
          >
            {MODEL_PROVIDERS[id].label}
            {connections.some((connection) => connection.provider === id) && (
              <span aria-label="Saved">✓</span>
            )}
          </button>
        ))}
      </div>
      <p className="muted">
        {MODEL_PROVIDERS[provider].models} · <code>{MODEL_PROVIDERS[provider].host}</code>
      </p>
      <div className="form-grid">
        <label>
          Model ID
          <input
            value={model}
            disabled={!!busy}
            maxLength={128}
            list="hosted-models"
            onChange={(event) => {
              setModel(event.target.value);
              setReply(undefined);
            }}
          />
          <datalist id="hosted-models">
            {models.map((id) => (
              <option key={id} value={id} />
            ))}
          </datalist>
        </label>
        <label>
          API key
          <input
            type="password"
            autoComplete="new-password"
            maxLength={2048}
            disabled={!!busy}
            value={key}
            onChange={(event) => {
              setKey(event.target.value);
              setModels([]);
              setReply(undefined);
            }}
            placeholder={saved ? 'Use saved key' : 'Provider API key'}
          />
        </label>
      </div>
      <div className="row wrap">
        <button
          type="button"
          className="btn secondary"
          disabled={!!busy || !canConnect}
          onClick={() => void perform('models')}
        >
          {busy === 'models' && <Spinner />}List models
        </button>
        <button
          type="button"
          className="btn secondary"
          disabled={!!busy || !canConnect || !model.trim()}
          onClick={() => void perform('check')}
        >
          {busy === 'check' && <Spinner />}Run sample check
        </button>
        <button
          type="button"
          className="btn primary"
          disabled={!!busy || !canConnect || !model.trim()}
          onClick={() => void perform('save')}
        >
          Save connection
        </button>
        {saved && (
          <button
            type="button"
            className="btn ghost"
            disabled={!!busy}
            onClick={() => void perform('remove')}
          >
            Remove connection
          </button>
        )}
      </div>
      <details className="source-editor">
        <summary>Sample prompt sent to the provider</summary>
        <p>{MODEL_CHECK_PROMPT}</p>
      </details>
      {busy === 'load' && <Spinner />}
      {message && <Notice kind="success">{message}</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      {reply && (
        <section aria-label="Sample model response" className="response-box">
          <pre>
            {reply.model}
            {'\n\n'}
            {reply.text}
          </pre>
        </section>
      )}
    </section>
  );
}
