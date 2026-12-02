import type {
  Customer,
  CustomerService,
  CustomerDocument,
  CustomerAddress,
  DashboardSummary,
  Notification,
  ServiceEndingFilter,
  ServiceListItem,
  Tag,
  TagColor,
  User,
  CustomerContact,
  CustomerContactInput,
} from '@/types';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

// CSRF token handling for Django session authentication
function getCsrfToken(): string | null {
  const match = document.cookie.match(/csrftoken=([^;]+)/);
  return match ? match[1] : null;
}

async function fetchWithAuth(url: string, options: RequestInit = {}): Promise<Response> {
  const csrfToken = getCsrfToken();

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (csrfToken && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(options.method || 'GET')) {
    (headers as Record<string, string>)['X-CSRFToken'] = csrfToken;
  }

  const response = await fetch(`${API_BASE_URL}${url}`, {
    ...options,
    headers,
    credentials: 'include', // Include cookies for session auth
  });

  if (response.status === 401) {
    window.location.href = '/login';
    throw new Error('Sessão expirada');
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    // DRF: {"detail": "..."} or field errors like {"name": ["..."]}.
    const fieldError = Object.values(error as Record<string, unknown>)
      .flat()
      .find((v): v is string => typeof v === 'string');
    throw new Error(error.detail || fieldError || `HTTP ${response.status}`);
  }

  return response;
}

// Pagination response type from DRF
export type PaginatedResponse<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

