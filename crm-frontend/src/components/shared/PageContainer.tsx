import * as React from 'react';

import { cn } from '@/lib/utils';

/**
 * The page's floating panel(s) (Intercom-structure shell on Hearth colours).
 *
 * From 768px: an optional `aside` panel (280px) and the main panel sit side
 * by side on the canvas, 8px apart: both r16 with a hairline ring + soft
 * lift and their own thin scrollbar (the aside's shows on hover). `header`
 * (a `PageHeader` bar) sticks to the top of the main panel; `children` go
 * in a padded, left-aligned 1200px column whose sections sit 24px apart.
 *
 * Below 768px there is no panel chrome: the aside stacks below the content
 * and the document scrolls as before.
 */
export function PageContainer({
  header,
  aside,
  asideLabel,
  className,
  children,
  ...props
}: React.ComponentProps<'section'> & {
  header?: React.ReactNode;
  aside?: React.ReactNode;
  /** Accessible name of the aside panel. */
  asideLabel?: string;
}) {
  return (
    <div data-slot="page" className="flex min-h-0 w-full flex-1 flex-col md:flex-row md:gap-2">
      {aside && (
        <aside
          aria-label={asideLabel}
          className="order-last border-t border-border md:order-none md:w-70 md:shrink-0 md:scrollbar-panel-quiet md:overflow-y-auto md:rounded-xl md:border-0 md:bg-background md:shadow-panel"
        >
          {aside}
        </aside>
      )}
      <section
        data-slot="page-panel"
        className="flex min-w-0 flex-1 flex-col md:scrollbar-panel md:overflow-y-auto md:rounded-xl md:bg-background md:shadow-panel"
        {...props}
      >
        {header}
        <div className="w-full shrink-0 px-4 pt-5 pb-8 md:px-6 md:pt-6 md:pb-10">
          <div className={cn('flex w-full max-w-300 min-w-0 flex-col gap-6', className)}>
            {children}
          </div>
        </div>
      </section>
    </div>
  );
}
