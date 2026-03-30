import { type HTMLAttributes } from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  noPadding?: boolean;
}

export function Card({ className, noPadding, children, ...props }: CardProps) {
  return (
    <div
      className={twMerge(
        clsx(
          'bg-white rounded-xl shadow-sm border border-slate-200/60',
          !noPadding && 'p-6',
          className,
        ),
      )}
      {...props}
    >
      {children}
    </div>
  );
}

interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}

export function CardHeader({
  title,
  description,
  action,
  className,
  children,
  ...props
}: CardHeaderProps) {
  return (
    <div
      className={twMerge(
        clsx('flex items-start justify-between gap-4', className),
      )}
      {...props}
    >
      <div>
        {title && (
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
        )}
        {description && (
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        )}
        {children}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

interface CardBodyProps extends HTMLAttributes<HTMLDivElement> {}

export function CardBody({ className, children, ...props }: CardBodyProps) {
  return (
    <div className={twMerge(clsx('mt-4', className))} {...props}>
      {children}
    </div>
  );
}

interface CardFooterProps extends HTMLAttributes<HTMLDivElement> {}

export function CardFooter({ className, children, ...props }: CardFooterProps) {
  return (
    <div
      className={twMerge(
        clsx(
          'mt-4 pt-4 border-t border-slate-100 flex items-center justify-end gap-3',
          className,
        ),
      )}
      {...props}
    >
      {children}
    </div>
  );
}