// Transform functions for snake_case <-> camelCase
function snakeToCamel(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

function camelToSnake(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

function transformKeys<T>(obj: unknown, transformer: (key: string) => string): T {
  if (Array.isArray(obj)) {
    return obj.map((item) => transformKeys(item, transformer)) as T;
  }
  if (obj !== null && typeof obj === 'object') {
    return Object.fromEntries(
      Object.entries(obj as Record<string, unknown>).map(([key, value]) => [
        transformer(key),
        transformKeys(value, transformer),
      ]),
    ) as T;
  }
  return obj as T;
}

function toFrontend<T>(data: unknown): T {
  return transformKeys<T>(data, snakeToCamel);
}

function toBackend<T>(data: unknown): T {
  return transformKeys<T>(data, camelToSnake);
}

// Customer API types for backend
type BackendCustomer = {
  id: number;
  name: string;
  email: string;
  phone: string;
  company: string;
  nif: string | null;
  iban: string | null;
  status: 'active' | 'inactive';
  created_at: string;
};

type BackendCustomerService = {
  id: number;
  customer: number;
  parent: number | null;
  acesso: string;
  tarifario: string;
  operadora: string;
  valor: string; // Decimal comes as string from DRF
  moeda: 'EUR';
  conta: string;
  cvp: string;
  data_fim: string | null;
  num_client: string;
  num_servico: string;
  morada: string;
  observacoes: string;
  created_at: string;
  children?: BackendCustomerService[];
};

// Transform CustomerService from backend format
function transformCustomerService(
  service: BackendCustomerService,
  customerId: number,
): CustomerService {
  const transformed: CustomerService = {
    id: service.id,
    customerId: customerId,
    parentId: service.parent ?? undefined,
    acesso: service.acesso,
    tarifario: service.tarifario,
    operadora: service.operadora,
    valor: parseFloat(service.valor),
    moeda: service.moeda,
    conta: service.conta,
    cvp: service.cvp,
    dataFim: service.data_fim,
    numClient: service.num_client,
    numServico: service.num_servico,
    morada: service.morada ?? '',
    observacoes: service.observacoes,
    createdAt: service.created_at,
  };
  return transformed;
}

// Flatten nested services (parent with children) into flat array
function flattenServices(
  services: BackendCustomerService[],
  customerId: number,
): CustomerService[] {
  const result: CustomerService[] = [];
  for (const service of services) {
    result.push(transformCustomerService(service, customerId));
    if (service.children && service.children.length > 0) {
      for (const child of service.children) {
        result.push(transformCustomerService(child, customerId));
      }
    }
  }
  return result;
}

export type CustomersPage = {
  items: Customer[];
  count: number;
  hasNext: boolean;
  hasPrevious: boolean;
};

export type CustomerSuggestion = Pick<
  Customer,
  'id' | 'name' | 'company' | 'nif' | 'email' | 'phone' | 'status'
>;

export type CustomerSuggestions = {
  results: CustomerSuggestion[];
  /** True when nothing matched exactly and these come from the typo-tolerant fallback. */
  fuzzy: boolean;
};

export type CustomerUpdate = Partial<Omit<Customer, 'tags'>> & { tagIds?: number[] };

export type CustomersPageParams = {
  search?: string;
  tag?: number;
  status?: 'active' | 'inactive';
  ordering?: string;
  page?: number;
};

// Customers API
export const customersApi = {
  // Single server-side page (10 by default) — use for list screens.
  getPage: async (params: CustomersPageParams = {}): Promise<CustomersPage> => {
    const qs = new URLSearchParams();
    const trimmed = params.search?.trim();
    if (trimmed) qs.set('search', trimmed);
    if (params.tag) qs.set('tag', String(params.tag));
    if (params.status) qs.set('status', params.status);
    if (params.ordering) qs.set('ordering', params.ordering);
    if (params.page && params.page > 1) qs.set('page', String(params.page));
    const suffix = qs.size > 0 ? `?${qs.toString()}` : '';
    const response = await fetchWithAuth(`/customers/${suffix}`);
    const data: PaginatedResponse<BackendCustomer> = await response.json();
    return {
      items: data.results.map((c) => toFrontend<Customer>(c)),
      count: data.count,
      hasNext: data.next !== null,
      hasPrevious: data.previous !== null,
    };
  },

  // Search-as-you-type: best matches for `query` (backend requires ≥ 2 chars).
  suggest: async (query: string, signal?: AbortSignal): Promise<CustomerSuggestions> => {
    const response = await fetchWithAuth(
      `/customers/suggest/?q=${encodeURIComponent(query.trim())}`,
      { signal },
    );
    return response.json();
  },

  getAll: async (search?: string): Promise<Customer[]> => {
    // Fetch all pages
    let allCustomers: Customer[] = [];
    const trimmed = search?.trim();
    let url = trimmed ? `/customers/?search=${encodeURIComponent(trimmed)}` : '/customers/';

    while (url) {
      const response = await fetchWithAuth(url);
      const data: PaginatedResponse<BackendCustomer> = await response.json();
      allCustomers = [...allCustomers, ...data.results.map((c) => toFrontend<Customer>(c))];

      // Handle next page URL (extract path from full URL)
      if (data.next) {
        const nextUrl = new URL(data.next);
        url = nextUrl.pathname + nextUrl.search;
        // Remove /api prefix if present since fetchWithAuth adds it
        url = url.replace(/^\/api/, '');
      } else {
        url = '';
      }
    }

    return allCustomers;
  },

  getById: async (id: number): Promise<Customer | undefined> => {
    try {
      const response = await fetchWithAuth(`/customers/${id}/`);
      const data: BackendCustomer = await response.json();
      return toFrontend<Customer>(data);
    } catch {
      return undefined;
    }
  },

  create: async (customer: Omit<Customer, 'id' | 'createdAt' | 'tags'>): Promise<Customer> => {
    const response = await fetchWithAuth('/customers/', {
      method: 'POST',
      body: JSON.stringify(toBackend(customer)),
    });
    const data: BackendCustomer = await response.json();
    return toFrontend<Customer>(data);
  },

  // `tagIds` replaces the customer's tags (sent as tag_ids).
  update: async (id: number, updates: CustomerUpdate): Promise<Customer> => {
    const response = await fetchWithAuth(`/customers/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(toBackend(updates)),
    });
    const data: BackendCustomer = await response.json();
    return toFrontend<Customer>(data);
  },

  delete: async (id: number): Promise<void> => {
    await fetchWithAuth(`/customers/${id}/`, {
      method: 'DELETE',
    });
  },
};

// Customer Services API
export const customerServicesApi = {
  getByCustomerId: async (customerId: number): Promise<CustomerService[]> => {
    let allServices: CustomerService[] = [];
    let url = `/customers/${customerId}/services/`;

    while (url) {
      const response = await fetchWithAuth(url);
      const data: PaginatedResponse<BackendCustomerService> = await response.json();
      allServices = [...allServices, ...flattenServices(data.results, customerId)];

      if (data.next) {
        const nextUrl = new URL(data.next);
        url = nextUrl.pathname + nextUrl.search;
        url = url.replace(/^\/api/, '');
      } else {
        url = '';
      }
    }

    return allServices;
  },

  create: async (service: Omit<CustomerService, 'id' | 'createdAt'>): Promise<CustomerService> => {
    const backendPayload = {
      parent: service.parentId ?? null,
      acesso: service.acesso,
      tarifario: service.tarifario,
      operadora: service.operadora,
      valor: service.valor.toString(),
      moeda: service.moeda,
      conta: service.conta,
      cvp: service.cvp,
      data_fim: service.dataFim || null,
      num_client: service.numClient,
      num_servico: service.numServico,
      morada: service.morada,
      observacoes: service.observacoes,
    };

    const response = await fetchWithAuth(`/customers/${service.customerId}/services/`, {
      method: 'POST',
      body: JSON.stringify(backendPayload),
    });
    const data: BackendCustomerService = await response.json();
    return transformCustomerService(data, service.customerId);
  },

  update: async (
    id: number,
    updates: Partial<CustomerService>,
    customerId: number,
  ): Promise<CustomerService> => {
    const backendPayload: Record<string, unknown> = {};

    if (updates.parentId !== undefined) backendPayload.parent = updates.parentId ?? null;
    if (updates.acesso !== undefined) backendPayload.acesso = updates.acesso;
    if (updates.tarifario !== undefined) backendPayload.tarifario = updates.tarifario;
    if (updates.operadora !== undefined) backendPayload.operadora = updates.operadora;
    if (updates.valor !== undefined) backendPayload.valor = updates.valor.toString();
    if (updates.moeda !== undefined) backendPayload.moeda = updates.moeda;
    if (updates.conta !== undefined) backendPayload.conta = updates.conta;
    if (updates.cvp !== undefined) backendPayload.cvp = updates.cvp;
    if (updates.dataFim !== undefined) backendPayload.data_fim = updates.dataFim || null;
    if (updates.numClient !== undefined) backendPayload.num_client = updates.numClient;
    if (updates.numServico !== undefined) backendPayload.num_servico = updates.numServico;
    if (updates.morada !== undefined) backendPayload.morada = updates.morada;
    if (updates.observacoes !== undefined) backendPayload.observacoes = updates.observacoes;

    const response = await fetchWithAuth(`/customers/${customerId}/services/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(backendPayload),
    });
    const data: BackendCustomerService = await response.json();
    return transformCustomerService(data, customerId);
  },

  delete: async (id: number, customerId: number): Promise<void> => {
    await fetchWithAuth(`/customers/${customerId}/services/${id}/`, {
      method: 'DELETE',
    });
  },
};

// Customer Documents API
export const customerDocumentsApi = {
  getByCustomerId: async (customerId: number): Promise<CustomerDocument[]> => {
    const response = await fetchWithAuth(`/customers/${customerId}/documents/`);
    const data: CustomerDocument[] = await response.json();
    return data;
  },

  upload: async (file: File, customerId: number): Promise<CustomerDocument> => {
    const csrfToken = getCsrfToken();
    const formData = new FormData();
    formData.append('file', file);

    const headers: HeadersInit = {};
    if (csrfToken) {
      headers['X-CSRFToken'] = csrfToken;
    }

    const response = await fetch(`${API_BASE_URL}/customers/${customerId}/documents/`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Upload failed' }));
      throw new Error(error.detail || error.file?.[0] || `HTTP ${response.status}`);
    }

    return response.json();
  },

  delete: async (id: number, customerId: number): Promise<void> => {
    await fetchWithAuth(`/customers/${customerId}/documents/${id}/`, {
      method: 'DELETE',
    });
  },

  getDownloadUrl: (customerId: number, documentId: number): string => {
    return `${API_BASE_URL}/customers/${customerId}/documents/${documentId}/download/`;
  },
};

// Customer Address API
export const customerAddressApi = {
  getByCustomerId: async (customerId: number): Promise<CustomerAddress | null> => {
    try {
      const response = await fetchWithAuth(`/customers/${customerId}/address/`);
      const data = await response.json();
      return toFrontend<CustomerAddress>(data);
    } catch {
      return null;
    }
  },

  upsert: async (address: Omit<CustomerAddress, 'id'>): Promise<CustomerAddress> => {
    const response = await fetchWithAuth(`/customers/${address.customerId}/address/`, {
      method: 'PUT',
      body: JSON.stringify(toBackend(address)),
    });
    const data = await response.json();
    return toFrontend<CustomerAddress>(data);
  },

  delete: async (customerId: number): Promise<void> => {
    await fetchWithAuth(`/customers/${customerId}/address/`, {
      method: 'DELETE',
    });
  },
};

// People who answer for a customer (unpaginated list).
export const customerContactsApi = {
  list: async (customerId: number): Promise<CustomerContact[]> => {
    const response = await fetchWithAuth(`/customers/${customerId}/contacts/`);
    return toFrontend<CustomerContact[]>(await response.json());
  },
  create: async (customerId: number, contact: CustomerContactInput): Promise<CustomerContact> => {
    const response = await fetchWithAuth(`/customers/${customerId}/contacts/`, {
      method: 'POST',
      body: JSON.stringify(contact),
    });
    return toFrontend<CustomerContact>(await response.json());
  },
  update: async (
    customerId: number,
    id: number,
    contact: Partial<CustomerContactInput>,
  ): Promise<CustomerContact> => {
    const response = await fetchWithAuth(`/customers/${customerId}/contacts/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(contact),
    });
    return toFrontend<CustomerContact>(await response.json());
  },
  delete: async (customerId: number, id: number): Promise<void> => {
    await fetchWithAuth(`/customers/${customerId}/contacts/${id}/`, { method: 'DELETE' });
  },
};

// Notifications API
type BackendNotification = {
  id: number;
  type: 'SERVICO';
  subtype: 'SERVICO_A_TERMINAR';
  metadata: Record<string, unknown>;
  dedup_key: string;
  is_read: boolean;
  read_at: string | null;
  dismissed_at: string | null;
  created_at: string;
};

function transformNotification(n: BackendNotification): Notification {
  return {
    id: n.id,
    type: n.type,
    subtype: n.subtype,
    metadata: toFrontend(n.metadata),
    dedupKey: n.dedup_key,
    isRead: n.is_read,
    readAt: n.read_at,
    dismissedAt: n.dismissed_at,
    createdAt: n.created_at,
  };
}

export type NotificationsListParams = {
  isRead?: boolean;
  type?: string;
  subtype?: string;
  page?: number;
  pageSize?: number;
};

export type NotificationsListResponse = {
  count: number;
  next: string | null;
  previous: string | null;
  results: Notification[];
};

function buildNotificationsQuery(params: NotificationsListParams = {}): string {
  const q = new URLSearchParams();
  if (params.isRead !== undefined) q.set('is_read', String(params.isRead));
  if (params.type) q.set('type', params.type);
  if (params.subtype) q.set('subtype', params.subtype);
  if (params.page !== undefined) q.set('page', String(params.page));
  if (params.pageSize !== undefined) q.set('page_size', String(params.pageSize));
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const notificationsApi = {
  list: async (params: NotificationsListParams = {}): Promise<NotificationsListResponse> => {
    const response = await fetchWithAuth(`/notifications/${buildNotificationsQuery(params)}`);
    const data: PaginatedResponse<BackendNotification> = await response.json();
    return {
      count: data.count,
      next: data.next,
      previous: data.previous,
      results: data.results.map(transformNotification),
    };
  },

  listAll: async (
    params: Omit<NotificationsListParams, 'page' | 'pageSize'> = {},
  ): Promise<Notification[]> => {
    const all: Notification[] = [];
    // Big pages (backend max 500) so the whole list loads in one or two requests.
    let url: string | null =
      `/notifications/${buildNotificationsQuery({ ...params, pageSize: 500 })}`;
    while (url) {
      const response = await fetchWithAuth(url);
      const data: PaginatedResponse<BackendNotification> = await response.json();
      all.push(...data.results.map(transformNotification));
      if (data.next) {
        const nextUrl = new URL(data.next);
        url = (nextUrl.pathname + nextUrl.search).replace(/^\/api/, '');
      } else {
        url = null;
      }
    }
    return all;
  },

  unreadCount: async (): Promise<number> => {
    const response = await fetchWithAuth(`/notifications/?is_read=false&page_size=1`);
    const data: PaginatedResponse<BackendNotification> = await response.json();
    return data.count;
  },

  markRead: async (id: number): Promise<Notification> => {
    const response = await fetchWithAuth(`/notifications/${id}/mark_read/`, { method: 'POST' });
    return transformNotification(await response.json());
  },

  markUnread: async (id: number): Promise<Notification> => {
    const response = await fetchWithAuth(`/notifications/${id}/mark_unread/`, { method: 'POST' });
    return transformNotification(await response.json());
  },

  markAllRead: async (): Promise<{ updated: number }> => {
    const response = await fetchWithAuth(`/notifications/mark_all_read/`, { method: 'POST' });
    return response.json();
  },

  dismiss: async (id: number): Promise<Notification> => {
    const response = await fetchWithAuth(`/notifications/${id}/dismiss/`, { method: 'POST' });
    return transformNotification(await response.json());
  },

  triggerServiceEnding: async (): Promise<{
    created: number;
    skipped: number;
    auto_dismissed: number;
  }> => {
    const response = await fetchWithAuth(`/notifications/generate_service_ending/`, {
      method: 'POST',
    });
    return response.json();
  },
};

// Auth API
export type ServicesPageParams = {
  search?: string;
  ending?: ServiceEndingFilter;
  ordering?: string;
  page?: number;
  /** Rows per page (backend default 10, max 100). */
  pageSize?: number;
};

export type ServicesPage = {
  items: ServiceListItem[];
  count: number;
};

type BackendServiceListItem = BackendCustomerService & {
  customer_name: string;
  customer_company: string;
};

// Cross-customer services list (flat, server-side pages of 10).
export const servicesListApi = {
  getPage: async (params: ServicesPageParams = {}): Promise<ServicesPage> => {
    const qs = new URLSearchParams();
    const trimmed = params.search?.trim();
    if (trimmed) qs.set('search', trimmed);
    if (params.ending) qs.set('ending', params.ending);
    if (params.ordering) qs.set('ordering', params.ordering);
    if (params.page && params.page > 1) qs.set('page', String(params.page));
    if (params.pageSize) qs.set('page_size', String(params.pageSize));
    const suffix = qs.size > 0 ? `?${qs.toString()}` : '';
    const response = await fetchWithAuth(`/services/${suffix}`);
    const data: PaginatedResponse<BackendServiceListItem> = await response.json();
    return {
      items: data.results.map((s) => ({
        ...transformCustomerService(s, s.customer),
        customerName: s.customer_name,
        customerCompany: s.customer_company,
      })),
      count: data.count,
    };
  },
};

type BackendDashboardSummary = {
  as_of: string;
  customers: DashboardSummary['customers'];
  services: { total: number; active: number; active_value: string };
  ending: { expired: number; within_90: number; within_180: number; within_270: number };
  ending_by_month: DashboardSummary['endingByMonth'];
  top_operators: DashboardSummary['topOperators'];
  notifications: DashboardSummary['notifications'];
};

export const dashboardApi = {
  // Mapped by hand: the generic snakeToCamel leaves `within_90` as is.
  getSummary: async (): Promise<DashboardSummary> => {
    const response = await fetchWithAuth('/dashboard/summary/');
    const data: BackendDashboardSummary = await response.json();
    return {
      asOf: data.as_of,
      customers: data.customers,
      services: {
        total: data.services.total,
        active: data.services.active,
        activeValue: Number(data.services.active_value),
      },
      ending: {
        expired: data.ending.expired,
        within90: data.ending.within_90,
        within180: data.ending.within_180,
        within270: data.ending.within_270,
      },
      endingByMonth: data.ending_by_month,
      topOperators: data.top_operators,
      notifications: data.notifications,
    };
  },
};

export type TagInput = { name: string; color: TagColor };

export const tagsApi = {
  list: async (): Promise<Tag[]> => {
    const response = await fetchWithAuth('/tags/');
    return toFrontend<Tag[]>(await response.json());
  },
  create: async (tag: TagInput): Promise<Tag> => {
    const response = await fetchWithAuth('/tags/', { method: 'POST', body: JSON.stringify(tag) });
    return toFrontend<Tag>(await response.json());
  },
  update: async (id: number, tag: Partial<TagInput>): Promise<Tag> => {
    const response = await fetchWithAuth(`/tags/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(tag),
    });
    return toFrontend<Tag>(await response.json());
  },
  delete: async (id: number): Promise<void> => {
    await fetchWithAuth(`/tags/${id}/`, { method: 'DELETE' });
  },
};

// Known tarifário names (suggestions in the service form).
export const tarifariosApi = {
  list: async (): Promise<string[]> => {
    const response = await fetchWithAuth('/tarifarios/');
    const data: { results: string[] } = await response.json();
    return data.results;
  },
};

export const authApi = {
  login: async (username: string, password: string): Promise<User> => {
    const response = await fetchWithAuth('/auth/login/', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    return toFrontend<User>(await response.json());
  },

  logout: async () => {
    await fetchWithAuth('/auth/logout/', {
      method: 'POST',
    });
  },

  me: async (): Promise<User> => {
    const response = await fetchWithAuth('/auth/me/');
    return toFrontend<User>(await response.json());
  },
};
