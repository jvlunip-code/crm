import * as React from 'react';
import { LoaderIcon } from 'lucide-react';

import { Badge, type BadgeTone } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

/**
 * The one status renderer (DESIGN.md › Status is a pill). Domain maps
 * (`lib/status.ts`, `lib/notifications/flag-style.ts`, the Events action map)
 * resolve a label and a `tone`; this draws the tinted pill with dark ink and
 * a 6px dot in the tone's hue. The label is always present, never colour
 * alone. Pass `icon` for outcome pills (replaces the dot) or `spinning` for
 * in-flight states.
 *
 * `variant="dot"` is the table form (Intercom status dot): a 16px dot in the
 * tone's hue with a 4px ring in its soft tint, then the label in body ink.
 * Use it in table cells; pills stay for cards, headers and inline text.
 */
const DOT_RING: Record<BadgeTone, string> = {
  neutral: 'border-status-neutral-bg bg-status-neutral',
  info: 'border-status-info-bg bg-status-info',
  success: 'border-status-success-bg bg-status-success',
  warning: 'border-status-warning-bg bg-status-warning',
  error: 'border-status-error-bg bg-status-error',
  note: 'border-status-note-bg bg-status-note',
};

export function StatusBadge({
  tone,
  children,
  spinning = false,
  dot = true,
  icon,
  variant = 'pill',
  className,
  ...props
}: React.ComponentProps<'span'> & {
  tone: BadgeTone;
  variant?: 'pill' | 'dot';
  /** Show a spinner instead of the dot (in-flight states). */
  spinning?: boolean;
  dot?: boolean;
  /** 12px icon instead of the dot (outcomes: done, failed…). Decorative. */
  icon?: React.ReactNode;
}) {
  if (variant === 'dot' && !spinning && !icon) {
    return (
      <span
        className={cn(
          'inline-flex shrink-0 items-center gap-2 type-table whitespace-nowrap text-foreground',
          className,
        )}
        {...props}
      >
        <span aria-hidden className={cn('size-4 shrink-0 rounded-full border-4', DOT_RING[tone])} />
        {children}
      </span>
    );
  }

  const lead = spinning ? (
    <LoaderIcon className="animate-spin" aria-hidden />
  ) : icon ? (
    <span aria-hidden className="contents">
      {icon}
    </span>
  ) : null;

  return (
    <Badge
      tone={tone}
      dot={dot && !lead}
      className={cn('shrink-0 [&_svg]:pointer-events-none [&_svg]:size-3 [&_svg]:stroke-[2.5]', className)}
      {...props}
    >
      {lead}
      {children}
    </Badge>
  );
}
