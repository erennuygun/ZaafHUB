import { type CSSProperties, useEffect, useState } from 'react';
import {
  ArrowRight,
  Braces,
  Bug,
  Database,
  Globe2,
  KeyRound,
  Layers,
  ShieldAlert,
  ShoppingBag,
  Smartphone,
  Terminal,
  Zap,
} from 'lucide-react';
import { api, playerName, setPlayerName, type Event, type Progress } from '../api';

const CATEGORY_ICONS: Record<string, typeof Bug> = {
  'SQL & NoSQL Injection': Database,
  'Cross-Site Scripting': Braces,
  'Access Control (IDOR/BOLA)': KeyRound,
  'SSRF & Network': Globe2,
  'Cache & HTTP': Layers,
  Mobile: Smartphone,
};

export function Dashboard({ progress }: { progress?: Progress }) {
  const [events, setEvents] = useState<Event[]>([]);
  const [name, setName] = useState(playerName());

  useEffect(() => {
    void api<{ events: Event[] }>('/api/lab/events').then((data) => setEvents(data.events.slice(0, 6)));
  }, []);

  return (
    <div className="page">
      <section className="hero">
        <div>
          <p className="eyebrow">NORTHSTAR SUPPLY · SECURITY TRAINING</p>
          <h1>
            Break it. <em>Then prove it.</em>
          </h1>
          <p className="hero-copy">
            A deliberately insecure storefront with 151 hands-on challenges. Real endpoints, real bugs, no
            hand-holding. Move from easy reflections to cache poisoning and request smuggling.
          </p>
          <div className="hero-actions">
            <a className="btn primary" href="#/challenges">
              Start hacking <ArrowRight size={16} />
            </a>
            <a className="btn secondary" href="#/playground">
              Open playground
            </a>
          </div>
        </div>
        <div className="hero-card">
          <div className="ring" style={{ '--value': `${progress?.percent ?? 0}%` } as CSSProperties}>
            <span>{progress?.percent ?? 0}%</span>
          </div>
          <div>
            <strong>{progress?.solvedCount ?? 0} solved</strong>
            <p>
              {progress?.points ?? 0} of {progress?.totalPoints ?? 0} points
            </p>
          </div>
        </div>
      </section>

      <section className="stat-row">
        <Stat label="Challenges" value={String(progress?.total ?? 151)} note="14 categories" />
        <Stat label="Easy wins" value="39" note="start here" />
        <Stat label="Expert bugs" value="14" note="smuggling, desync, RCE" />
        <Stat label="Mobile & web" value="2" note="one API, two clients" />
      </section>

      <section className="dash-grid">
        <div className="panel">
          <div className="panel-head">
            <h2>Category progress</h2>
            <a href="#/challenges">All challenges</a>
          </div>
          <div className="category-list">
            {Object.entries(progress?.byCategory ?? {}).map(([category, stat]) => {
              const Icon = CATEGORY_ICONS[category] ?? ShieldAlert;
              const percent = stat.total ? Math.round((stat.solved / stat.total) * 100) : 0;
              return (
                <a
                  className="category-row"
                  href={`#/challenges?category=${encodeURIComponent(category)}`}
                  key={category}
                >
                  <span className="category-icon">
                    <Icon size={17} />
                  </span>
                  <span className="category-name">
                    <strong>{category}</strong>
                    <small>
                      {stat.solved}/{stat.total} solved · {stat.points} pts
                    </small>
                  </span>
                  <span className="bar">
                    <i style={{ width: `${percent}%` }} />
                  </span>
                  <span className="percent">{percent}%</span>
                </a>
              );
            })}
          </div>
        </div>

        <div className="side-stack">
          <div className="panel">
            <div className="panel-head">
              <h2>Player</h2>
            </div>
            <label className="field">
              Display name
              <input
                value={name}
                maxLength={32}
                onChange={(event) => setName(event.target.value)}
                onBlur={() => {
                  setPlayerName(name);
                  window.location.reload();
                }}
              />
            </label>
            <p className="muted">
              Progress is tied to this browser. Add <code>x-player</code> to API calls to script the lab.
            </p>
          </div>
          <div className="panel">
            <div className="panel-head">
              <h2>Recent solves</h2>
              <Zap size={16} />
            </div>
            {events.length === 0 && <p className="muted">Nothing yet. The scoreboard is watching.</p>}
            <ul className="event-list">
              {events.map((event) => (
                <li key={event.id}>
                  <span>
                    <strong>{event.title}</strong>
                    <small>{new Date(event.at).toLocaleTimeString()}</small>
                  </span>
                  <b>+{event.points}</b>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="quick-grid">
        <Quick
          href="#/playground"
          icon={Terminal}
          title="Playground"
          text="SQL console, ping, SSTI, SSRF, JWT forge and file reader."
        />
        <Quick
          href="#/shop"
          icon={ShoppingBag}
          title="Northstar store"
          text="Browse products and post a review. Stored XSS lives here."
        />
        <Quick
          href="#/mobile"
          icon={Smartphone}
          title="Mobile client"
          text="Pair the Expo app and attack the mobile API (BOLA, storage)."
        />
      </section>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}

function Quick({
  href,
  icon: Icon,
  title,
  text,
}: {
  href: string;
  icon: typeof Terminal;
  title: string;
  text: string;
}) {
  return (
    <a className="quick" href={href}>
      <Icon size={20} />
      <strong>{title}</strong>
      <p>{text}</p>
      <span>
        Open <ArrowRight size={14} />
      </span>
    </a>
  );
}
