let cachedPlayer = '';

export function player() {
  if (cachedPlayer) return cachedPlayer;
  const stored = localStorage.getItem('zaafhub.player');
  if (stored) {
    cachedPlayer = stored;
    return stored;
  }
  const id = `p_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
  localStorage.setItem('zaafhub.player', id);
  cachedPlayer = id;
  return id;
}

export function playerName() {
  return localStorage.getItem('zaafhub.player.name') || 'anonymous hacker';
}

export function setPlayerName(name: string) {
  localStorage.setItem('zaafhub.player.name', name.slice(0, 32));
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      'x-player': player(),
      'x-player-name': playerName(),
      ...(init.body && !(init.headers as Record<string, string>)?.['content-type']
        ? { 'content-type': 'application/json' }
        : {}),
      ...(init.headers ?? {}),
    },
  });
  const text = await response.text();
  let result: unknown = text;
  try {
    result = JSON.parse(text);
  } catch {
    // keep raw text
  }
  if (!response.ok) {
    const message =
      result && typeof result === 'object' && 'message' in result
        ? String((result as { message: unknown }).message)
        : `HTTP ${response.status}`;
    throw new Error(message);
  }
  return result as T;
}

export function post<T>(path: string, body: unknown): Promise<T> {
  return api<T>(path, { method: 'POST', body: JSON.stringify(body) });
}

export interface Progress {
  player: string;
  name: string;
  solved: string[];
  solvedCount: number;
  total: number;
  points: number;
  totalPoints: number;
  percent: number;
  byCategory: Record<string, { solved: number; total: number; points: number }>;
}

export interface Challenge {
  id: string;
  title: string;
  category: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Expert';
  points: number;
  description?: string;
  hint?: string;
  solved: boolean;
}

export interface Catalog {
  challenges: Challenge[];
  progress: Progress;
}

export interface Event {
  id: string;
  player: string;
  challenge: string;
  title: string;
  points: number;
  at: number;
}

export async function catalog() {
  return api<Catalog>('/api/lab/catalog');
}
