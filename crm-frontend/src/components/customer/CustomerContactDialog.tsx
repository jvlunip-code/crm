import * as React from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PhoneInput } from '@/components/ui/phone-input';
import { useSaveCustomerContact } from '@/hooks/use-customer-contacts';
import type { CustomerContact, CustomerContactInput } from '@/types';

const EMPTY: CustomerContactInput = { name: '', role: '', phone: '', email: '' };

/**
 * Add or edit a person who answers for the customer: name (required), role,
 * and a phone and/or an email (at least one).
 */
export function CustomerContactDialog({
  customerId,
  contact,
  open,
  onOpenChange,
}: {
  customerId: number;
  /** Edit this contact; omit to add one. */
  contact?: CustomerContact | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const save = useSaveCustomerContact(customerId);
  const [form, setForm] = React.useState<CustomerContactInput>(EMPTY);
  const [error, setError] = React.useState<string | null>(null);

  // Reset the form each time the dialog opens.
  const [wasOpen, setWasOpen] = React.useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setForm(
        contact
          ? { name: contact.name, role: contact.role, phone: contact.phone, email: contact.email }
          : EMPTY,
      );
      setError(null);
    }
  }

  const set = (field: keyof CustomerContactInput, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.phone.trim() && !form.email.trim()) {
      setError('Indique um telefone ou um email.');
      return;
    }
    setError(null);
    try {
      await save.mutateAsync({ id: contact?.id, contact: form });
      toast.success(contact ? 'Contacto atualizado' : 'Contacto adicionado');
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Não foi possível guardar.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-120">
        <DialogHeader>
          <DialogTitle>{contact ? 'Editar contacto' : 'Adicionar contacto'}</DialogTitle>
          <DialogDescription>
            Uma pessoa que responde pelo cliente. Indique um telefone, um email, ou ambos.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel required htmlFor="contact-name">
                Nome
              </FieldLabel>
              <Input
                size="sm"
                id="contact-name"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder="Ex: Rui Silva"
                autoComplete="off"
                required
                autoFocus
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="contact-role">Função</FieldLabel>
              <Input
                size="sm"
                id="contact-role"
                value={form.role}
                onChange={(e) => set('role', e.target.value)}
                placeholder="Ex: Gerente, Contabilista"
                autoComplete="off"
              />
            </Field>
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="contact-phone">Telefone</FieldLabel>
              <PhoneInput
                size="sm"
                id="contact-phone"
                value={form.phone}
                onChange={(v) => set('phone', v)}
              />
            </Field>
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="contact-email">Email</FieldLabel>
              <Input
                size="sm"
                id="contact-email"
                type="email"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                placeholder="nome@empresa.pt"
                autoComplete="off"
              />
            </Field>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-md bg-status-error-bg px-3 py-2 type-dense text-status-error-fg"
            >
              {error}
            </p>
          )}

          <DialogFooter>
            <Button size="sm" type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button size="sm" type="submit" disabled={save.isPending}>
              {save.isPending ? 'A guardar…' : contact ? 'Guardar' : 'Adicionar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
