'use client';

import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import Image from 'next/image';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface AvatarProps {
  src?: string | null;
  alt?: string;
  name?: string;
  size?: AvatarSize;
  showOnline?: boolean;
  isOnline?: boolean;
  className?: string;
}

const sizeMap: Record<AvatarSize, { container: string; text: string; indicator: string }> = {
  xs: { container: 'h-6 w-6', text: 'text-[10px]', indicator: 'h-1.5 w-1.5 border' },
  sm: { container: 'h-8 w-8', text: 'text-xs', indicator: 'h-2 w-2 border-[1.5px]' },
  md: { container: 'h-10 w-10', text: 'text-sm', indicator: 'h-2.5 w-2.5 border-2' },
  lg: { container: 'h-12 w-12', text: 'text-base', indicator: 'h-3 w-3 border-2' },
  xl: { container: 'h-16 w-16', text: 'text-lg', indicator: 'h-3.5 w-3.5 border-2' },
};

const colorPalette = [
  'bg-indigo-100 text-indigo-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
  'bg-sky-100 text-sky-700',
  'bg-violet-100 text-violet-700',
  'bg-teal-100 text-teal-700',
  'bg-orange-100 text-orange-700',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function getColorIndex(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash) % colorPalette.length;
}

export function Avatar({
  src,
  alt,
  name = '',
  size = 'md',
  showOnline = false,
  isOnline = false,
  className,
}: AvatarProps) {
  const sizeConfig = sizeMap[size];
  const initials = name ? getInitials(name) : '?';
  const colorClass = name ? colorPalette[getColorIndex(name)] : colorPalette[0];

  return (
    <div className={twMerge(clsx('relative inline-flex shrink-0', className))}>
      {src ? (
        <div
          className={clsx(
            'relative rounded-full overflow-hidden',
            sizeConfig.container,
          )}
        >
          <Image
            src={src}
            alt={alt || name || 'Avatar'}
            fill
            className="object-cover"
            unoptimized
          />
        </div>
      ) : (
        <div
          className={clsx(
            'rounded-full flex items-center justify-center font-semibold',
            sizeConfig.container,
            sizeConfig.text,
            colorClass,
          )}
          title={name}
        >
          {initials}
        </div>
      )}
      {showOnline && (
        <span
          className={clsx(
            'absolute bottom-0 right-0 rounded-full border-white',
            sizeConfig.indicator,
            isOnline ? 'bg-emerald-500' : 'bg-slate-400',
          )}
        />
      )}
    </div>
  );
}
