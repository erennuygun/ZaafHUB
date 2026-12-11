export * from './model-connections.js';
export * from './workspace.js';

export type Track = 'web' | 'api' | 'mobile' | 'ai';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced';
export const TRACKS: Record<Track, string> = { web: 'Web', api: 'API', mobile: 'Mobile', ai: 'AI' };
export const STANDARDS: Record<Track, { name: string; url: string }> = {
  web: { name: 'OWASP Top 10:2025', url: 'https://top10.owasp.org/2025/' },
  api: {
    name: 'OWASP API Security Top 10:2023',
    url: 'https://api-security.owasp.org/editions/2023/en/0x11-t10/',
  },
  mobile: { name: 'OWASP MASVS', url: 'https://mas.owasp.org/MASVS/' },
  ai: { name: 'OWASP Top 10 for LLM Applications:2025', url: 'https://genai.owasp.org/llm-top-10/' },
};

export interface Task {
  id: string;
  title: string;
  track: Track;
  reference: string;
  difficulty: Difficulty;
  points: number;
  asset: string;
  evidence: string;
  choices: string[];
}

export interface Finding {
  taskId: string;
  points: number;
  completedAt: string;
}

export interface Catalog {
  tasks: Task[];
  findings: Finding[];
}

export interface Answer {
  correct: boolean;
  findings: Finding[];
  verification?: string;
}
