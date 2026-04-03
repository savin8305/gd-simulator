import { GDStage } from '@/types';

export const STAGE_ROUTES: Record<GDStage, string> = {
  [GDStage.LANDING]: '/',
  [GDStage.LOBBY]: '/lobby',
  [GDStage.TOPIC_SELECTION]: '/topics',
  [GDStage.DISCUSSION]: '/discussion',
  [GDStage.FEEDBACK]: '/feedback',
  [GDStage.SESSION_HISTORY]: '/history',
  [GDStage.MULTIPLAYER_LOBBY]: '/multiplayer',
  [GDStage.KEY_MANAGEMENT]: '/settings/keys',
  [GDStage.API_KEY_SETUP]: '/setup',
  [GDStage.LOGIN]: '/auth/login',
  [GDStage.SIGN_IN]: '/auth/signin',
  [GDStage.ABOUT]: '/about',
  [GDStage.SERVICES]: '/services-page',
};

export const ROUTE_TO_STAGE: Record<string, GDStage> = Object.entries(STAGE_ROUTES).reduce(
  (acc, [stage, route]) => ({ ...acc, [route]: stage as GDStage }),
  {} as Record<string, GDStage>,
);
