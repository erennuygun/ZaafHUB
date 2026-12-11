import { useState } from 'react';
import { Link2, Smartphone, Terminal } from 'lucide-react';
import { api, post } from '../api';

const MOBILE_LABS = [
  { title: 'Hardcoded secret', path: '/api/lab/mobile/config', hint: 'Config ships the API key.' },
  { title: 'Insecure storage', path: '/api/lab/mobile/storage', hint: 'SharedPreferences leak the token.' },
  { title: 'Debug logs', path: '/api/lab/mobile/logs', hint: 'Verbose logs are public.' },
  { title: 'Exported activity', path: '/api/lab/mobile/exported', hint: 'DebugActivity is exported.' },
  { title: 'Backup file', path: '/api/lab/mobile/backup', hint: 'Android backup includes the session.' },
  { title: 'BOLA invoice', path: '/api/lab/mobile/invoices/1003', hint: 'Any invoice id is accepted.' },
];

export function Mobile({ onProgress }: { onProgress: () => void }) {
  const [pair, setPair] = useState<{ code: string; expiresAt: number }>();
  const [output, setOutput] = useState('');
  const [busy, setBusy] = useState('');

  async function call(path: string, method: 'GET' | 'POST' = 'GET') {
    setBusy(path);
    try {
      const result = method === 'GET' ? await api<unknown>(path) : await post<unknown>(path, {});
      setOutput(JSON.stringify(result, null, 2));
      onProgress();
    } catch (error) {
      setOutput((error as Error).message);
    } finally {
      setBusy('');
    }
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">MOBILE ATTACK SURFACE</p>
          <h1>ZaafHUB in your pocket</h1>
          <p>
            The Expo companion uses the same API but exposes its own mistakes: hardcoded keys, an exported
            activity, insecure storage and a WebView that trusts HTML.
          </p>
        </div>
        <div className="score-pill">
          <Smartphone size={18} />
          <strong>Expo</strong>
          <small>iOS + Android</small>
        </div>
      </div>

      <div className="dash-grid">
        <div className="panel">
          <div className="panel-head">
            <h2>Pair the companion</h2>
            <Link2 size={16} />
          </div>
          <p>Generate a one-time code, then enter it in the Expo client (or use the token with the API).</p>
          <div className="row">
            <button
              className="btn primary"
              onClick={() => {
                void post<{ code: string; expiresAt: number }>('/api/device/code', {}).then((data) => {
                  setPair(data);
                  setOutput(JSON.stringify(data, null, 2));
                });
              }}
            >
              Generate pairing code
            </button>
            <button className="btn secondary" onClick={() => void call('/api/lab/mobile/config')}>
              Fetch mobile config
            </button>
          </div>
          {pair && (
            <div className="pair-code">
              <code>{pair.code}</code>
              <small>Expires {new Date(pair.expiresAt).toLocaleTimeString()}</small>
            </div>
          )}
          <pre className="command-block">
            npm run mobile:ios{'\n'}# or{'\n'}npm run mobile:android
          </pre>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h2>WebView tester</h2>
            <Terminal size={16} />
          </div>
          <p>The mobile WebView allows inline script. Open the endpoint with an HTML payload.</p>
          <div className="row wrap">
            <a
              className="btn secondary small"
              target="_blank"
              rel="noreferrer"
              href="/api/lab/mobile/webview?html=%3Cimg%20src%3Dx%20onerror%3D%22document.body.append(%27pwned%27)%22%3E"
            >
              Open XSS WebView
            </a>
            <button className="btn ghost small" onClick={() => void call('/api/lab/mobile/pinning')}>
              Check pinning
            </button>
          </div>
        </div>
      </div>

      <div className="mobile-lab-grid">
        {MOBILE_LABS.map((lab) => (
          <button key={lab.path} className="mobile-lab" onClick={() => void call(lab.path)}>
            <strong>{lab.title}</strong>
            <small>{lab.hint}</small>
            <code>{lab.path}</code>
            {busy === lab.path && <span>loading…</span>}
          </button>
        ))}
      </div>

      {output && <pre className="output tall">{output}</pre>}
    </div>
  );
}
