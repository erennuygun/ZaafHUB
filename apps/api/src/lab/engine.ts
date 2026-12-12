import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { CHALLENGES, TOTAL_POINTS, type Challenge } from './challenges.js';

export interface PlayerRecord {
  id: string;
  name: string;
  solved: Record<string, number>;
  createdAt: number;
}

export interface EventRecord {
  id: string;
  player: string;
  challenge: string;
  title: string;
  points: number;
  at: number;
}

interface State {
  players: Record<string, PlayerRecord>;
  events: EventRecord[];
}

const MAX_EVENTS = 500;

export class LabEngine {
  private readonly state: State;
  private readonly file?: string;

  constructor(directory: string) {
    if (directory === ':memory:') {
      this.state = { players: {}, events: [] };
      return;
    }
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    this.file = join(directory, 'lab-progress.json');
    if (existsSync(this.file)) {
      try {
        this.state = JSON.parse(readFileSync(this.file, 'utf8')) as State;
      } catch {
        this.state = { players: {}, events: [] };
      }
    } else {
      this.state = { players: {}, events: [] };
    }
    this.state.players ??= {};
    this.state.events ??= [];
  }

  player(id: string, name?: string): PlayerRecord {
    let record = this.state.players[id];
    if (!record) {
      record = { id, name: name || `hacker-${id.slice(0, 4)}`, solved: {}, createdAt: Date.now() };
      this.state.players[id] = record;
    }
    if (name) record.name = name;
    return record;
  }

  findPlayer(id: string) {
    return this.state.players[id];
  }

  solve(playerId: string, challengeId: string): { solved: boolean; points: number } {
    const challenge = CHALLENGES.find((item) => item.id === challengeId);
    if (!challenge) return { solved: false, points: 0 };
    const player = this.player(playerId);
    if (player.solved[challengeId]) return { solved: true, points: 0 };
    player.solved[challengeId] = Date.now();
    this.state.events.unshift({
      id: randomBytes(6).toString('hex'),
      player: player.id,
      challenge: challenge.id,
      title: challenge.title,
      points: challenge.points,
      at: Date.now(),
    });
    this.state.events = this.state.events.slice(0, MAX_EVENTS);
    this.persist();
    return { solved: true, points: challenge.points };
  }

  submitFlag(playerId: string, challengeId: string, flag: string) {
    const challenge = CHALLENGES.find((item) => item.id === challengeId);
    if (!challenge) return { ok: false, message: 'Unknown challenge.' };
    if (challenge.flag !== flag.trim()) return { ok: false, message: 'That flag is not correct.' };
    return { ok: true, ...this.solve(playerId, challengeId) };
  }

  progress(playerId: string) {
    const player = this.player(playerId);
    const solved = Object.keys(player.solved);
    const points = CHALLENGES.filter((item) => player.solved[item.id]).reduce(
      (sum, item) => sum + item.points,
      0,
    );
    return {
      player: player.id,
      name: player.name,
      solved,
      solvedCount: solved.length,
      total: CHALLENGES.length,
      points,
      totalPoints: TOTAL_POINTS,
      percent: Math.round((solved.length / CHALLENGES.length) * 100),
      byCategory: this.byCategory(solved),
    };
  }

  byCategory(solved: string[]) {
    const result: Record<string, { solved: number; total: number; points: number }> = {};
    for (const challenge of CHALLENGES) {
      result[challenge.category] ??= { solved: 0, total: 0, points: 0 };
      result[challenge.category].total++;
      if (solved.includes(challenge.id)) {
        result[challenge.category].solved++;
        result[challenge.category].points += challenge.points;
      }
    }
    return result;
  }

  scoreboard() {
    return Object.values(this.state.players)
      .map((player) => {
        const solved = Object.keys(player.solved);
        return {
          id: player.id,
          name: player.name,
          solved: solved.length,
          points: CHALLENGES.filter((item) => player.solved[item.id]).reduce(
            (sum, item) => sum + item.points,
            0,
          ),
          lastSolved: Math.max(0, ...Object.values(player.solved)),
        };
      })
      .sort((a, b) => b.points - a.points || b.solved - a.solved)
      .slice(0, 50);
  }

  recentEvents(limit = 20) {
    return this.state.events.slice(0, limit);
  }

  catalog(): Omit<Challenge, 'flag' | 'hint' | 'description'>[] {
    return CHALLENGES.map(({ flag: _flag, hint: _hint, description: _description, ...rest }) => rest);
  }

  challenge(id: string) {
    return CHALLENGES.find((item) => item.id === id);
  }

  reset(playerId: string) {
    const player = this.player(playerId);
    player.solved = {};
    this.persist();
  }

  private persist() {
    if (!this.file) return;
    try {
      writeFileSync(this.file, JSON.stringify(this.state));
    } catch {
      // Progress is best effort; the in-memory score board still works.
    }
  }
}
