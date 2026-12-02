import * as React from 'react';
import { ChevronRight, MapPin, MoreHorizontal, Package, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmDeleteDialog } from '@/components/shared/ConfirmDeleteDialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import type { ServiceDialogTarget } from '@/components/customer/CustomerServiceDialog';
import { useDeleteCustomerService } from '@/hooks/use-customer-services';
import { useDeleteTarget } from '@/hooks/use-delete-target';
import { serviceEndUrgency, todayInLisbon } from '@/lib/status';
import { cn, formatServiceDate } from '@/lib/utils';
import type { CustomerService } from '@/types';

interface CustomerServicesTabProps {
  customerId: number;
  services: CustomerService[];
  isLoading?: boolean;
  /** Opens the page's service dialog (create, sub-service, edit or duplicate). */
  onOpenServiceDialog: (target: ServiceDialogTarget) => void;
}

const formatMoney = (valor: number, moeda: string) =>
  new Intl.NumberFormat('pt-PT', { style: 'currency', currency: moeda }).format(valor);

/** Small "label value" pill for a service's reference fields. */
function Pill({
  label,
  mono = false,
  children,
}: {
  label: string;
  mono?: boolean;
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex h-6 max-w-full min-w-0 items-center gap-1.5 rounded-full border border-border bg-background px-2.5 type-dense">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className={cn('min-w-0 truncate text-foreground', mono && 'tabular-nums')}>
        {children}
      </span>
    </span>
  );
}

/**
 * Services as cards inside the detail page's records card (no sideways
 * scroll): access number, tarifário, monthly value and menu on top; then
 * pills for the operator, the end date (tinted when it ends soon; none when
 * there is no date) and only the filled-in reference fields; the address on
 * one line. Sub-services fold
 * inside their parent card behind a "N sub-serviços · total" row.
 */
