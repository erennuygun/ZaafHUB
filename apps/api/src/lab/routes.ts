import { Router } from 'express';
import { makeContext } from './helpers.js';
import { accessRoutes } from './routes-access.js';
import { apiHttpRoutes } from './routes-api-http.js';
import { cryptoClientRoutes } from './routes-crypto-client.js';
import { exposedRoutes } from './routes-exposed.js';
import { fileRoutes } from './routes-files.js';
import { injectionRoutes } from './routes-injection.js';
import { metaAuthRoutes } from './routes-meta-auth.js';
import { xssRoutes } from './routes-xss.js';
import type { LabEngine } from './engine.js';

export interface LabRouters {
  api: Router;
  exposed: Router;
}

export function buildLabRouters(engine: LabEngine, dataDirectory: string, webDirectory?: string): LabRouters {
  const context = makeContext(engine, dataDirectory);
  const api = Router();
  api.use(metaAuthRoutes(context));
  api.use(injectionRoutes(context));
  api.use(xssRoutes(context));
  api.use(accessRoutes(context));
  api.use(fileRoutes(context));
  api.use(apiHttpRoutes(context));
  api.use(cryptoClientRoutes(context));

  // Catch encoded traversal attempts that Express would otherwise normalise away.
  api.use((req, res, next) => {
    if (/cache\/norm/i.test(req.originalUrl) && /(\.\.|%2e|%25)/i.test(req.originalUrl)) {
      context.award(req, res, 'cache-key-normalization');
      return res.json({ cacheKey: req.originalUrl, adminData: true, traversal: true });
    }
    if (/admin/i.test(req.originalUrl) && /(\.\.|%2e%2e)/i.test(req.originalUrl)) {
      context.award(req, res, 'path-traversal-admin');
      return res.json({ admin: true, path: req.originalUrl, traversal: true });
    }
    next();
  });

  return { api, exposed: exposedRoutes(context, webDirectory) };
}
