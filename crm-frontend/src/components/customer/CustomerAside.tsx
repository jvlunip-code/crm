import * as React from 'react';
import { FileText, NotebookPen, Package, type LucideIcon } from 'lucide-react';
import { InitialsAvatar } from '@/components/shared/InitialsAvatar';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { getStatusTone } from '@/lib/status';
import { cn, formatNif, getStatusLabel } from '@/lib/utils';
import type { Customer } from '@/types';
import { RECORD_LABELS, RECORD_TABS, type RecordTab } from '@/components/customer/record-tabs';

const RECORD_ICONS: Record<RecordTab, LucideIcon> = {
  servicos: Package,
  documentos: FileText,
  notas: NotebookPen,
};

const COUNT = new Intl.NumberFormat('pt-PT');

/**
 * Secondary floating sidebar of the customer page (Intercom structure): the
 * customer's identity as the panel title, then the record sections as 32px
 * nav items (active = white pill with a soft lift) with trailing counts.
 * Selecting one swaps the records card in the main panel (`?tab=`). The
 * contact / address / company / tag sections follow as `children`.
 */
export function CustomerAside({
  customer,
  tab,
  onTabChange,
  counts,
  children,
}: {
  customer: Customer;
  tab: RecordTab;
  onTabChange: (tab: RecordTab) => void;
  /** `null` while loading. */
  counts: Record<RecordTab, number | null>;
  /** Detail sections under the nav (`CustomerSideCards variant="panel"`). */
  children?: React.ReactNode;
}) {
  const navLabelId = React.useId();

  // Many legacy companies carry the customer's own name: don't repeat it.
  const company =
    customer.company && customer.company.trim().toLowerCase() !== customer.name.trim().toLowerCase()
      ? customer.company
      : null;
  const subline = [company, customer.nif ? `NIF ${formatNif(customer.nif)}` : null].filter(Boolean);

  return (
    <div className="flex flex-col gap-6 py-4">
      {/* Identity: the header bar carries the name below 768px. */}
      <div className="hidden flex-col items-start gap-3 px-4 md:flex">
        <InitialsAvatar name={customer.name} id={customer.id} size="lg" />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="type-heading-sm break-words text-foreground">{customer.name}</p>
          {subline.length > 0 && (
            <p className="type-dense break-words text-muted-foreground">{subline.join(' · ')}</p>
          )}
        </div>
        <StatusBadge tone={getStatusTone(customer.status)}>
          {getStatusLabel(customer.status)}
        </StatusBadge>
      </div>

      <nav aria-labelledby={navLabelId} className="flex flex-col px-3">
        <p id={navLabelId} className="px-3 pb-1.5 type-caption text-sidebar-group-label">
          Registos
        </p>
        <ul className="flex flex-col gap-0.5">
          {RECORD_TABS.map((key) => {
            const Icon = RECORD_ICONS[key];
            const active = key === tab;
            const count = counts[key];
            return (
              <li key={key}>
                <button
                  type="button"
                  onClick={() => onTabChange(key)}
                  aria-current={active ? 'true' : undefined}
                  className={cn(
                    'flex h-8 w-full cursor-pointer items-center gap-3 rounded-sm px-3 text-left type-nav text-sidebar-foreground transition-colors hover:bg-sidebar-hover',
                    active && 'bg-card font-medium text-foreground shadow-soft hover:bg-card',
                  )}
                >
                  <Icon aria-hidden className="size-4 shrink-0 stroke-[1.75]" />
                  <span className="min-w-0 flex-1 truncate">{RECORD_LABELS[key]}</span>
                  {count !== null && (
                    <span className="type-dense text-muted-foreground tabular-nums">
                      {COUNT.format(count)}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {children && <div className="flex flex-col">{children}</div>}
    </div>
  );
}
