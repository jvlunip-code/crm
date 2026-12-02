import * as React from 'react';
import {
  Check,
  Mail,
  MapPin,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  UsersRound,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { PhoneInput } from '@/components/ui/phone-input';
import { Switch } from '@/components/ui/switch';
import { ConfirmDeleteDialog } from '@/components/shared/ConfirmDeleteDialog';
import { CopyButton } from '@/components/shared/CopyButton';
import { EmptyState } from '@/components/shared/EmptyState';
import { SectionCard } from '@/components/shared/SectionCard';
import { TagChip } from '@/components/shared/TagChip';
import { CustomerAddressDialog } from '@/components/customer/CustomerAddressDialog';
import { CustomerContactDialog } from '@/components/customer/CustomerContactDialog';
import { CustomerTagsPicker } from '@/components/customer/CustomerTagsPicker';
import { DetailItem, DetailList } from '@/components/customer/DetailList';
import { useCustomerContacts, useDeleteCustomerContact } from '@/hooks/use-customer-contacts';
import { useUpdateCustomer } from '@/hooks/use-customers';
import { useDeleteTarget } from '@/hooks/use-delete-target';
import { cn, formatNif, getStatusLabel } from '@/lib/utils';
import type { Customer, CustomerAddress, CustomerContact } from '@/types';

type EditableField = 'email' | 'phone' | 'company' | 'nif' | 'iban' | 'decisor' | 'segment';

const PHONE_FIELDS: EditableField[] = ['phone'];
const CODE_FIELDS: EditableField[] = ['nif', 'iban'];

/**
 * Side cards are ~300px wide: let the title shrink to its content so a short
 * head action ("Editar") stays on the title row instead of wrapping below.
 */
const SIDE_HEAD = '[&_[data-slot=section-card-header]>div:first-child]:basis-auto';

/** One-line postal address: "Rua X 12, 4700-123 Freguesia, Concelho". */
function formatFullAddress(address: CustomerAddress): string {
  const locality = [address.postalCode, address.parish].filter(Boolean).join(' ');
  return [address.street, locality, address.municipality].filter(Boolean).join(', ');
}

/** Up to two initials for the company tile ("Northwind Foods" → "NF"). */
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const last = words.length > 1 ? words[words.length - 1][0] : '';
  return (words[0][0] + last).toLocaleUpperCase('pt-PT');
}

const empty = <span className="text-muted-foreground">—</span>;

/**
 * The customer detail side column (template `UserDetail` › aside): Contacto,
 * Morada, Empresa and Etiquetas cards. Fields keep inline editing (hover or
 * focus shows the pencil; always visible on touch) and copy buttons.
 * `variant="panel"` drops the card chrome for the customer page's floating
 * aside: flat sections separated by hairlines.
 */
