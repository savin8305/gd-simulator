'use client';

import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { Users, Clock, Globe, Lock } from 'lucide-react';
import { clsx } from 'clsx';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { SessionSummary, SessionStatus } from '@arenagd/shared';

interface SessionCardProps {
  session: SessionSummary;
}

const statusConfig: Record<
  SessionStatus,
  { label: string; variant: 'default' | 'success' | 'warning' | 'info' }
> = {
  WAITING: { label: 'Waiting', variant: 'warning' },
  ACTIVE: { label: 'Active', variant: 'success' },
  COMPLETED: { label: 'Completed', variant: 'default' },
  CANCELLED: { label: 'Cancelled', variant: 'default' },
};

export function SessionCard({ session }: SessionCardProps) {
  const statusInfo = statusConfig[session.status];
  const timeAgo = formatDistanceToNow(new Date(session.createdAt), {
    addSuffix: true,
  });

  return (
    <Link href={`/session/${session.id}`}>
      <Card className="hover:shadow-md hover:border-slate-300/60 transition-all cursor-pointer group">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-sm font-semibold text-slate-900 truncate group-hover:text-indigo-600 transition-colors">
                {session.title}
              </h3>
              <Badge variant={statusInfo.variant} dot size="sm">
                {statusInfo.label}
              </Badge>
            </div>
            <p className="text-sm text-slate-600 line-clamp-1">
              {session.topic}
            </p>
          </div>
          {session.isPublic ? (
            <Globe className="h-4 w-4 text-slate-400 shrink-0" />
          ) : (
            <Lock className="h-4 w-4 text-slate-400 shrink-0" />
          )}
        </div>

        <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            <span>
              {session.participantCount}/{session.maxParticipants}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            <span>{timeAgo}</span>
          </div>
          <span className={clsx('ml-auto text-xs')}>
            Host: {session.hostName}
          </span>
        </div>
      </Card>
    </Link>
  );
}
