'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppState } from '@/lib/context/AppContext';
import DiscussionView from '@/components/DiscussionView';

export default function DiscussionPage() {
  const router = useRouter();
  const { selectedTopic, userProfile, customAIParticipants, difficulty, engineMode, generateFeedback } = useAppState();

  useEffect(() => {
    if (!selectedTopic || !userProfile) {
      router.replace('/topics');
    }
  }, [selectedTopic, userProfile, router]);

  if (!selectedTopic || !userProfile) return null;

  return (
    <DiscussionView
      topic={selectedTopic}
      user={userProfile}
      aiParticipants={customAIParticipants}
      difficulty={difficulty}
      engineMode={engineMode}
      onEnd={generateFeedback}
    />
  );
}
