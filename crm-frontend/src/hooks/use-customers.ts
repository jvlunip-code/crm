import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { customersApi, type CustomerUpdate, type CustomersPageParams } from '@/lib/api-client';

export function useCustomers(search?: string) {
  return useQuery({
    queryKey: ['customers', { search: search ?? '' }],
    queryFn: () => customersApi.getAll(search),
    placeholderData: keepPreviousData,
  });
}

export function useCustomersPage(params: CustomersPageParams) {
  return useQuery({
    queryKey: ['customers', 'page', params],
    queryFn: () => customersApi.getPage(params),
    placeholderData: keepPreviousData,
  });
}

/**
 * Suggestions for the customer search field. Cached per term (backspacing is
 * instant), previous results stay visible while the next term loads, and a
 * superseded request is aborted. Keyed under ['customers'], so customer
 * mutations invalidate it.
 */
export function useCustomerSuggestions(term: string) {
  const query = term.trim();
  return useQuery({
    queryKey: ['customers', 'suggest', query.toLowerCase()],
    queryFn: ({ signal }) => customersApi.suggest(query, signal),
    enabled: query.length >= 2,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}

export function useCustomer(id: number) {
  return useQuery({
    queryKey: ['customers', id],
    queryFn: () => customersApi.getById(id),
  });
}

export function useCreateCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: customersApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      // Customer totals and Ativos/Inativos counts (header, list tabs, dashboard).
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
  });
}

export function useUpdateCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, updates }: { id: number; updates: CustomerUpdate }) =>
      customersApi.update(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      // Customer totals and Ativos/Inativos counts (header, list tabs, dashboard).
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
  });
}

export function useDeleteCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: customersApi.delete,
    onSuccess: (_data, id) => {
      // Drop the deleted record first so the invalidation below doesn't refetch
      // it (a 404) while its detail page is still mounted.
      queryClient.removeQueries({ queryKey: ['customers', id], exact: true });
      queryClient.removeQueries({ queryKey: ['customer-services', id] });
      queryClient.removeQueries({ queryKey: ['customer-documents', id] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      // Its services cascade away: the cross-customer list and the summary.
      queryClient.invalidateQueries({ queryKey: ['services'] });
      // Customer totals and Ativos/Inativos counts (header, list tabs, dashboard).
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
  });
}
