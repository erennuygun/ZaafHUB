import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  CircuitBoard,
  LayoutGrid,
  Laptop,
  ListChecks,
  Network,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Trophy,
  UserRound,
} from 'lucide-react';
import {
  AREAS,
  STANDARDS,
  TRACKS,
  areaForCase,
  type Answer,
  type Catalog,
  type Finding,
  type Task,
  type Track,
} from '@zaafhub/shared';
import { api, bootstrap } from './client';
import { Notice, Spinner } from './components';
import { HostedModels } from './HostedModels';
import { Workspace, WorkspaceArea } from './Workspace';
import { Storefront } from './Storefront';

const icons = { web: Laptop, api: Network, mobile: Smartphone, ai: Sparkles };
const nav = [
  { href: '/', title: 'Shop', icon: ShoppingBag },
  { href: '/cart', title: 'Cart', icon: ShoppingCart },
  { href: '/orders', title: 'Orders', icon: ListChecks },
  { href: '/account', title: 'Account', icon: UserRound },
  { href: '/workspace', title: 'Service activity', icon: LayoutGrid },
  { href: '/library', title: 'Study catalog', icon: BookOpen },
  { href: '/scoreboard', title: 'Scoreboard', icon: Trophy },
  { href: '/models', title: 'Model connections', icon: CircuitBoard },
  { href: '/mobile', title: 'Mobile client', icon: Smartphone },
];

function route() {
  return window.location.hash.slice(1) || '/';
}

export default function App() {
  const [path, setPath] = useState(route);
  const [catalog, setCatalog] = useState<Catalog>();
  const [error, setError] = useState('');
  const refresh = async () => {
    try {
      const current = route();
      const study = current === '/library' || new URLSearchParams(current.split('?')[1]).get('study') === '1';
      setCatalog(await bootstrap(study));
      setError('');
    } catch (error) {
      setError((error as Error).message);
    }
  };
  useEffect(() => {
    const onHash = () => {
      setPath(route());
      window.scrollTo(0, 0);
      void refresh();
    };
    const onFocus = () => {
      void refresh();
    };
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void refresh();
    }, 12_000);
    window.addEventListener('hashchange', onHash);
    window.addEventListener('focus', onFocus);
    void refresh();
    return () => {
      clearInterval(timer);
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const [pathname, query] = path.split('?');
  const fromStudy = new URLSearchParams(query).get('study') === '1';
  const shopping =
    ['/', '/cart', '/checkout', '/orders', '/account'].includes(pathname) ||
    pathname.startsWith('/product/') ||
    pathname.startsWith('/orders/');
  const caseId = pathname.startsWith('/case/') ? pathname.slice(6) : null;
  const area = pathname.startsWith('/workspace/')
    ? AREAS.find((item) => item.id === pathname.slice(11))
    : undefined;
  const task = catalog?.tasks.find((item) => item.id === caseId);
  const findings = catalog?.findings ?? [];
  const xp = findings.reduce((sum, item) => sum + item.points, 0);
  const title = caseId
    ? 'Activity record'
    : (area?.name ??
      nav.find((item) => item.href === path)?.title ??
      (shopping ? 'Shop' : 'Service activity'));

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a href="#/" className="brand">
          <img src="/mark.svg" alt="" />
          <span>Northstar Supply</span>
        </a>
        <div className="workspace">
          <span className="workspace-icon">N</span>
          <div>
            <strong>ZaafHUB</strong>
            <small>Demo storefront</small>
          </div>
        </div>
        <nav aria-label="Workspace">
          {nav.map(({ href, title, icon: Icon }) => (
            <a
              key={href}
              href={`#${href}`}
              className={path === href || (href === '/workspace' && (caseId || area)) ? 'selected' : ''}
              aria-current={path === href ? 'page' : undefined}
            >
              <Icon size={17} />
              <span>{title}</span>
            </a>
          ))}
        </nav>
        <div className="sidebar-progress">
          <ListChecks size={17} />
          <div>
            <strong>
              {findings.length} of {catalog?.tasks.length ?? 60} complete
            </strong>
            <small>{xp} XP earned</small>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <span>Workspace</span>
          <ChevronRight size={15} />
          <strong>{title}</strong>
          <span className="local">
            <i /> Local workspace
          </span>
        </header>
        <main>
          {error && (
            <Notice kind="error">
              {error}{' '}
              <button type="button" className="btn ghost compact" onClick={() => void refresh()}>
                Retry
              </button>
            </Notice>
          )}
          {!catalog ? (
            <Spinner />
          ) : caseId ? (
            task ? (
              <CaseReview
                key={task.id}
                task={task}
                fromStudy={fromStudy}
                solved={findings.some((item) => item.taskId === task.id)}
                onComplete={(next) => {
                  setCatalog((current) => (current ? { ...current, findings: next } : current));
                  void refresh();
                }}
              />
            ) : (
              <Notice kind="error">
                Case not found. <a href="#/">Return to the workspace</a>
              </Notice>
            )
          ) : path === '/scoreboard' ? (
            <Scoreboard catalog={catalog} />
          ) : path === '/models' ? (
            <>
              <PageTitle
                title="Model connections"
                description="Check access to hosted text models. Case reviews run independently of model providers."
              />
              <HostedModels />
            </>
          ) : path === '/mobile' ? (
            <MobilePairing />
          ) : path === '/library' ? (
            <Library catalog={catalog} />
          ) : shopping ? (
            <Storefront path={pathname} />
          ) : area ? (
            <WorkspaceArea key={area.id} area={area} catalog={catalog} />
          ) : (
            <Workspace catalog={catalog} />
          )}
        </main>
      </div>
    </div>
  );
}

