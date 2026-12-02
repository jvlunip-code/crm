import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { SidebarToggle } from '@/components/layout/SidebarToggle';
import { PanelToggle } from '@/components/shared/PanelToggle';
import { usePagePanels } from '@/components/shared/page-panels';
import { cn } from '@/lib/utils';

/**
 * Header bar of the main panel (Intercom structure): the sidebar toggle, an
 * optional back link ("← Clientes /"), the page's single serif `<h1>`, pills
 * and a muted subline beside it, and the page actions on the right. Padding
 * 16/24 with a hairline underneath; it sticks to the top of the panel while
 * the content scrolls. Pass it as `PageContainer`'s `header`. When the page
 * has side panels and one is hidden, its "show" button appears here: the
 * left panel's after the sidebar toggle, the right panel's after the actions.
 */
interface PageHeaderProps extends Omit<React.ComponentProps<'header'>, 'title'> {
  title: React.ReactNode;
  /** Parent page link shown before the title, for detail pages. */
  back?: { label: string; to: string };
  /** Muted text after the title (dashboard date…). */
  eyebrow?: React.ReactNode;
  /** Short identifier after the title (tabular sans, muted). */
  identifier?: React.ReactNode;
  /** Pills next to the title (status, "Dados de demonstração"…). */
  meta?: React.ReactNode;
  /** Muted subline after the title (counts, one-line explanation). */
  description?: React.ReactNode;
  actions?: React.ReactNode;
}

export function PageHeader({
  title,
  back,
  eyebrow,
  identifier,
  meta,
  description,
  actions,
  className,
  children,
  ...props
}: PageHeaderProps) {
  const subline = [eyebrow, description].filter(Boolean);
  const { start, end } = usePagePanels();

  return (
    <header
      data-slot="page-header"
      className={cn(
        'z-10 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-border bg-background px-4 py-3 md:sticky md:top-0 md:min-h-16 md:px-6',
        className,
      )}
      {...props}
    >
      <SidebarToggle className="-ml-2" />
      {start && !start.open && <PanelToggle side="start" panel={start} className="-ml-2" />}
      <div className="flex min-w-0 flex-1 basis-48 flex-wrap items-center gap-x-3 gap-y-0.5 md:flex-nowrap">
        {back && (
          <span className="flex shrink-0 items-center gap-2 type-nav text-muted-foreground">
            <Link
              to={back.to}
              className="inline-flex items-center gap-1.5 rounded-xs font-medium text-link hover:text-link-hover"
            >
              <ArrowLeft aria-hidden className="size-4" />
              {back.label}
            </Link>
            <span aria-hidden className="text-foreground-tertiary">
              /
            </span>
          </span>
        )}
        <h1 className="min-w-0 type-heading break-words text-foreground md:truncate">{title}</h1>
        {identifier && (
          <span className="shrink-0 type-body text-muted-foreground tabular-nums">
            {identifier}
          </span>
        )}
        {meta && <div className="flex shrink-0 flex-wrap items-center gap-1.5">{meta}</div>}
        {subline.map((line, i) => (
          <p key={i} className="shrink-0 type-dense text-muted-foreground">
            {line}
          </p>
        ))}
        {children}
      </div>
      {actions && (
        <div className="flex max-w-full min-w-0 shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
      {end && !end.open && <PanelToggle side="end" panel={end} className="-mr-2" />}
    </header>
  );
}