export function CustomerSideCards({
  customer,
  address,
  variant = 'cards',
}: {
  customer: Customer;
  address?: CustomerAddress | null;
  variant?: 'cards' | 'panel';
}) {
  // The aside is narrow: one field per row there (NIF, then Decisor…).
  const detailColumns = variant === 'panel' ? 1 : 2;
  const cardClass =
    variant === 'panel'
      ? 'rounded-none border-0 border-t border-border bg-transparent px-4 pt-5 pb-1'
      : undefined;
  const [addressDialogOpen, setAddressDialogOpen] = React.useState(false);
  const [editingField, setEditingField] = React.useState<EditableField | null>(null);
  const [editValue, setEditValue] = React.useState('');
  const updateCustomer = useUpdateCustomer();

  const startEditing = (field: EditableField) => {
    setEditingField(field);
    setEditValue(customer[field] ?? '');
  };

  const cancelEditing = () => {
    setEditingField(null);
    setEditValue('');
  };

  const saveEdit = async () => {
    if (!editingField) return;
    try {
      await updateCustomer.mutateAsync({
        id: customer.id,
        // Phone columns are non-null text: an empty alternative phone is ''.
        updates: {
          [editingField]: PHONE_FIELDS.includes(editingField) ? editValue : editValue || null,
        },
      });
      toast.success('Dados atualizados com sucesso');
      setEditingField(null);
      setEditValue('');
    } catch {
      toast.error('Erro ao atualizar dados');
    }
  };

  const setStatus = async (checked: boolean) => {
    try {
      await updateCustomer.mutateAsync({
        id: customer.id,
        updates: { status: checked ? 'active' : 'inactive' },
      });
      toast.success(checked ? 'Cliente ativado' : 'Cliente desativado');
    } catch {
      toast.error('Erro ao atualizar estado');
    }
  };

  const renderEditable = (
    field: EditableField,
    label: string,
    display: React.ReactNode,
    options: { copyValue?: string | null; className?: string; srOnlyLabel?: boolean } = {},
  ) => {
    const isEditing = editingField === field;
    const onKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') void saveEdit();
      if (e.key === 'Escape') cancelEditing();
    };

    return (
      <DetailItem
        key={field}
        label={label}
        srOnlyLabel={options.srOnlyLabel && !isEditing}
        // An edit row needs the full card width, even in a two-column grid.
        className={cn('group/field', options.className, isEditing && 'col-span-2')}
      >
        {isEditing ? (
          <div className="flex flex-wrap items-center gap-1">
            {PHONE_FIELDS.includes(field) ? (
              <PhoneInput
                size="sm"
                value={editValue}
                onChange={setEditValue}
                className="min-w-0 flex-1 basis-56"
                aria-label={label}
                autoFocus
                onKeyDown={onKeyDown}
              />
            ) : (
              <Input
                size="sm"
                value={editValue}
                onChange={(e) =>
                  setEditValue(
                    field === 'nif'
                      ? e.target.value.replace(/\D/g, '').slice(0, 9)
                      : e.target.value,
                  )
                }
                className={cn(
                  'min-w-0 flex-1 basis-40',
                  CODE_FIELDS.includes(field) && 'font-mono tabular-nums',
                )}
                maxLength={field === 'nif' ? 9 : undefined}
                inputMode={field === 'nif' ? 'numeric' : undefined}
                type={field === 'email' ? 'email' : 'text'}
                placeholder={field === 'nif' ? '123456789' : undefined}
                aria-label={label}
                autoComplete="off"
                autoFocus
                onKeyDown={onKeyDown}
              />
            )}
            <div className="flex shrink-0 items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => void saveEdit()}
                disabled={updateCustomer.isPending}
                aria-label="Guardar"
              >
                <Check />
              </Button>
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={cancelEditing}
                disabled={updateCustomer.isPending}
                aria-label="Cancelar"
              >
                <X />
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex min-h-7 items-center gap-1">
            <div className="flex min-w-0 flex-1 items-center gap-1">
              <div className="min-w-0 break-words">{display}</div>
              {options.copyValue && <CopyButton value={options.copyValue} label={label} />}
            </div>
            <Button
              variant="ghost"
              size="icon-xs"
              className="shrink-0 text-muted-foreground opacity-0 group-hover/field:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
              onClick={() => startEditing(field)}
              aria-label={`Editar ${label}`}
            >
              <Pencil />
            </Button>
          </div>
        )}
      </DetailItem>
    );
  };

  const phoneLink = (phone: string | undefined) =>
    phone ? (
      <a href={`tel:${phone}`} className="tabular-nums hover:underline">
        {phone}
      </a>
    ) : (
      empty
    );

  return (
    <>
      <SectionCard className={cardClass} size="side" title="Contacto">
        <DetailList>
          {renderEditable(
            'email',
            'Email',
            customer.email ? (
              <a
                href={`mailto:${customer.email}`}
                className="text-link transition-colors hover:text-link-hover"
              >
                {customer.email}
              </a>
            ) : (
              empty
            ),
            { copyValue: customer.email },
          )}
          {renderEditable('phone', 'Telefone', phoneLink(customer.phone), {
            copyValue: customer.phone,
          })}
        </DetailList>
      </SectionCard>

      <ContactPeopleCard customerId={customer.id} className={cn(SIDE_HEAD, cardClass)} />

      <SectionCard
        className={cn(SIDE_HEAD, cardClass)}
        size="side"
        title="Morada"
        action={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setAddressDialogOpen(true)}
            aria-label={address ? 'Editar morada' : 'Adicionar morada'}
          >
            {address ? <Pencil aria-hidden /> : <Plus aria-hidden />}
            {address ? 'Editar' : 'Adicionar'}
          </Button>
        }
      >
        {address ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-1">
              <p className="min-w-0 flex-1 type-body break-words text-foreground">
                {formatFullAddress(address)}
              </p>
              <CopyButton value={formatFullAddress(address)} label="Morada" />
            </div>
            <DetailList columns={detailColumns}>
              <DetailItem label="Código postal">
                {address.postalCode ? (
                  <span className="tabular-nums">{address.postalCode}</span>
                ) : (
                  empty
                )}
              </DetailItem>
              <DetailItem label="Freguesia ou localidade">{address.parish || empty}</DetailItem>
              <DetailItem label="Concelho">{address.municipality || empty}</DetailItem>
              <DetailItem label="Distrito">{address.district || empty}</DetailItem>
            </DetailList>
          </div>
        ) : (
          <EmptyState size="sm" icon={<MapPin />} title="Sem morada registada" className="py-4" />
        )}
      </SectionCard>

      <SectionCard className={cardClass} size="side" title="Empresa">
        <DetailList columns={detailColumns}>
          {renderEditable(
            'company',
            'Empresa',
            customer.company ? (
              <span className="flex min-w-0 items-center gap-3">
                <Avatar size="tile" fill={4} aria-hidden>
                  <AvatarFallback>{initialsOf(customer.company)}</AvatarFallback>
                </Avatar>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-medium break-words">{customer.company}</span>
                  {customer.segment && (
                    <span className="type-dense text-muted-foreground">{customer.segment}</span>
                  )}
                </span>
              </span>
            ) : (
              <span className="text-muted-foreground">Sem empresa</span>
            ),
            { className: 'col-span-2', srOnlyLabel: true },
          )}
          {renderEditable(
            'nif',
            'NIF',
            customer.nif ? <span className="type-mono">{formatNif(customer.nif)}</span> : empty,
            { copyValue: customer.nif },
          )}
          {renderEditable('decisor', 'Decisor', customer.decisor || empty)}
          {renderEditable('segment', 'Segmento', customer.segment || empty)}
          <DetailItem label="Estado">
            <label className="flex min-h-7 w-fit cursor-pointer items-center gap-2">
              <Switch
                checked={customer.status === 'active'}
                onCheckedChange={(checked: boolean) => void setStatus(checked)}
                disabled={updateCustomer.isPending}
              />
              {getStatusLabel(customer.status)}
            </label>
          </DetailItem>
          {renderEditable(
            'iban',
            'IBAN',
            customer.iban ? <span className="type-mono break-all">{customer.iban}</span> : empty,
            { copyValue: customer.iban, className: 'col-span-2' },
          )}
        </DetailList>
      </SectionCard>

      <SectionCard className={cardClass} size="side" title="Etiquetas">
        <div className="flex flex-wrap items-center gap-2">
          {customer.tags.map((tag) => (
            <TagChip key={tag.id} tag={tag} />
          ))}
          <CustomerTagsPicker customer={customer} />
        </div>
      </SectionCard>

      <CustomerAddressDialog
        customerId={customer.id}
        address={address}
        open={addressDialogOpen}
        onOpenChange={setAddressDialogOpen}
      />
    </>
  );
}

