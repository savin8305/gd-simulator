'use client';

import { useAppState } from '@/lib/context/AppContext';
import ApiKeySetup from '@/components/ApiKeySetup';
import { GDStage } from '@/types';

export default function SetupPage() {
  const { navigateTo } = useAppState();
  return <ApiKeySetup onSuccess={() => navigateTo(GDStage.LOBBY)} />;
}
