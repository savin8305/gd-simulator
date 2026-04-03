'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppState } from '@/lib/context/AppContext';
import FeedbackReport from '@/components/FeedbackReport';

export default function FeedbackPage() {
  const router = useRouter();
  const { evaluation, difficulty, playerProfile, xpEarned, newAchievements, handleRestart } = useAppState();

  useEffect(() => {
    if (!evaluation) router.replace('/lobby');
  }, [evaluation, router]);

  if (!evaluation) return null;

  return (
    <FeedbackReport
      report={evaluation}
      difficulty={difficulty}
      profile={playerProfile}
      xpEarned={xpEarned}
      newAchievements={newAchievements}
      onRestart={handleRestart}
    />
  );
}
