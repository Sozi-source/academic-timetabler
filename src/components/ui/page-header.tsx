import { ArrowLeft, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils/cn';

import { Breadcrumb, type BreadcrumbItem } from './breadcrumb';

interface PageHeaderProps {
  eyebrow?: string;
  title: ReactNode;
  titleClassName?: string;
  description?: ReactNode;
  icon?: LucideIcon;
  iconClassName?: string;
  actions?: ReactNode;
  context?: ReactNode;
  backHref?: string;
  backLabel?: string;
  /** Renders a breadcrumb trail above the title. */
  breadcrumbs?: BreadcrumbItem[];
  /**
   * "flat" (default) is a plain title bar with a bottom rule, the way
   * Business Central draws page titles. "card" keeps the old boxed look.
   */
  variant?: 'flat' | 'card';
}

export function PageHeader({
  eyebrow,
  title,
  titleClassName,
  description,
  icon: Icon,
  iconClassName,
  actions,
  context,
  backHref,
  backLabel,
  breadcrumbs,
  variant = 'flat',
}: PageHeaderProps) {
  const isCard = variant === 'card';
  const hasMetaRow = Boolean(description || context);

  return (
    <header
      className={cn(
        'admin-page-header',
        isCard
          ? 'rounded-[0.9rem] border border-border-soft bg-surface px-3 py-2.5 shadow-sm sm:px-4 sm:py-3 xl:px-5'
          : 'border-b border-border pb-2.5',
      )}
    >
      {breadcrumbs && breadcrumbs.length > 0 ? (
        <Breadcrumb items={breadcrumbs} className="mb-1" />
      ) : null}

      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {backHref ? (
            <Link
              href={backHref}
              className="touch-target h-8 shrink-0 gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-semibold text-text-secondary transition hover:bg-surface-subtle hover:text-text-primary"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              {backLabel || 'Back'}
            </Link>
          ) : null}

          <div className="min-w-0 flex-1">
            {eyebrow && isCard ? (
              <p className="hidden text-[10px] font-semibold uppercase tracking-wide text-text-muted sm:block">
                {eyebrow}
              </p>
            ) : null}

            <h1
              className={cn(
                'flex min-w-0 items-center gap-2 text-lg font-semibold leading-tight tracking-tight sm:text-xl',
                titleClassName ?? 'text-text-primary',
              )}
            >
              {!isCard && Icon ? (
                <Icon
                  className={cn('size-5 shrink-0 text-primary', iconClassName)}
                  aria-hidden="true"
                />
              ) : null}
              {isCard && !backHref && Icon ? (
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-primary/15 bg-primary/5 text-primary">
                  <Icon className={cn('size-4', iconClassName)} aria-hidden="true" />
                </span>
              ) : null}
              <span className="min-w-0 truncate">{title}</span>
            </h1>

            {hasMetaRow ? (
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-muted">
                {description ? (
                  typeof description === 'string' ? (
                    <span className="line-clamp-1 text-xs leading-snug text-text-muted">
                      {description}
                    </span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-text-muted">
                      {description}
                    </div>
                  )
                ) : null}

                {description && context ? (
                  <span className="hidden h-3 w-px shrink-0 bg-border sm:inline-block" aria-hidden="true" />
                ) : null}

                {context ? (
                  <div className="flex flex-wrap items-center gap-1.5">{context}</div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        {actions ? (
          <div className="flex w-full min-w-0 shrink-0 flex-wrap items-center gap-1.5 lg:w-auto lg:justify-end">
            {actions}
          </div>
        ) : null}
      </div>
    </header>
  );
}
