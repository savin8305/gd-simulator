'use client';

import { useAppState } from '@/lib/context/AppContext';
import AuthPages from '@/components/AuthPages';
import { GDStage } from '@/types';

export default function LoginPage() {
  const { navigateTo } = useAppState();
  return (
    <AuthPages
      mode="login"
      onAuthSuccess={() => navigateTo(GDStage.LOBBY)}
      onToggle={() => navigateTo(GDStage.SIGN_IN)}
    />
  );
}
