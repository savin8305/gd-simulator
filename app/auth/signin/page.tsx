'use client';

import { useAppState } from '@/lib/context/AppContext';
import AuthPages from '@/components/AuthPages';
import { GDStage } from '@/types';

export default function SignInPage() {
  const { navigateTo } = useAppState();
  return (
    <AuthPages
      mode="signin"
      onAuthSuccess={() => navigateTo(GDStage.LOBBY)}
      onToggle={() => navigateTo(GDStage.LOGIN)}
    />
  );
}
