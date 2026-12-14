import { createApp } from './app';
import { createPgRepo } from './db/repo';

export interface Env {
  DATABASE_URL: string;
  AUTH_SECRET: string;
  CORS_ORIGIN?: string;
}

export default {
  fetch(request: Request, env: Env, ctx: unknown) {
    const app = createApp({
      repo: createPgRepo(env.DATABASE_URL),
      authSecret: env.AUTH_SECRET || 'dev-worker-secret',
      corsOrigin: env.CORS_ORIGIN || '*',
    });
    return app.fetch(request, env, ctx as never);
  },
};
