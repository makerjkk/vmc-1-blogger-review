import { Hono } from 'hono';
import { errorBoundary } from '@/backend/middleware/error';
import { withAppContext } from '@/backend/middleware/context';
import { withSupabase } from '@/backend/middleware/supabase';
import { registerExampleRoutes } from '@/features/example/backend/route';
import { registerAuthRoutes } from '@/features/auth/backend/route';
import { registerInfluencerRoutes } from '@/features/influencer/backend/route';
import { registerAdvertiserRoutes } from '@/features/advertiser/backend/route';
import { registerCampaignRoutes } from '@/features/campaigns/backend/route';
import { registerApplicationRoutes } from '@/features/applications/backend/route';
import type { AppEnv } from '@/backend/hono/context';

let singletonApp: Hono<AppEnv> | null = null;

export const createHonoApp = () => {
  if (singletonApp) {
    console.log('[Hono] Returning existing singleton app');
    return singletonApp;
  }

  console.log('[Hono] Creating new Hono app...');
  const app = new Hono<AppEnv>();

  console.log('[Hono] Adding middleware...');
  app.use('*', errorBoundary());
  app.use('*', withAppContext());
  app.use('*', withSupabase());

  console.log('[Hono] Registering routes...');
  registerAuthRoutes(app);
  registerInfluencerRoutes(app);
  registerAdvertiserRoutes(app);
  registerCampaignRoutes(app);
  registerApplicationRoutes(app);
  registerExampleRoutes(app);

  console.log('[Hono] App created successfully');
  singletonApp = app;

  return app;
};
