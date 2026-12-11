import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, Filter, Lightbulb, Search, Trophy } from 'lucide-react';
import { catalog, post, type Catalog, type Challenge } from '../api';

const DIFFICULTIES = ['All', 'Easy', 'Medium', 'Hard', 'Expert'] as const;

export function Challenges({ onProgress }: { onProgress: () => void }) {
  const [data, setData] = useState<Catalog>();
  const [category, setCategory] = useState('All');
  const [difficulty, setDifficulty] = useState<(typeof DIFFICULTIES)[number]>('All');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string>();
  const [flag, setFlag] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<Record<string, string>>({});

  async function load() {
    setData(await catalog());
  }
  useEffect(() => {
    void load();
  }, []);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(data?.challenges.map((item) => item.category) ?? []))],
    [data],
  );

  const visible = (data?.challenges ?? []).filter(
    (challenge) =>
      (category === 'All' || challenge.category === category) &&
      (difficulty === 'All' || challenge.difficulty === difficulty) &&
      (!query ||
        `${challenge.title} ${challenge.description} ${challenge.category}`
          .toLowerCase()
          .includes(query.toLowerCase())),
  );

  async function submit(challenge: Challenge) {
    try {
      const result = await post<{ ok: boolean; points: number }>(`/api/lab/challenges/${challenge.id}/flag`, {
        flag: flag[challenge.id],
      });
      setMessage((current) => ({
        ...current,
        [challenge.id]: result.points ? `Solved! +${result.points} points` : 'Already solved.',
      }));
      await load();
      onProgress();
    } catch (error) {
      setMessage((current) => ({ ...current, [challenge.id]: (error as Error).message }));
    }
  }

  const progress = data?.progress;
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">CHALLENGE BOARD</p>
          <h1>151 ways in</h1>
          <p>
            Every card maps to a live endpoint. Hints are here, but the exploit is yours. Flags look like{' '}
            <code>ZAF&#123;CHALLENGE-ID&#125;</code>; many solve automatically when the bug fires.
          </p>
        </div>
        <div className="score-pill">
          <Trophy size={18} />
          <strong>
            {progress?.solvedCount ?? 0}/{progress?.total ?? 151}
          </strong>
          <small>{progress?.points ?? 0} pts</small>
        </div>
      </div>

      <div className="filters-bar">
        <div className="filter-search">
          <Search size={15} />
          <input
            aria-label="Filter challenges"
            placeholder="Filter by title or category"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div className="segmented">
          {DIFFICULTIES.map((item) => (
            <button
              key={item}
              className={difficulty === item ? 'selected' : ''}
              onClick={() => setDifficulty(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <label className="select">
          <Filter size={14} />
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="challenge-grid">
        {visible.map((challenge) => (
          <article className={`challenge ${challenge.solved ? 'done' : ''}`} key={challenge.id}>
            <div className="challenge-top">
              <span className={`diff ${challenge.difficulty.toLowerCase()}`}>{challenge.difficulty}</span>
              <span className="points">{challenge.points} pts</span>
              {challenge.solved && (
                <span className="solved">
                  <Check size={13} /> solved
                </span>
              )}
            </div>
            <h3>{challenge.title}</h3>
            <p>{challenge.description}</p>
            <div className="challenge-meta">
              <span>{challenge.category}</span>
              <code>{challenge.id}</code>
            </div>
            <button
              className="hint-toggle"
              onClick={() => setOpen(open === challenge.id ? undefined : challenge.id)}
            >
              <Lightbulb size={14} /> {open === challenge.id ? 'Hide hint' : 'Show hint'}
              <ChevronDown size={14} className={open === challenge.id ? 'flip' : ''} />
            </button>
            {open === challenge.id && <div className="hint-box">{challenge.hint}</div>}
            <div className="flag-row">
              <input
                aria-label={`Flag for ${challenge.title}`}
                placeholder="ZAF{...}"
                value={flag[challenge.id] ?? ''}
                onChange={(event) =>
                  setFlag((current) => ({ ...current, [challenge.id]: event.target.value }))
                }
              />
              <button className="btn small" onClick={() => void submit(challenge)}>
                Submit
              </button>
            </div>
            {message[challenge.id] && <small className="flag-message">{message[challenge.id]}</small>}
          </article>
        ))}
      </div>
      {!visible.length && <p className="muted">No challenges match that filter.</p>}
    </div>
  );
}
