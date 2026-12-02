import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { customerContactsApi } from '@/lib/api-client';
import type { CustomerContactInput } from '@/types';

const key = (customerId: number) => ['customer-contacts', customerId];

export function useCustomerContacts(customerId: number) {
  return useQuery({
    queryKey: key(customerId),
    queryFn: () => customerContactsApi.list(customerId),
    enabled: !!customerId,
  });
}

export function useSaveCustomerContact(customerId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, contact }: { id?: number; contact: CustomerContactInput }) =>
      id
        ? customerContactsApi.update(customerId, id, contact)
        : customerContactsApi.create(customerId, contact),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: key(customerId) });
      // A contact's phone is searchable: refresh customer search results.
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });
}

export function useDeleteCustomerContact(customerId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => customerContactsApi.delete(customerId, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: key(customerId) });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });
}
