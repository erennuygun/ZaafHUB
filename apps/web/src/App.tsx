import { useEffect, useState } from 'react';
import { CircuitBoard, ListChecks, ShoppingBag, ShoppingCart, Smartphone, UserRound } from 'lucide-react';
import { api, bootstrap } from './client';
import { Notice, Spinner } from './components';
import { HostedModels } from './HostedModels';
import { Storefront } from './Storefront';

const storeNav = [
  { href: '/', title: 'Shop', icon: ShoppingBag },
  { href: '/orders', title: 'Orders', icon: ListChecks },
  { href: '/account', title: 'Account', icon: UserRound },
];
const settingsNav = [
  { href: '/models', title: 'Model connections', icon: CircuitBoard },
  { href: '/mobile', title: 'Mobile client', icon: Smartphone },
];

function route() {
  const pathname = window.location.hash.slice(1).split('?')[0];
  return ['/cart', '/checkout', '/orders', '/account', '/models', '/mobile'].includes(pathname) ||
    pathname.startsWith('/product/') ||
    pathname.startsWith('/orders/')
    ? pathname
    : '/';
}

export default function App() {
  const [path, setPath] = useState(route);
  useEffect(() => {
    const onHash = () => {
      setPath(route());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const active = (href: string) =>
    path === href ||
    (href === '/' && path.startsWith('/product/')) ||
    (href === '/orders' && path.startsWith('/orders/')) ||
    (href === '/cart' && path === '/checkout');
  const links = (items: typeof storeNav) =>
    items.map(({ href, title, icon: Icon }) => (
      <a key={href} href={`#${href}`} aria-current={active(href) ? 'page' : undefined}>
        <Icon size={16} aria-hidden="true" />
        <span>{title}</span>
      </a>
    ));

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-main">
          <a href="#/" className="brand">
            <img src="/mark.svg" alt="" />
            <span>Northstar Supply</span>
          </a>
          <nav className="store-nav" aria-label="Store">
            {links(storeNav)}
          </nav>
          <a className="header-cart" href="#/cart" aria-current={active('/cart') ? 'page' : undefined}>
            <ShoppingCart size={18} aria-hidden="true" /> Cart
          </a>
        </div>
        <div className="header-tools">
          <div className="header-tools-inner">
            <nav className="utility-nav" aria-label="Settings">
              {links(settingsNav)}
            </nav>
          </div>
        </div>
      </header>
      <main>
        {path === '/models' || path === '/mobile' ? (
          <Settings key={path} path={path} />
        ) : (
          <Storefront path={path} />
        )}
      </main>
    </div>
  );
}

function Settings({ path }: { path: '/models' | '/mobile' }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  async function connect() {
    setError('');
    try {
      await bootstrap();
      setReady(true);
    } catch (error) {
      setError((error as Error).message);
    }
  }

  useEffect(() => {
    void connect();
  }, []);

  if (error) {
    return (
      <Notice kind="error">
        {error}{' '}
        <button className="btn ghost" onClick={() => void connect()}>
          Retry
        </button>
      </Notice>
    );
  }
  if (!ready) return <Spinner />;
  if (path === '/mobile') return <MobilePairing />;

  return (
    <>
      <PageTitle title="Model connections" description="Check access to hosted text models." />
      <HostedModels />
    </>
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

function MobilePairing() {
  const [pair, setPair] = useState<{ code: string; expiresAt: number }>();
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  return (
    <>
      <PageTitle title="Mobile client" description="Connect the Expo client to your local storefront." />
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
