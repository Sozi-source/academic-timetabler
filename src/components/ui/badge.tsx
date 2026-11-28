import type { ReactNode } from 'react';

import { cn } from '@/lib/utils/cn';

type BadgeVariant =
  | 'neutral'
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'institutional';

type BadgeSize = 'default' | 'table' | 'compact';

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  className?: string;
  title?: string;
}

const variantClasses: Record<
  BadgeVariant,
  string
> = {
  neutral:
    'border-border bg-surface-subtle text-text-secondary',
  primary:
    'border-border bg-primary-subtle text-primary',
  success:
    'border-success-border bg-success-surface text-success',
  warning:
    'border-warning-border bg-warning-surface text-warning',
  danger:
    'border-danger-border bg-danger-surface text-danger',
  info:
    'border-info-border bg-info-surface text-info',
  institutional:
    'border-institutional-accent-border bg-institutional-yellow text-institutional-yellow-ink',
};

const sizeClasses: Record<BadgeSize, string> = {
  default: 'px-2.5',
  table: 'min-w-[9.75rem] px-2.5',
  compact: 'min-w-7 px-2',
};

export function Badge({
  children,
  variant = 'neutral',
  size = 'default',
  dot = false,
  className,
  title,
}: BadgeProps) {
  return (
    <span
      title={title}
      data-ui-badge="true"
      data-badge-size={size}
      className={cn(
        'inline-flex h-6 min-h-6 max-w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border text-center text-[11px] font-semibold leading-none tabular-nums',
        sizeClasses[size],
        variantClasses[variant],
        className,
      )}
    >
      {dot ? (
        <span
          className="size-1.5 shrink-0 rounded-full bg-current"
          aria-hidden="true"
        />
      ) : null}

      {children}
    </span>
  );
}
