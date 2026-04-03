'use client';

import { useAppState } from '@/lib/context/AppContext';
import SessionHistory from '@/components/SessionHistory';
import { GDStage } from '@/types';

export default function HistoryPage() {
  const { sessions, playerProfile, navigateTo } = useAppState();
  return (
    <SessionHistory
      sessions={sessions}
      profile={playerProfile}
      onBack={() => navigateTo(GDStage.LANDING)}
    />
  );
}
