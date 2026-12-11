import { useEffect, useState } from 'react';
import { Clock, Crown, Trophy } from 'lucide-react';
import { api, type Event } from '../api';

interface Row {
  id: string;
  name: string;
  solved: number;
  points: number;
  lastSolved: number;
}

export function Scoreboard() {
  const [players, setPlayers] = useState<Row[]>([]);
  const [events, setEvents] = useState<Event[]>([]);

  useEffect(() => {
    void api<{ players: Row[]; events: Event[] }>('/api/lab/scoreboard').then((data) => {
      setPlayers(data.players);
      setEvents(data.events);
    });
  }, []);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">SCOREBOARD</p>
          <h1>Who got in?</h1>
          <p>Progress is stored per player id. Use the same browser or send the same x-player header.</p>
        </div>
        <div className="score-pill">
          <Trophy size={18} />
          <strong>{players.length}</strong>
          <small>players</small>
        </div>
      </div>

      <div className="panel">
        <table className="score-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Player</th>
              <th>Solved</th>
              <th>Points</th>
              <th>Last solve</th>
            </tr>
          </thead>
          <tbody>
            {players.map((row, index) => (
              <tr key={row.id} className={index === 0 ? 'leader' : ''}>
                <td>{index === 0 ? <Crown size={15} /> : index + 1}</td>
                <td>
                  <strong>{row.name}</strong>
                  <small>{row.id}</small>
                </td>
                <td>{row.solved}</td>
                <td>{row.points}</td>
                <td>{row.lastSolved ? new Date(row.lastSolved).toLocaleString() : '—'}</td>
              </tr>
            ))}
            {players.length === 0 && (
              <tr>
                <td colSpan={5}>No players yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Solve feed</h2>
          <Clock size={16} />
        </div>
        <ul className="event-list">
          {events.slice(0, 20).map((event) => (
            <li key={event.id}>
              <span>
                <strong>{event.title}</strong>
                <small>
                  {event.player} · {new Date(event.at).toLocaleTimeString()}
                </small>
              </span>
              <b>+{event.points}</b>
            </li>
          ))}
          {events.length === 0 && <li>No solves recorded yet.</li>}
        </ul>
      </div>
    </div>
  );
}
