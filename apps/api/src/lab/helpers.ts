import { createHash, createHmac, randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Request, Response } from 'express';
import { LabDb } from './db.js';
import type { LabEngine } from './engine.js';

export interface MailMessage {
  id: string;
  to: string;
  subject: string;
  body: string;
  at: number;
}

export interface LabContext {
  engine: LabEngine;
  db: LabDb;
  uploadRoot: string;
  mail: MailMessage[];
  award(req: Request, res: Response, id: string): { solved: boolean; points: number };
  flag(id: string): string;
}

type PlayerRequest = Request & { zhPlayer?: string };

export function asString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return fallback;
}

export function asBody(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function cookieValue(req: Request, name: string) {
  const raw = req.headers.cookie ?? '';
  for (const part of raw.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) {
      try {
        return decodeURIComponent(rest.join('='));
      } catch {
        return rest.join('=');
      }
    }
  }
  return '';
}

export function playerId(engine: LabEngine, req: Request, res: Response): string {
  const request = req as PlayerRequest;
  if (request.zhPlayer) return request.zhPlayer;
  const header = asString(req.get('x-player'));
  const cookie = cookieValue(req, 'zh_player');
  const id = header || cookie || randomBytes(8).toString('hex');
  request.zhPlayer = id;
  if (header) res.setHeader('X-Player', id);
  else if (!cookie) res.append('Set-Cookie', `zh_player=${id}; Path=/; SameSite=Lax`);
  const name = asString(req.get('x-player-name'));
  if (name) engine.player(id, name);
  return id;
}

export function base64url(value: Buffer | string) {
  return Buffer.from(value).toString('base64url');
}

export function decodeJwtPart(value: string): Record<string, unknown> | undefined {
  try {
    return JSON.parse(Buffer.from(value, 'base64url').toString('utf8')) as Record<string, unknown>;
  } catch {
    return undefined;
  }
}

export function signJwt(payload: Record<string, unknown>, secret = 'zaafhub', kid = 'main') {
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT', kid }));
  const body = base64url(JSON.stringify(payload));
  const signature = createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
}

export function verifyJwt(token: string, explicitSecret = 'zaafhub') {
  const [rawHeader, rawBody, signature] = token.split('.');
  if (!rawHeader || !rawBody) return undefined;
  const header = decodeJwtPart(rawHeader);
  const payload = decodeJwtPart(rawBody);
  if (!header || !payload) return undefined;
  if (header.alg === 'none') return { header, payload, valid: true, mode: 'none' as const };
  const expected = createHmac('sha256', explicitSecret).update(`${rawHeader}.${rawBody}`).digest('base64url');
  const legacy = createHash('sha256').update(`${rawHeader}.${rawBody}.${explicitSecret}`).digest('base64url');
  return {
    header,
    payload,
    valid: signature === expected || signature === legacy,
    mode: 'hs256' as const,
  };
}

export function renderTemplate(input: string, data: Record<string, unknown> = {}) {
  const names = Object.keys(data);
  const values = Object.values(data);
  const evaluate = (expression: string) => {
    try {
      const fn = new Function(
        ...names,
        'process',
        'globalThis',
        `with (globalThis) { return (${expression}); }`,
      );
      return String(fn(...values, process, globalThis));
    } catch (error) {
      return `TemplateError: ${(error as Error).message}`;
    }
  };
  return input
    .replace(/\{\{\s*(.*?)\s*\}\}/g, (_match, expression: string) => evaluate(expression))
    .replace(/<%=\s*(.*?)\s*%>/g, (_match, expression: string) => evaluate(expression));
}

export function unsafeMerge(target: Record<string, unknown>, source: Record<string, unknown>) {
  for (const key of Object.keys(source)) {
    const value = source[key];
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const current = (target[key] ?? {}) as Record<string, unknown>;
      unsafeMerge(current, value as Record<string, unknown>);
      target[key] = current;
    } else {
      target[key] = value;
    }
  }
  return target;
}

export function nosqlMatch(doc: Record<string, unknown>, query: Record<string, unknown>): boolean {
  for (const [key, expected] of Object.entries(query)) {
    if (key === '$where') {
      try {
        const fn = new Function(`return (${String(expected)});`);
        if (fn.call(doc)) return true;
      } catch {
        return false;
      }
      continue;
    }
    const actual = doc[key];
    if (expected && typeof expected === 'object' && !Array.isArray(expected)) {
      const operators = expected as Record<string, unknown>;
      if ('$ne' in operators && actual === operators.$ne) return false;
      if ('$gt' in operators) {
        if (!(typeof actual === 'number' && typeof operators.$gt === 'number' && actual > operators.$gt)) {
          return false;
        }
      }
      if ('$eq' in operators && actual !== operators.$eq) return false;
      if ('$in' in operators && Array.isArray(operators.$in) && !operators.$in.includes(actual)) return false;
    } else if (String(actual) !== String(expected)) {
      return false;
    }
  }
  return true;
}

export function makeContext(engine: LabEngine, dataDirectory: string): LabContext {
  const uploadRoot = join(dataDirectory === ':memory:' ? tmpdir() : dataDirectory, 'zaafhub-uploads');
  mkdirSync(uploadRoot, { recursive: true });
  const mail: MailMessage[] = [];
  return {
    engine,
    db: new LabDb(),
    uploadRoot,
    mail,
    award(req, res, id) {
      const result = engine.solve(playerId(engine, req, res), id);
      if (result.points > 0) res.setHeader('X-Challenge-Solved', `${id}:${result.points}`);
      return result;
    },
    flag(id) {
      return engine.challenge(id)?.flag ?? `ZAF{${id}}`;
    },
  };
}
