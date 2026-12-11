import { useEffect, useState } from 'react';
import {
  Bug,
  Crosshair,
  Gauge,
  Menu,
  ShoppingBag,
  Smartphone,
  Terminal,
  Trophy,
  UserRound,
} from 'lucide-react';
import { api, type Progress } from './api';
import { Dashboard } from './pages/Dashboard';
import { Challenges } from './pages/Challenges';
import { Playground } from './pages/Playground';
import { Scoreboard } from './pages/Scoreboard';
import { Mobile } from './pages/Mobile';
import { Shop } from './pages/Shop';
import { SearchPage } from './pages/SearchPage';

const NAV = [
  { href: '/dashboard', title: 'Dashboard', icon: Gauge },
  { href: '/challenges', title: 'Challenges', icon: Bug },
  { href: '/playground', title: 'Playground', icon: Terminal },
  { href: '/scoreboard', title: 'Scoreboard', icon: Trophy },
  { href: '/shop', title: 'Store', icon: ShoppingBag },
  { href: '/search', title: 'Search', icon: Crosshair },
  { href: '/mobile', title: 'Mobile', icon: Smartphone },
];

function parseRoute() {
  const raw = window.location.hash.slice(1) || '/dashboard';
  const [path, query] = raw.split('?');
  return { path: path || '/dashboard', params: new URLSearchParams(query ?? '') };
}

export default function App() {
  const [route, setRoute] = useState(parseRoute);
  const [progress, setProgress] = useState<Progress>();
  const [menu, setMenu] = useState(false);

  async function refresh() {
    try {
      setProgress(await api<Progress>('/api/lab/progress'));
    } catch {
      // the API may still be starting
    }
  }

  useEffect(() => {
    void refresh();
    const onHash = () => {
      setRoute(parseRoute());
      setMenu(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const active = (href: string) => route.path === href;
  const page = (() => {
    switch (route.path) {
      case '/challenges':
        return <Challenges onProgress={refresh} />;
      case '/playground':
        return <Playground onProgress={refresh} />;
      case '/scoreboard':
        return <Scoreboard />;
      case '/mobile':
        return <Mobile onProgress={refresh} />;
      case '/shop':
        return <Shop onProgress={refresh} />;
      case '/search':
        return <SearchPage params={route.params} onProgress={refresh} />;
      default:
        return <Dashboard progress={progress} />;
    }
  })();

  return (
    <div className="lab-shell">
      <header className="lab-header">
        <a className="lab-brand" href="#/dashboard">
          <span className="brand-mark">Z</span>
          <span>
            <strong>ZaafHUB</strong>
            <small>vulnerable by design</small>
          </span>
        </a>
        <button className="menu-toggle" aria-label="Toggle navigation" onClick={() => setMenu(!menu)}>
          <Menu size={20} />
        </button>
        <nav className={`lab-nav ${menu ? 'open' : ''}`} aria-label="Main">
          {NAV.map(({ href, title, icon: Icon }) => (
            <a key={href} href={`#${href}`} aria-current={active(href) ? 'page' : undefined}>
              <Icon size={15} /> {title}
            </a>
          ))}
        </nav>
        <div className="lab-score">
          <UserRound size={15} />
          <span>
            {progress ? `${progress.points} pts · ${progress.solvedCount}/${progress.total}` : 'connecting…'}
          </span>
        </div>
      </header>
      <main className="lab-main">{page}</main>
      <footer className="lab-footer">
        ZaafHUB training lab · 151 challenges · XSS, SQLi, BOLA, SSTI, SSRF, smuggling, cache and more · run
        only on a trusted network
      </footer>
    </div>
  );
}
