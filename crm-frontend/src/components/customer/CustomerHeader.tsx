import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Mail, MoreHorizontal, Pencil, Phone, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ConfirmDeleteDialog } from '@/components/shared/ConfirmDeleteDialog';
import { CustomerDialog } from '@/components/customer/CustomerDialog';
import { useDeleteCustomer } from '@/hooks/use-customers';
import type { Customer } from '@/types';

interface CustomerActionsProps {
  customer: Customer;
  /** Opens the page's service dialog in create mode. */
  onNewService: () => void;
}

/**
 * Customer page actions for the header bar: email / call, edit, the
 * "Mais ações" menu (delete: confirms, then returns to the customers list),
 * and "Novo serviço". Owns the edit and delete dialogs.
 */
export function CustomerActions({ customer, onNewService }: CustomerActionsProps) {
  const [editOpen, setEditOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const navigate = useNavigate();
  const deleteCustomer = useDeleteCustomer();

  const confirmDelete = async () => {
    await deleteCustomer.mutateAsync(customer.id);
    toast.success('Cliente eliminado');
    navigate('/customers', { replace: true });
  };

  return (
    <>
      {customer.email && (
        <Button variant="outline" size="icon-sm" asChild>
          <a href={`mailto:${customer.email}`} aria-label="Enviar email" title="Enviar email">
            <Mail aria-hidden />
          </a>
        </Button>
      )}
      {customer.phone && (
        <Button variant="outline" size="icon-sm" asChild>
          <a href={`tel:${customer.phone}`} aria-label="Ligar" title="Ligar">
            <Phone aria-hidden />
          </a>
        </Button>
      )}
      <Button
        variant="outline"
        size="icon-sm"
        onClick={() => setEditOpen(true)}
        aria-label="Editar cliente"
        title="Editar cliente"
      >
        <Pencil aria-hidden />
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon-sm" aria-label="Mais ações" title="Mais ações">
            <MoreHorizontal aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem variant="destructive" onSelect={() => setDeleteOpen(true)}>
            <Trash2 aria-hidden />
            Eliminar cliente
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Button size="sm" onClick={onNewService}>
        <Plus aria-hidden />
        Novo serviço
      </Button>

      <CustomerDialog customer={customer} open={editOpen} onOpenChange={setEditOpen} />
      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Eliminar ${customer.name}?`}
        description="O cliente e todos os seus serviços, documentos, contactos e morada serão eliminados permanentemente. Esta ação não pode ser anulada."
        confirmLabel="Eliminar cliente"
        onConfirm={confirmDelete}
      />
    </>
  );
}
