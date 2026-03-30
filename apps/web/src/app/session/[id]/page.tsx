'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { FullPageLoader } from '@/components/ui/loading';
import { DiscussionRoom } from '@/components/session/discussion-room';
import { useAuth } from '@/hooks/use-auth';

export default function SessionPage() {
  const params = useParams();
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  const sessionId = params.id as string;

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) {
    return <FullPageLoader message="Connecting to session..." />;
  }

  if (!isAuthenticated) {
    return null;
  }

  return <DiscussionRoom sessionId={sessionId} />;
}