function PageTitle({ title, description }: { title: string; description: string }) {
  return (
    <div className="page-heading">
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}

function Library({ catalog }: { catalog: Catalog }) {
  const [track, setTrack] = useState<Track | 'all'>('all');
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const done = new Set(catalog.findings.map((item) => item.taskId));
  const shown = catalog.tasks.filter(
    (item) =>
      (track === 'all' || item.track === track) &&
      (!difficulty || item.difficulty === difficulty) &&
      `${item.title} ${item.reference} ${item.id}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <PageTitle
        title="Study catalog"
        description="Browse cases by weakness, OWASP reference or difficulty. This view shows finding names."
      />
      <div className="banner">
        <div>
          <div className="banner-label">OWASP-MAPPED CURRICULUM</div>
          <h2>60 application security cases</h2>
          <p>Web and API weaknesses, mobile verification controls, and risks in AI applications.</p>
        </div>
        <a className="btn primary" href="#/case/web-01?study=1">
          Start reviewing <ArrowRight size={16} />
        </a>
      </div>
      <div className="track-tabs" aria-label="Filter by track">
        {(['all', 'web', 'api', 'mobile', 'ai'] as const).map((id) => (
          <button
            key={id}
            aria-pressed={track === id}
            className={track === id ? 'selected' : ''}
            onClick={() => setTrack(id)}
          >
            {id === 'all' ? 'All cases' : TRACKS[id]}{' '}
            <span>{catalog.tasks.filter((task) => id === 'all' || task.track === id).length}</span>
          </button>
        ))}
      </div>
      <div className="filters">
        <input
          aria-label="Search cases"
          placeholder="Search by weakness or OWASP ID"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select
          aria-label="Difficulty"
          value={difficulty}
          onChange={(event) => setDifficulty(event.target.value)}
        >
          <option value="">All difficulties</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>
      <div className="result-count">{shown.length} cases</div>
      <div className="cases">
        {shown.map((item) => {
          const Icon = icons[item.track];
          return (
            <a key={item.id} href={`#/case/${item.id}?study=1`} className="case-card">
              <span className="case-meta">
                <span className={`icon-tile ${item.track}`}>
                  <Icon size={17} />
                </span>
                <span className={`difficulty ${item.difficulty}`}>{item.difficulty}</span>
              </span>
              <h2>{item.title}</h2>
              <p>{item.asset}</p>
              <div className="case-meta footer">
                <span>
                  {item.reference} · {item.points} XP
                </span>
                {done.has(item.id) ? (
                  <CheckCircle2 className="success-icon" size={16} />
                ) : (
                  <ArrowUpRight size={16} />
                )}
              </div>
            </a>
          );
        })}
      </div>
      {!shown.length && <Notice>No cases match these filters.</Notice>}
    </>
  );
}

