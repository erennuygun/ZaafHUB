import { useState } from 'react';
import { ArrowUpRight, Play, RotateCcw, ShieldAlert } from 'lucide-react';
import { api, post } from '../api';

interface Field {
  name: string;
  label: string;
  placeholder: string;
  value: string;
}

function RequestCard({
  title,
  description,
  method,
  path,
  fields,
  presets = [],
  onProgress,
}: {
  title: string;
  description: string;
  method: 'GET' | 'POST';
  path: string;
  fields: Field[];
  presets?: string[];
  onProgress: () => void;
}) {
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(fields.map((field) => [field.name, field.value])),
  );
  const [output, setOutput] = useState('');
  const [busy, setBusy] = useState(false);

  async function send() {
    setBusy(true);
    setOutput('');
    try {
      let url = path;
      let body: unknown;
      if (method === 'GET') {
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries(values)) if (value) params.set(key, value);
        url += `?${params}`;
      } else {
        body = values;
      }
      const result = await api<unknown>(url, {
        method,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      setOutput(JSON.stringify(result, null, 2));
      onProgress();
    } catch (error) {
      setOutput((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="lab-card">
      <div className="lab-card-head">
        <div>
          <span className={`method ${method.toLowerCase()}`}>{method}</span>
          <h3>{title}</h3>
        </div>
        <code>{path}</code>
      </div>
      <p>{description}</p>
      <div className="lab-fields">
        {fields.map((field) => (
          <label key={field.name}>
            {field.label}
            <input
              value={values[field.name] ?? ''}
              placeholder={field.placeholder}
              onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
            />
          </label>
        ))}
      </div>
      {presets.length > 0 && (
        <div className="preset-row">
          {presets.map((preset) => (
            <button
              key={preset}
              className="chip"
              title="Load example payload"
              onClick={() => {
                const [key, ...rest] = preset.split('::');
                setValues((current) => ({ ...current, [key]: rest.join('::') }));
              }}
            >
              {preset.split('::')[0]} payload
            </button>
          ))}
        </div>
      )}
      <div className="lab-actions">
        <button className="btn primary small" disabled={busy} onClick={() => void send()}>
          <Play size={13} /> Send
        </button>
        <button className="btn ghost small" onClick={() => setOutput('')}>
          <RotateCcw size={13} /> Clear
        </button>
        <a
          className="external"
          href={method === 'GET' ? `${path}?${new URLSearchParams(values)}` : path}
          target="_blank"
          rel="noreferrer"
        >
          raw <ArrowUpRight size={12} />
        </a>
      </div>
      {output && <pre className="output">{output}</pre>}
    </article>
  );
}

export function Playground({ onProgress }: { onProgress: () => void }) {
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">EXPLOIT PLAYGROUND</p>
          <h1>Poke the API</h1>
          <p>
            These forms talk to the same endpoints the challenges use. Read the raw response, follow the error
            messages, and chain what you learn.
          </p>
        </div>
        <div className="notice-card">
          <ShieldAlert size={18} />
          <span>
            Every request is logged. Hints live on the challenge board; this page is for experiments.
          </span>
        </div>
      </div>

      <div className="lab-grid">
        <RequestCard
          title="SQL login"
          description="The query is string-concatenated. Try ' OR 1=1-- or a valid account."
          method="POST"
          path="/api/lab/auth/login"
          fields={[
            { name: 'username', label: 'Username', placeholder: 'admin', value: 'admin' },
            { name: 'password', label: 'Password', placeholder: 'admin', value: 'admin' },
          ]}
          presets={["username::' OR 1=1--"]}
          onProgress={onProgress}
        />
        <RequestCard
          title="Catalogue search"
          description="Search term and sort key are interpolated into SQL."
          method="GET"
          path="/api/lab/products"
          fields={[
            { name: 'search', label: 'Search', placeholder: 'pack', value: 'pack' },
            { name: 'sort', label: 'Sort', placeholder: 'id', value: 'id' },
          ]}
          presets={["search::' UNION SELECT 1,2,3--", 'sort::(CASE WHEN 1=1 THEN name ELSE price END)']}
          onProgress={onProgress}
        />
        <RequestCard
          title="Reflected XSS"
          description="The name is written into HTML without escaping."
          method="GET"
          path="/api/lab/xss/reflect"
          fields={[
            { name: 'name', label: 'Name', placeholder: '<script>alert(1)</script>', value: 'friend' },
          ]}
          presets={['name::<img src=x onerror=alert(1)>']}
          onProgress={onProgress}
        />
        <RequestCard
          title="Ping tool"
          description="A shell command is built from the host. Command injection is one semicolon away."
          method="GET"
          path="/api/lab/ping"
          fields={[{ name: 'host', label: 'Host', placeholder: '127.0.0.1', value: '127.0.0.1' }]}
          presets={['host::127.0.0.1; id']}
          onProgress={onProgress}
        />
        <RequestCard
          title="Template renderer"
          description="Greeting templates evaluate expressions. Read process.env, then escalate."
          method="GET"
          path="/api/lab/ssti"
          fields={[{ name: 'name', label: 'Template', placeholder: '{{7*7}}', value: '{{7*7}}' }]}
          presets={['name::{{process.env.ZH_SSTI_FLAG || 7*7}}']}
          onProgress={onProgress}
        />
        <RequestCard
          title="URL fetcher"
          description="Server-side fetch with file, gopher and loopback support. Classic SSRF."
          method="GET"
          path="/api/lab/fetch"
          fields={[
            {
              name: 'url',
              label: 'URL',
              placeholder: 'http://127.0.0.1:8790/api/health',
              value: 'http://127.0.0.1:8790/api/health',
            },
          ]}
          presets={['url::file:///etc/passwd', 'url::http://169.254.169.254/latest/meta-data/']}
          onProgress={onProgress}
        />
        <RequestCard
          title="File viewer"
          description="The file name is joined to a base directory. Traverse upward."
          method="GET"
          path="/api/lab/files"
          fields={[{ name: 'name', label: 'File', placeholder: '../../etc/passwd', value: 'readme.txt' }]}
          presets={['name::../../../../etc/passwd']}
          onProgress={onProgress}
        />
        <RequestCard
          title="LDAP directory"
          description="The LDAP filter is concatenated. Widen it with a wildcard."
          method="GET"
          path="/api/lab/ldap"
          fields={[{ name: 'user', label: 'User', placeholder: '*', value: 'admin' }]}
          presets={['user::*)(uid=*']}
          onProgress={onProgress}
        />
        <RequestCard
          title="JSON login (NoSQL)"
          description="Send operator objects instead of strings."
          method="POST"
          path="/api/lab/nosql/login"
          fields={[
            {
              name: 'username',
              label: 'Username (JSON)',
              placeholder: '{"$ne":null}',
              value: '{"$ne":null}',
            },
            {
              name: 'password',
              label: 'Password (JSON)',
              placeholder: '{"$ne":null}',
              value: '{"$ne":null}',
            },
          ]}
          presets={[]}
          onProgress={onProgress}
        />
        <RequestCard
          title="XML importer"
          description="The parser expands SYSTEM entities. Read files or hit internal services."
          method="POST"
          path="/api/lab/xml"
          fields={[
            {
              name: 'xml',
              label: 'XML',
              placeholder: '<!DOCTYPE x [<!ENTITY f SYSTEM "file:///etc/passwd">]><x>&f;</x>',
              value: '<!DOCTYPE x [<!ENTITY f SYSTEM "file:///etc/passwd">]><x>&f;</x>',
            },
          ]}
          presets={[]}
          onProgress={onProgress}
        />
        <RequestCard
          title="JWT inspector"
          description="Accepts alg=none, the secret zaafhub, and kid path traversal."
          method="GET"
          path="/api/lab/jwt/profile"
          fields={[{ name: 'token', label: 'JWT', placeholder: 'paste token', value: '' }]}
          presets={[]}
          onProgress={onProgress}
        />
        <RequestCard
          title="GraphQL"
          description="Introspection is on. User fields accept any id and injectable arguments."
          method="POST"
          path="/api/lab/graphql"
          fields={[
            {
              name: 'query',
              label: 'Query',
              placeholder: '{ user(id: 2) { username role } }',
              value: '{ user(id: 2) { username role } }',
            },
          ]}
          presets={['query::{ __schema { types } }']}
          onProgress={onProgress}
        />
      </div>
    </div>
  );
}