/**
 * "Pessoas de contacto": the people who answer for the customer (manager,
 * accountant…), each with a role, a phone and/or an email. Add / edit in a
 * dialog, delete with confirmation.
 */
function ContactPeopleCard({ customerId, className }: { customerId: number; className?: string }) {
  const { data: contacts, isLoading } = useCustomerContacts(customerId);
  const deleteContact = useDeleteCustomerContact(customerId);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<CustomerContact | null>(null);
  const pendingDelete = useDeleteTarget<CustomerContact>();

  const openDialog = (contact: CustomerContact | null) => {
    setEditing(contact);
    setDialogOpen(true);
  };

  return (
    <SectionCard
      className={className}
      size="side"
      title="Pessoas de contacto"
      action={
        <Button
          variant="ghost"
          size="icon-sm"
          className="-mr-2 -my-1"
          onClick={() => openDialog(null)}
          aria-label="Adicionar contacto"
          title="Adicionar contacto"
        >
          <Plus aria-hidden />
        </Button>
      }
    >
      {isLoading ? null : contacts && contacts.length > 0 ? (
        <ul className="flex flex-col">
          {contacts.map((contact) => (
            <li
              key={contact.id}
              className="flex flex-col gap-1 border-t border-border py-3 first:border-t-0 first:pt-0 last:pb-0"
            >
              <div className="flex items-start gap-2">
                <div className="flex min-w-0 flex-1 flex-col">
                  <span
                    className={cn(
                      'type-body font-medium break-words',
                      contact.name ? 'text-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {contact.name || 'Sem nome'}
                  </span>
                  {contact.role && (
                    <span className="type-caption break-words text-muted-foreground">
                      {contact.role}
                    </span>
                  )}
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      className="-mr-1 shrink-0 text-muted-foreground"
                      aria-label={`Ações para ${contact.name || 'contacto sem nome'}`}
                    >
                      <MoreHorizontal />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-36">
                    <DropdownMenuItem onClick={() => openDialog(contact)}>Editar</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => pendingDelete.request(contact)}
                    >
                      Eliminar
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              {contact.phone && (
                <div className="flex min-w-0 items-center gap-1.5 type-body">
                  <Phone aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
                  <a href={`tel:${contact.phone}`} className="tabular-nums hover:underline">
                    {contact.phone}
                  </a>
                  <CopyButton value={contact.phone} label={`Telefone de ${contact.name}`} />
                </div>
              )}
              {contact.email && (
                <div className="flex min-w-0 items-center gap-1.5 type-body">
                  <Mail aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
                  <a
                    href={`mailto:${contact.email}`}
                    className="min-w-0 truncate text-link transition-colors hover:text-link-hover"
                  >
                    {contact.email}
                  </a>
                  <CopyButton value={contact.email} label={`Email de ${contact.name}`} />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          size="sm"
          icon={<UsersRound />}
          title="Sem pessoas de contacto"
          className="py-4"
        />
      )}

      <CustomerContactDialog
        customerId={customerId}
        contact={editing}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      />
      <ConfirmDeleteDialog
        open={pendingDelete.open}
        onOpenChange={pendingDelete.setOpen}
        title={`Eliminar ${pendingDelete.target?.name ?? 'contacto'}?`}
        description="O contacto será eliminado permanentemente. O telefone principal do cliente não é afetado."
        confirmLabel="Eliminar contacto"
        onConfirm={async () => {
          if (!pendingDelete.target) return;
          await deleteContact.mutateAsync(pendingDelete.target.id);
          toast.success('Contacto eliminado');
        }}
      />
    </SectionCard>
  );
}
