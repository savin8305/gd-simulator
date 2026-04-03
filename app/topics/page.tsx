'use client';

import { useAppState } from '@/lib/context/AppContext';
import TopicSelection from '@/components/TopicSelection';

export default function TopicsPage() {
  const { handleSelectTopic, handleGenerateDynamicTopic, isGeneratingTopic } = useAppState();
  return (
    <TopicSelection
      onSelect={handleSelectTopic}
      onGenerateDynamic={handleGenerateDynamicTopic}
      isGenerating={isGeneratingTopic}
    />
  );
}