function CaseReview({
  task,
  solved,
  fromStudy,
  onComplete,
}: {
  task: Task;
  solved: boolean;
  fromStudy: boolean;
  onComplete: (findings: Finding[]) => void;
}) {
  const [choice, setChoice] = useState<number>();
  const [result, setResult] = useState<Answer>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const Icon = icons[task.track];
  const area = areaForCase(task.id);
  const reveal = solved || fromStudy;
  const submit = async () => {
    if (choice === undefined) return;
    setBusy(true);
    setError('');
    try {
      const result = await api<Answer>(`/api/tasks/${task.id}/answer`, 'POST', { choice });
      setResult(result);
      onComplete(result.findings);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <a className="backlink" href={fromStudy ? '#/library' : `#/workspace/${area?.id ?? ''}`}>
        <ArrowLeft size={16} /> {fromStudy ? 'Study catalog' : (area?.name ?? 'Workspace')}
      </a>
      <div className="case-heading">
        <div>
          <div className="case-kicker">
            {task.id.toUpperCase()}
            {reveal && (
              <>
                {' '}
                <span>·</span> {task.reference}
              </>
            )}
          </div>
          <h1>{reveal ? task.title : task.asset}</h1>
          {reveal && <p>{task.asset}</p>}
        </div>
        <span className={`difficulty ${task.difficulty}`}>{task.difficulty}</span>
      </div>
      <div className="review-layout">
        <div className="review-main">
          <section className="panel spacious evidence">
            <h2>Observed evidence</h2>
            <p>{task.evidence}</p>
          </section>
          <form
            className="panel spacious"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <fieldset>
              <legend>Choose the control that addresses the finding</legend>
              {task.choices.map((option, index) => (
                <label key={index} className={`choice ${choice === index ? 'checked' : ''}`}>
                  <input
                    type="radio"
                    name="control"
                    checked={choice === index}
                    onChange={() => {
                      setChoice(index);
                      setResult(undefined);
                    }}
                    disabled={busy}
                  />
                  <span>{option}</span>
                </label>
              ))}
            </fieldset>
            <button className="btn primary" disabled={busy || choice === undefined}>
              {busy && <Spinner />} Check control <ArrowRight size={16} />
            </button>
            {error && <Notice kind="error">{error}</Notice>}
            {result && (
              <Notice kind={result.correct ? 'success' : 'error'}>
                {result.correct
                  ? 'Control verified. The finding is recorded.'
                  : 'That control leaves the identified security boundary exposed. Review the evidence and try again.'}
              </Notice>
            )}
          </form>
          {result?.verification && (
            <section className="panel spacious verification">
              <h2>Regression check</h2>
              <p>{result.verification}</p>
            </section>
          )}
        </div>
        <aside className="panel spacious review-aside">
          <span className={`icon-tile ${task.track}`}>
            <Icon size={18} />
          </span>
          <h2>Case details</h2>
          <dl>
            <dt>Track</dt>
            <dd>{TRACKS[task.track]}</dd>
            {reveal && (
              <>
                <dt>Reference</dt>
                <dd>
                  <a href={STANDARDS[task.track].url}>
                    {STANDARDS[task.track].name} <ArrowUpRight size={12} />
                  </a>
                </dd>
                <dt>Category</dt>
                <dd>{task.reference}</dd>
              </>
            )}
            <dt>Points</dt>
            <dd>{task.points} XP</dd>
            <dt>Status</dt>
            <dd>{solved ? 'Completed' : 'Open'}</dd>
          </dl>
          <p className="muted">
            Evidence is synthetic. This case uses a control review and a written regression check.
          </p>
        </aside>
      </div>
    </>
  );
}

function Scoreboard({ catalog }: { catalog: Catalog }) {
  const [track, setTrack] = useState<'all' | Track>('all');
  const [onlyCompleted, setOnlyCompleted] = useState(false);
  const done = new Map(catalog.findings.map((item) => [item.taskId, item]));
  const items = catalog.tasks.filter(
    (item) => (track === 'all' || item.track === track) && (!onlyCompleted || done.has(item.id)),
  );
  return (
    <>
      <PageTitle
        title="Scoreboard"
        description={`${done.size} of ${catalog.tasks.length} cases completed · ${catalog.findings.reduce((sum, item) => sum + item.points, 0)} XP`}
      />
      <div className="filters scoreboard-controls">
        <select
          aria-label="Track"
          value={track}
          onChange={(event) => setTrack(event.target.value as Track | 'all')}
        >
          <option value="all">All tracks</option>
          {Object.entries(TRACKS).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
        <label>
          <input
            type="checkbox"
            checked={onlyCompleted}
            onChange={(event) => setOnlyCompleted(event.target.checked)}
          />{' '}
          Completed only
        </label>
      </div>
      <div className="score-table">
        <table>
          <thead>
            <tr>
              <th>Case</th>
              <th>OWASP</th>
              <th>Status</th>
              <th>XP</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>
                  <a href={`#/case/${item.id}`}>{done.has(item.id) ? item.title : item.asset}</a>
                </td>
                <td>{done.has(item.id) ? item.reference : '—'}</td>
                <td>{done.has(item.id) ? 'Completed' : 'Open'}</td>
                <td>{done.get(item.id)?.points ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!items.length && <Notice>No completed cases for this filter.</Notice>}
    </>
  );
}

function MobilePairing() {
  const [pair, setPair] = useState<{ code: string; expiresAt: number }>();
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  return (
    <>
      <PageTitle
        title="Mobile client"
        description="Review the 20 MASVS cases on a paired Expo client. Mobile progress appears on the same scoreboard."
      />
      <section className="panel spacious settings-panel">
        <h2>Pair a simulator or device</h2>
        <p>Generate a one-time code and enter it in the mobile app. Codes expire after five minutes.</p>
        <div className="row wrap">
          <button
            className="btn primary"
            onClick={() => {
              setError('');
              setMessage('');
              void api<{ code: string; expiresAt: number }>('/api/device/code', 'POST', {})
                .then(setPair)
                .catch((error) => setError(error.message));
            }}
          >
            Generate pairing code
          </button>
          <button
            className="btn secondary"
            onClick={() => {
              setError('');
              setMessage('');
              void api('/api/device/revoke', 'POST', {})
                .then(() => {
                  setPair(undefined);
                  setMessage('Paired devices have been revoked.');
                })
                .catch((error) => setError(error.message));
            }}
          >
            Revoke paired devices
          </button>
        </div>
        {pair && (
          <div className="pair-code">
            <code>{pair.code}</code>
            <small>Expires {new Date(pair.expiresAt).toLocaleTimeString('en')}</small>
          </div>
        )}
        {message && <Notice kind="success">{message}</Notice>}
        {error && <Notice kind="error">{error}</Notice>}
      </section>
    </>
  );
}