export function CustomerServicesTab({
  customerId,
  services,
  isLoading,
  onOpenServiceDialog,
}: CustomerServicesTabProps) {
  const [expandedRows, setExpandedRows] = React.useState<Set<number>>(new Set());
  const deleteService = useDeleteCustomerService();
  const today = todayInLisbon();

  const parentServices = services.filter((s) => !s.parentId);
  const getChildren = (parentId: number) => services.filter((s) => s.parentId === parentId);

  const toggleExpand = (id: number) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const pendingDelete = useDeleteTarget<CustomerService>();
  const pendingChildren = pendingDelete.target ? getChildren(pendingDelete.target.id).length : 0;
  const confirmDelete = async () => {
    if (!pendingDelete.target) return;
    await deleteService.mutateAsync({ id: pendingDelete.target.id, customerId });
    toast.success('Serviço eliminado');
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3 px-6 py-5" aria-busy>
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-6 w-full" />
        ))}
      </div>
    );
  }

  if (parentServices.length === 0) {
    return (
      <EmptyState
        icon={<Package />}
        title="Sem serviços"
        description="Registe o primeiro serviço contratado por este cliente."
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenServiceDialog({ mode: 'create' })}
          >
            <Plus aria-hidden />
            Criar primeiro serviço
          </Button>
        }
      />
    );
  }

  const renderMenu = (service: CustomerService, isChild: boolean) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="-mr-1.5 shrink-0"
          aria-label={`Ações para ${service.acesso}`}
        >
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onClick={() => onOpenServiceDialog({ mode: 'edit', service })}>
          Editar
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onOpenServiceDialog({ mode: 'duplicate', service })}>
          Duplicar
        </DropdownMenuItem>
        {!isChild && (
          <DropdownMenuItem
            onClick={() => onOpenServiceDialog({ mode: 'create', parentId: service.id })}
          >
            Adicionar sub-serviço
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => pendingDelete.request(service)}>
          Eliminar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  /** End date as a pill: tinted when it ends soon or has ended. */
  const endPill = (service: CustomerService) => {
    if (!service.dataFim) return null;
    const urgency = serviceEndUrgency(service.dataFim, today);
    if (urgency?.urgent) {
      return (
        <StatusBadge tone={urgency.tone}>
          {formatServiceDate(service.dataFim)} · {urgency.label}
        </StatusBadge>
      );
    }
    return <Pill label="Fim">{formatServiceDate(service.dataFim)}</Pill>;
  };

  /** Reference fields as pills, only the ones that are filled in. */
  const refPills = (service: CustomerService) =>
    [
      service.conta && (
        <Pill key="conta" label="Conta" mono>
          {service.conta}
        </Pill>
      ),
      service.cvp && (
        <Pill key="cvp" label="CVP" mono>
          {service.cvp}
        </Pill>
      ),
      service.numClient && (
        <Pill key="cliente" label="Nº cliente" mono>
          {service.numClient}
        </Pill>
      ),
      service.numServico && (
        <Pill key="servico" label="Nº serviço" mono>
          {service.numServico}
        </Pill>
      ),
    ].filter(Boolean);

  const value = (service: CustomerService) => (
    <span className="shrink-0 type-section whitespace-nowrap text-foreground tabular-nums">
      {formatMoney(service.valor, service.moeda)}
      <span className="font-normal text-muted-foreground">/mês</span>
    </span>
  );

  const renderCard = (service: CustomerService) => {
    const children = getChildren(service.id);
    const isExpanded = expandedRows.has(service.id);
    const pills = refPills(service);

    return (
      <li
        key={service.id}
        className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:border-border-strong"
      >
        <div className="flex items-start gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="type-mono font-medium text-foreground">{service.acesso}</span>
            <p
              className={cn(
                'min-w-0 type-dense break-words',
                service.tarifario ? 'text-foreground-secondary' : 'text-foreground-tertiary',
              )}
            >
              {service.tarifario || 'Sem tarifário'}
            </p>
          </div>
          {value(service)}
          {renderMenu(service, false)}
        </div>

        {(service.operadora || service.dataFim || pills.length > 0) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {service.operadora && <Badge tone="chip">{service.operadora}</Badge>}
            {endPill(service)}
            {pills}
          </div>
        )}

        {service.morada && (
          <p
            className="flex min-w-0 items-center gap-1.5 type-dense text-muted-foreground"
            title={service.morada}
          >
            <MapPin aria-hidden className="size-3.5 shrink-0" />
            <span className="truncate">{service.morada}</span>
          </p>
        )}

        {children.length > 0 && (
          <div className="-mx-4 -mb-4 border-t border-border">
            <button
              type="button"
              onClick={() => toggleExpand(service.id)}
              aria-expanded={isExpanded}
              className="flex w-full cursor-pointer items-center gap-1.5 px-4 py-2.5 text-left type-dense text-foreground-secondary transition-colors hover:bg-background"
            >
              <ChevronRight
                aria-hidden
                className={cn('size-4 transition-transform', isExpanded && 'rotate-90')}
              />
              {children.length} sub-serviço{children.length === 1 ? '' : 's'}
              <span className="ml-auto tabular-nums">
                {formatMoney(
                  children.reduce((sum, c) => sum + c.valor, 0),
                  service.moeda,
                )}
                <span className="text-muted-foreground">/mês</span>
              </span>
            </button>
            {isExpanded && (
              <ul className="flex flex-col border-t border-border bg-background">
                {children.map((child) => (
                  <li
                    key={child.id}
                    className="flex flex-col gap-2 border-b border-border px-4 py-3 last:border-b-0 last:rounded-b-lg"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="type-mono text-foreground">{child.acesso}</span>
                        {child.tarifario && (
                          <span className="type-dense break-words text-foreground-secondary">
                            {child.tarifario}
                          </span>
                        )}
                      </div>
                      {value(child)}
                      {renderMenu(child, true)}
                    </div>
                    {(child.operadora || child.dataFim || refPills(child).length > 0) && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {child.operadora && <Badge tone="chip">{child.operadora}</Badge>}
                        {endPill(child)}
                        {refPills(child)}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </li>
    );
  };

  return (
    <>
      <ul
        aria-label="Serviços"
        className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] items-start gap-3 p-4"
      >
        {parentServices.map(renderCard)}
      </ul>

      <ConfirmDeleteDialog
        open={pendingDelete.open}
        onOpenChange={pendingDelete.setOpen}
        title={`Eliminar o serviço ${pendingDelete.target?.acesso ?? ''}?`}
        description={
          pendingChildren > 0
            ? `O serviço e os seus ${pendingChildren} sub-serviço${pendingChildren === 1 ? '' : 's'} serão eliminados permanentemente.`
            : 'O serviço será eliminado permanentemente.'
        }
        confirmLabel="Eliminar serviço"
        onConfirm={confirmDelete}
      />
    </>
  );
}
