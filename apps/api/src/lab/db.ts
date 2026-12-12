import { DatabaseSync } from 'node:sqlite';
import { ORDERS, PRODUCTS, REVIEWS, USERS } from './data.js';

/**
 * The storefront SQL layer. Queries are deliberately built by string
 * concatenation in the route handlers, so the SQL injection findings are real
 * database injections rather than string matching.
 */
export class LabDb {
  private readonly db: DatabaseSync;

  constructor() {
    this.db = new DatabaseSync(':memory:');
    this.db.exec(`
      PRAGMA journal_mode = MEMORY;
      CREATE TABLE users (
        id INTEGER PRIMARY KEY,
        username TEXT NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL,
        email TEXT NOT NULL,
        nickname TEXT NOT NULL,
        tenant TEXT NOT NULL
      );
      CREATE TABLE products (
        id INTEGER PRIMARY KEY,
        slug TEXT NOT NULL,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        price INTEGER NOT NULL,
        stock INTEGER NOT NULL,
        description TEXT NOT NULL,
        admin_note TEXT NOT NULL
      );
      CREATE TABLE orders (
        id INTEGER PRIMARY KEY,
        user_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL,
        total INTEGER NOT NULL,
        address TEXT NOT NULL,
        status TEXT NOT NULL
      );
      CREATE TABLE reviews (
        id TEXT PRIMARY KEY,
        author TEXT NOT NULL,
        body TEXT NOT NULL,
        product_id INTEGER NOT NULL,
        format TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
    `);
    this.seed();
  }

  private seed() {
    const user = this.db.prepare(
      'INSERT INTO users (id, username, password, role, email, nickname, tenant) VALUES (?, ?, ?, ?, ?, ?, ?)',
    );
    for (const item of USERS) {
      user.run(item.id, item.username, item.password, item.role, item.email, item.nickname, item.tenant);
    }
    const product = this.db.prepare(
      'INSERT INTO products (id, slug, name, category, price, stock, description, admin_note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    );
    for (const item of PRODUCTS) {
      product.run(
        item.id,
        item.slug,
        item.name,
        item.category,
        item.price,
        item.stock,
        item.description,
        item.adminNote,
      );
    }
    const order = this.db.prepare(
      'INSERT INTO orders (id, user_id, product_id, quantity, total, address, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
    );
    for (const item of ORDERS) {
      order.run(item.id, item.user, item.product, item.quantity, item.total, item.address, item.status);
    }
    const review = this.db.prepare(
      'INSERT INTO reviews (id, author, body, product_id, format, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    );
    for (const item of REVIEWS) {
      review.run(item.id, item.author, item.body, item.product, item.format, item.at);
    }
  }

  all<T = Record<string, unknown>>(query: string): T[] {
    return this.db.prepare(query).all() as T[];
  }

  get<T = Record<string, unknown>>(query: string): T | undefined {
    return this.db.prepare(query).get() as T | undefined;
  }

  exec(query: string) {
    this.db.exec(query);
  }

  run(query: string) {
    this.db.exec(query);
  }

  addUser(user: {
    id: number;
    username: string;
    password: string;
    role: string;
    email: string;
    nickname: string;
    tenant: string;
  }) {
    const statement = this.db.prepare(
      'INSERT INTO users (id, username, password, role, email, nickname, tenant) VALUES (?, ?, ?, ?, ?, ?, ?)',
    );
    statement.run(user.id, user.username, user.password, user.role, user.email, user.nickname, user.tenant);
  }

  addReview(review: {
    id: string;
    author: string;
    body: string;
    product: number;
    format: string;
    at: number;
  }) {
    const statement = this.db.prepare(
      'INSERT INTO reviews (id, author, body, product_id, format, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    );
    statement.run(review.id, review.author, review.body, review.product, review.format, review.at);
  }

  productRows(query: string) {
    return this.all<{
      id: number;
      slug: string;
      name: string;
      category: string;
      price: number;
      stock: number;
      description: string;
      admin_note: string;
    }>(query).map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      category: row.category,
      price: row.price,
      stock: row.stock,
      description: row.description,
      adminNote: row.admin_note,
    }));
  }
}
