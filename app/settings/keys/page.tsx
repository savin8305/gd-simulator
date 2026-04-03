'use client';

import { useAppState } from '@/lib/context/AppContext';
import KeyManagement from '@/components/KeyManagement';
import { GDStage } from '@/types';

export default function KeysPage() {
  const { navigateTo } = useAppState();
  return <KeyManagement onBack={() => navigateTo(GDStage.LOBBY)} />;
}
