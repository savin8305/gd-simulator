'use client';

import { useAppState } from '@/lib/context/AppContext';
import InfoPages from '@/components/InfoPages';
import { GDStage } from '@/types';

export default function AboutPage() {
  const { navigateTo } = useAppState();
  return <InfoPages type="about" onAction={() => navigateTo(GDStage.LANDING)} />;
}
