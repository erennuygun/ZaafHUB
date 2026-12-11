import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Finding, ModelConnection, ModelProvider } from '@zaafhub/shared';

export class Store {
  private readonly db: DatabaseSync;
  private readonly key: Buffer;

  constructor(directory: string) {
    if (directory === ':memory:') {
      this.key = randomBytes(32);
      this.db = new DatabaseSync(':memory:');
    } else {
      mkdirSync(directory, { recursive: true, mode: 0o700 });
      const keyPath = join(directory, 'instance.key');
      if (!existsSync(keyPath)) writeFileSync(keyPath, randomBytes(32), { mode: 0o600, flag: 'wx' });
      this.key = readFileSync(keyPath);
      if (this.key.length !== 32) throw new Error('Invalid local encryption key.');
      this.db = new DatabaseSync(join(directory, 'zaafhub.sqlite'));
    }
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS progress (task_id TEXT PRIMARY KEY, points INTEGER NOT NULL, completed_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS devices (token_hash TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS connections (provider TEXT PRIMARY KEY, model TEXT NOT NULL, encrypted_key TEXT NOT NULL);
    `);
  }

  findings(): Finding[] {
    return this.db
      .prepare(
        'SELECT task_id AS taskId, points, completed_at AS completedAt FROM progress ORDER BY completed_at DESC, task_id ASC',
      )
      .all() as unknown as Finding[];
  }

  complete(taskId: string, points: number) {
    this.db
      .prepare('INSERT OR IGNORE INTO progress VALUES (?, ?, ?)')
      .run(taskId, points, new Date().toISOString());
  }

  pairDevice() {
    const token = randomBytes(32).toString('hex');
    this.db.prepare('INSERT INTO devices VALUES (?)').run(this.deviceHash(token));
    return token;
  }

  isPaired(token: string) {
    return (
      /^[a-f0-9]{64}$/.test(token) &&
      !!this.db.prepare('SELECT 1 FROM devices WHERE token_hash = ?').get(this.deviceHash(token))
    );
  }

  revokeDevices() {
    this.db.prepare('DELETE FROM devices').run();
  }

  private deviceHash(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  modelConnections(): ModelConnection[] {
    return this.db
      .prepare('SELECT provider, model FROM connections ORDER BY provider')
      .all()
      .map((row) => ({
        provider: String(row.provider) as ModelProvider,
        model: String(row.model),
        hasApiKey: true,
      }));
  }

  modelConnectionKey(provider: ModelProvider): string {
    const row = this.db.prepare('SELECT encrypted_key FROM connections WHERE provider = ?').get(provider);
    if (!row) return '';
    const data = Buffer.from(String(row.encrypted_key), 'base64');
    const decipher = createDecipheriv('aes-256-gcm', this.key, data.subarray(0, 12));
    decipher.setAuthTag(data.subarray(12, 28));
    return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString('utf8');
  }

  saveModelConnection(provider: ModelProvider, model: string, apiKey: string) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    const ciphertext = Buffer.concat([cipher.update(apiKey, 'utf8'), cipher.final()]);
    const encrypted = Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString('base64');
    this.db
      .prepare(
        'INSERT INTO connections VALUES (?, ?, ?) ON CONFLICT(provider) DO UPDATE SET model = excluded.model, encrypted_key = excluded.encrypted_key',
      )
      .run(provider, model, encrypted);
  }

  removeModelConnection(provider: ModelProvider) {
    this.db.prepare('DELETE FROM connections WHERE provider = ?').run(provider);
  }

  close() {
    this.db.close();
  }
}
