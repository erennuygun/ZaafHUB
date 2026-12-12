import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Filter, Flag, Search, Trophy } from 'lucide-react';
import { catalog, post, type Catalog, type Challenge, type Progress } from '../../api';

interface Row {
  id: string;
  name: string;
  solved: number;
  points: number;
}

export function Lab() {
  const [data, setData] = useState<Catalog>();
  const [players, setPlayers] = useState<Row[]>([]);
  const [category, setCategory] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [query, setQuery] = useState('');
  const [flags, setFlags] = useState<Record<string, string>>({});
  const [messages, setMessages] = useState<Record<string, string>>({});

  async function load() {
    const next = await catalog();
    setData(next);
    const board = await (
      await fetch('/api/lab/scoreboard', {
        headers: { 'x-player': localStorage.getItem('zaafhub.player') ?? '' },
      })
    ).json();
    setPlayers(board.players ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(data?.challenges.map((challenge) => challenge.category) ?? []))],
    [data],
  );
  const visible = (data?.challenges ?? []).filter(
    (challenge) =>
      (category === 'All' || challenge.category === category) &&
      (difficulty === 'All' || challenge.difficulty === difficulty) &&
      (!query || challenge.title.toLowerCase().includes(query.toLowerCase())),
  );

  async function submit(challenge: Challenge) {
    try {
      const result = await post<{ ok: boolean; points: number }>(`/api/lab/challenges/${challenge.id}/flag`, {
        flag: flags[challenge.id],
      });
      setMessages((current) => ({
        ...current,
        [challenge.id]: result.points ? `Accepted · +${result.points} points` : 'Already submitted.',
      }));
      await load();
    } catch (reason) {
      setMessages((current) => ({ ...current, [challenge.id]: (reason as Error).message }));
    }
  }

  const progress: Progress | undefined = data?.progress;

  return (
    <div className="page-wrap">
      <Link className="back-link" to="/account">
        <ArrowLeft size={14} /> Back to account
      </Link>
      <header className="lab-hero">
        <div>
          <p className="eyebrow">NORTHSTAR RESEARCH</p>
          <h1>Findings desk</h1>
          <p>
            A private programme for people who look closely at our storefront. Every confirmed finding earns
            points. Flags use the form <code>ZAF&#123;FINDING-ID&#125;</code>.
          </p>
        </div>
        <div className="research-score">
          <Trophy size={22} />
          <strong>{progress?.points ?? 0}</strong>
          <span>points</span>
          <small>
            {progress?.solvedCount ?? 0} of {progress?.total ?? 151} findings
          </small>
        </div>
      </header>

      <section className="research-stats">
        <div>
          <span>Findings</span>
          <strong>{progress?.solvedCount ?? 0}</strong>
        </div>
        <div>
          <span>Remaining</span>
          <strong>{(progress?.total ?? 151) - (progress?.solvedCount ?? 0)}</strong>
        </div>
        <div>
          <span>Completion</span>
          <strong>{progress?.percent ?? 0}%</strong>
        </div>
        <div>
          <span>Researchers</span>
          <strong>{players.length}</strong>
        </div>
      </section>

      <div className="lab-toolbar">
        <div className="lab-search">
          <Search size={15} />
          <input
            aria-label="Search findings"
            placeholder="Search findings"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <label className="sort-select">
          <Filter size={14} />
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="Finding category"
          >
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <div className="category-tabs compact">
          {['All', 'Easy', 'Medium', 'Hard', 'Expert'].map((item) => (
            <button
              key={item}
              className={difficulty === item ? 'active' : ''}
              onClick={() => setDifficulty(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="finding-grid">
        {visible.map((challenge) => (
          <article className={`finding ${challenge.solved ? 'done' : ''}`} key={challenge.id}>
            <div className="finding-head">
              <span className={`difficulty ${challenge.difficulty.toLowerCase()}`}>
                {challenge.difficulty}
              </span>
              <span>{challenge.points} pts</span>
              {challenge.solved && (
                <span className="finding-solved">
                  <Check size={12} /> confirmed
                </span>
              )}
            </div>
            <h3>{challenge.title}</h3>
            <small>{challenge.category}</small>
            <div className="finding-flag">
              <input
                aria-label={`Flag for ${challenge.title}`}
                placeholder="ZAF{...}"
                value={flags[challenge.id] ?? ''}
                onChange={(event) =>
                  setFlags((current) => ({ ...current, [challenge.id]: event.target.value }))
                }
              />
              <button className="button secondary small" onClick={() => void submit(challenge)}>
                <Flag size={12} /> Submit
              </button>
            </div>
            {messages[challenge.id] && <p className="finding-message">{messages[challenge.id]}</p>}
          </article>
        ))}
      </div>

      <section className="lab-lower">
        <div className="form-card">
          <div className="card-title">
            <Trophy size={17} />
            <h2>Leaderboard</h2>
          </div>
          <table className="board">
            <thead>
              <tr>
                <th>#</th>
                <th>Researcher</th>
                <th>Findings</th>
                <th>Points</th>
              </tr>
            </thead>
            <tbody>
              {players.map((player, index) => (
                <tr key={player.id}>
                  <td>{index + 1}</td>
                  <td>{player.name}</td>
                  <td>{player.solved}</td>
                  <td>{player.points}</td>
                </tr>
              ))}
              {players.length === 0 && (
                <tr>
                  <td colSpan={4}>Be the first to submit a finding.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="form-card">
          <h2>How it works</h2>
          <ul className="check-list">
            <li>Explore the storefront like a normal customer.</li>
            <li>When something looks wrong, capture the flag or reproduce the behaviour.</li>
            <li>Submit the flag here. Most findings are confirmed automatically.</li>
            <li>No hints are published. The storefront is the only map.</li>
          </ul>
          <Link className="button secondary small" to="/shop">
            Return to the storefront
          </Link>
        </div>
      </section>
    </div>
  );
}
