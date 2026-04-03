'use client';

import { useAppState } from '@/lib/context/AppContext';
import InfoPages from '@/components/InfoPages';
import { GDStage } from '@/types';

export default function ServicesPage() {
  const { navigateTo } = useAppState();
  return <InfoPages type="services" onAction={() => navigateTo(GDStage.LANDING)} />;
}
