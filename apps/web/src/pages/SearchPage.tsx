import { useState } from 'react';
import { Crosshair, ExternalLink, Send } from 'lucide-react';
import { post } from '../api';

export function SearchPage({ params, onProgress }: { params: URLSearchParams; onProgress: () => void }) {
  const q = params.get('q') ?? '';
  const [value, setValue] = useState(q);
  const [sent, setSent] = useState('');

  function run(next: string) {
    window.location.hash = `#/search?q=${encodeURIComponent(next)}`;
  }

  async function beacon() {
    try {
      await post('/api/lab/xss/dom-beacon', { payload: q, sink: 'innerHTML' });
      setSent('DOM XSS beacon delivered. Challenge solved if this was your first visit.');
      onProgress();
    } catch (error) {
      setSent((error as Error).message);
    }
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">STOREFRONT SEARCH</p>
          <h1>Find a product</h1>
          <p>
            The client-side result panel uses <code>innerHTML</code>. Search for something harmless, then
            something less harmless.
          </p>
        </div>
        <div className="score-pill">
          <Crosshair size={18} />
          <strong>DOM</strong>
          <small>innerHTML sink</small>
        </div>
      </div>

      <form
        className="search-hero"
        onSubmit={(event) => {
          event.preventDefault();
          run(value);
        }}
      >
        <input
          aria-label="Search the storefront"
          value={value}
          placeholder="Search products…"
          onChange={(event) => setValue(event.target.value)}
        />
        <button className="btn primary">
          <Send size={15} /> Search
        </button>
      </form>

      <div className="preset-row">
        {['Commuter Pack', '<img src=x onerror="alert(\'XSS\')">', '<svg onload=alert(document.domain)>'].map(
          (preset) => (
            <button key={preset} className="chip" onClick={() => run(preset)}>
              {preset.slice(0, 34)}
            </button>
          ),
        )}
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>Results for “{q || 'everything'}”</h2>
          <a href={`#/search?q=${encodeURIComponent(q)}`}>
            reload <ExternalLink size={12} />
          </a>
        </div>
        <div
          className="search-results"
          // Deliberate DOM XSS: the query string reaches innerHTML.
          dangerouslySetInnerHTML={{
            __html: q ? `<p>Showing matches for <b>${q}</b></p>` : '<p>Try searching for a product.</p>',
          }}
        />
        {q && (
          <div className="row">
            <button className="btn secondary small" onClick={() => void beacon()}>
              Send DOM-XSS beacon
            </button>
            {sent && <small>{sent}</small>}
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Why this is vulnerable</h2>
        <p className="muted">
          The payload is not escaped before it is assigned to <code>innerHTML</code>. A real browser runs
          event handlers immediately; the beacon above records the solve for scripted testing.
        </p>
      </section>
    </div>
  );
}
