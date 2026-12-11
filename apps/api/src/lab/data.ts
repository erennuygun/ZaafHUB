import { createHash, createHmac, randomBytes } from 'node:crypto';

export interface User {
  id: number;
  username: string;
  password: string;
  role: 'admin' | 'user';
  email: string;
  nickname: string;
  tenant: string;
}

export const USERS: User[] = [
  {
    id: 1,
    username: 'admin',
    password: 'admin',
    role: 'admin',
    email: 'admin@zaafhub.local',
    nickname: 'root',
    tenant: 'northstar',
  },
  {
    id: 2,
    username: 'demo',
    password: 'password123',
    role: 'user',
    email: 'demo@zaafhub.local',
    nickname: 'demo',
    tenant: 'northstar',
  },
  {
    id: 3,
    username: 'alice',
    password: 'alice123',
    role: 'user',
    email: 'alice@zaafhub.local',
    nickname: 'ali',
    tenant: 'northstar',
  },
  {
    id: 4,
    username: 'bob',
    password: 'Spring2026!',
    role: 'user',
    email: 'bob@zaafhub.local',
    nickname: 'bobby',
    tenant: 'globex',
  },
];

export interface Product {
  id: number;
  slug: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  description: string;
  adminNote: string;
}

export const PRODUCTS: Product[] = [
  {
    id: 1,
    slug: 'commuter-pack',
    name: 'Commuter Pack',
    category: 'Carry',
    price: 8900,
    stock: 25,
    description: 'A structured everyday backpack with a padded laptop compartment.',
    adminNote: 'restock Friday',
  },
  {
    id: 2,
    slug: 'mechanical-keyboard',
    name: 'Compact Mechanical Keyboard',
    category: 'Desk',
    price: 11900,
    stock: 12,
    description: 'A compact keyboard with tactile switches and a warm ivory finish.',
    adminNote: 'margin 31%',
  },
  {
    id: 3,
    slug: 'wireless-headphones',
    name: 'Over-Ear Headphones',
    category: 'Audio',
    price: 14900,
    stock: 8,
    description: 'Graphite wireless headphones with soft, replaceable ear cushions.',
    adminNote: 'flagship',
  },
  {
    id: 4,
    slug: 'steel-bottle',
    name: 'Insulated Steel Bottle',
    category: 'Carry',
    price: 3200,
    stock: 60,
    description: 'A matte sage insulated bottle for commutes and long workdays.',
    adminNote: 'low margin',
  },
  {
    id: 5,
    slug: 'laptop-stand',
    name: 'Aluminum Laptop Stand',
    category: 'Desk',
    price: 5400,
    stock: 20,
    description: 'A brushed aluminum stand with an adjustable angle and compact fold.',
    adminNote: 'bestseller',
  },
  {
    id: 6,
    slug: 'desk-lamp',
    name: 'Ceramic Desk Lamp',
    category: 'Desk',
    price: 7800,
    stock: 15,
    description: 'A warm desk light with an off-white ceramic base and a cone shade.',
    adminNote: 'fragile',
  },
];

export const ORDERS = [
  {
    id: 1001,
    user: 2,
    product: 1,
    quantity: 2,
    total: 18500,
    address: '24 Demo Avenue, Northstar 00000',
    status: 'delivered',
  },
  {
    id: 1002,
    user: 3,
    product: 3,
    quantity: 1,
    total: 15600,
    address: '18 Alice Lane, Northstar 00000',
    status: 'shipped',
  },
  {
    id: 1003,
    user: 4,
    product: 2,
    quantity: 3,
    total: 36400,
    address: '77 Bob Road, Globex 11111',
    status: 'processing',
  },
  {
    id: 1004,
    user: 1,
    product: 6,
    quantity: 1,
    total: 8500,
    address: '1 Admin Plaza, Northstar 00000',
    status: 'paid',
  },
];

export interface Review {
  id: string;
  author: string;
  body: string;
  product: number;
  at: number;
  format: 'html' | 'markdown';
}

export const REVIEWS: Review[] = [
  {
    id: 'r-1',
    author: 'demo',
    body: 'Great everyday pack. Straps are comfortable.',
    product: 1,
    at: Date.now(),
    format: 'html',
  },
];

export const LDAP_USERS = [
  { uid: 'admin', cn: 'Administrator', mail: 'admin@zaafhub.local', role: 'admin' },
  { uid: 'demo', cn: 'Demo Shopper', mail: 'demo@zaafhub.local', role: 'user' },
  { uid: 'alice', cn: 'Alice Example', mail: 'alice@zaafhub.local', role: 'user' },
];

export const MOBILE_LOGS = [
  'I/okhttp: --> POST https://api.zaafhub.local/login (application/json)',
  'D/prefs: saved token=zh_mobile_demo_secret to SharedPreferences',
  'I/okhttp: <-- 200 OK https://api.zaafhub.local/orders?user=2',
  'W/WebView: setJavaScriptEnabled(true) setAllowFileAccess(true)',
];

export const state = {
  comments: [] as { id: string; author: string; body: string; at: number }[],
  cache: new Map<string, { body: string; host: string; at: number; count: number }>(),
  hits: new Set<string>(),
  refunded: new Set<number>(),
  coupons: new Map<string, number>(),
  giftCards: new Map<string, number>([
    ['GIFT-1001', 25],
    ['GIFT-1002', 50],
  ]),
  attempts: new Map<string, number>(),
  rateAttempts: new Map<string, number>(),
  resetTokens: new Map<string, string>(),
  jwtKeys: new Map<string, string>(),
  polluted: false,
  stack: [] as string[],
  cacheNormalized: false,
  smuggled: [] as string[],
};

export function md5(value: string) {
  return createHash('md5').update(value).digest('hex');
}

export function base64url(value: Buffer | string) {
  return Buffer.from(value).toString('base64url');
}

export function signJwt(payload: Record<string, unknown>, secret = 'zaafhub', kid = 'main') {
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT', kid }));
  const body = base64url(JSON.stringify(payload));
  const signature = createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
}

export function decodeJwtPart(value: string): Record<string, unknown> | undefined {
  try {
    return JSON.parse(Buffer.from(value, 'base64url').toString('utf8')) as Record<string, unknown>;
  } catch {
    return undefined;
  }
}

export function newId(prefix = '') {
  return prefix + randomBytes(6).toString('hex');
}

export function findUser(username: string) {
  return USERS.find((user) => user.username === username);
}
