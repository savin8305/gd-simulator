'use client';

import { useAppState } from '@/lib/context/AppContext';
import LandingPage from '@/components/LandingPage';
import { GDStage } from '@/types';

export default function HomePage() {
  const { checkKeyOnStart, navigateTo, playerProfile } = useAppState();
  return (
    <LandingPage
      onStart={checkKeyOnStart}
      onHistory={() => navigateTo(GDStage.SESSION_HISTORY)}
      profile={playerProfile}
    />
  );
}
