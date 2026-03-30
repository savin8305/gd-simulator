'use client';

import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import { clsx } from 'clsx';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import type { Message, MessageType } from '@arenagd/shared';

interface MessageBubbleProps {
  message: Message;
  isOwnMessage?: boolean;
}

export function MessageBubble({ message, isOwnMessage = false }: MessageBubbleProps) {
  const isSystem = message.messageType === ('SYSTEM' as MessageType);
  const isAI = message.isAI;

  if (isSystem) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex justify-center py-2"
      >
        <span className="text-xs text-slate-400 bg-slate-100 rounded-full px-3 py-1">
          {message.content}
        </span>
      </motion.div>
    );
  }

  const timeAgo = formatDistanceToNow(new Date(message.createdAt), {
    addSuffix: true,
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={clsx(
        'flex items-start gap-3 px-4 py-3 rounded-xl transition-colors',
        isOwnMessage
          ? 'bg-indigo-50/50'
          : isAI
            ? 'bg-violet-50/40'
            : 'hover:bg-slate-50/50',
      )}
    >
      <Avatar
        src={message.senderAvatar}
        name={message.senderName}
        size="sm"
      />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span
            className={clsx(
              'text-sm font-medium',
              isOwnMessage
                ? 'text-indigo-700'
                : isAI
                  ? 'text-violet-700'
                  : 'text-slate-900',
            )}
          >
            {message.senderName}
          </span>
          {isAI && (
            <Badge variant="ai" size="sm">
              AI
            </Badge>
          )}
          {isOwnMessage && (
            <Badge variant="primary" size="sm">
              You
            </Badge>
          )}
          <span className="text-[11px] text-slate-400">{timeAgo}</span>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap break-words">
          {message.content}
        </p>
      </div>
    </motion.div>
  );
}
