import type {
  AdminOverview,
  AdminStatus,
  AvailabilityStatus,
  ChatMessage,
  ChatThread,
  Consultation,
  ConsultationBrief,
  ConsultationStatus,
  ConsultationType,
  Designer,
  Lookboard,
  PortfolioItem,
  Specialization,
  StyleConnectState,
  UserRole,
} from '../types/models';

// Hold session Bearer tokens strictly in memory (never in localStorage/sessionStorage).
let memoryToken: string | null = null;
let adminMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export function setAdminToken(token: string | null): void {
  adminMemoryToken = token;
}

export function getAdminToken(): string | null {
  return adminMemoryToken;
}

async function adminRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };
  if (adminMemoryToken) {
    headers.Authorization = `Bearer ${adminMemoryToken}`;
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') ?? '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    throw new Error(data?.error || `Admin request failed (${response.status})`);
  }

  return data as T;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };
  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') ?? '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }

  return data as T;
}

export interface AuthResponse {
  token: string;
  snapshot: StyleConnectState;
}

export const api = {
  health: () => apiRequest<{ ok: boolean }>('/api/health'),

  register: (payload: {
    name: string;
    email: string;
    password: string;
    city: string;
    role: UserRole;
    studioName?: string;
    preferredStyles?: Specialization[];
  }) =>
    apiRequest<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string; role: UserRole }) =>
    apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  demoLogin: (role: UserRole) =>
    apiRequest<AuthResponse>('/api/auth/demo', {
      method: 'POST',
      body: JSON.stringify({ role }),
    }),

  switchRole: (role: UserRole) =>
    apiRequest<AuthResponse>('/api/auth/switch-role', {
      method: 'POST',
      body: JSON.stringify({ role }),
    }),

  fetchWorkspace: () => apiRequest<{ snapshot: StyleConnectState }>('/api/workspace'),

  updateProfile: (patch: { name?: string; city?: string }) =>
    apiRequest<{ user: NonNullable<StyleConnectState['currentUser']> }>('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  toggleFavorite: (designerId: string) =>
    apiRequest<{ favoriteDesignerIds: string[]; saved: boolean }>(
      `/api/favorites/${encodeURIComponent(designerId)}/toggle`,
      { method: 'POST' }
    ),

  createConsultation: (payload: {
    designerId: string;
    type: ConsultationType;
    brief: ConsultationBrief;
  }) =>
    apiRequest<{ consultation: Consultation; thread: ChatThread; message: ChatMessage }>(
      '/api/consultations',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  updateConsultationStatus: (id: string, status: ConsultationStatus) =>
    apiRequest<{ consultation: Consultation }>(
      `/api/consultations/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    ),

  ensureThread: (designerId: string) =>
    apiRequest<{ thread: ChatThread }>('/api/threads', {
      method: 'POST',
      body: JSON.stringify({ designerId }),
    }),

  markThreadRead: (threadId: string) =>
    apiRequest<{ thread: ChatThread }>(`/api/threads/${encodeURIComponent(threadId)}/read`, {
      method: 'POST',
    }),

  sendMessage: (
    threadId: string,
    text: string,
    lookboardId?: string,
    imageUrl?: string
  ) =>
    apiRequest<{ message: ChatMessage; thread: ChatThread }>(
      `/api/threads/${encodeURIComponent(threadId)}/messages`,
      {
        method: 'POST',
        body: JSON.stringify({ text, lookboardId, imageUrl }),
      }
    ),

  addPortfolioItem: (
    designerId: string,
    payload: Omit<PortfolioItem, 'id' | 'year'>
  ) =>
    apiRequest<{ item: PortfolioItem }>(
      `/api/designers/${encodeURIComponent(designerId)}/portfolio`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  deletePortfolioItem: (designerId: string, itemId: string) =>
    apiRequest<{ ok: boolean; deletedId: string }>(
      `/api/designers/${encodeURIComponent(designerId)}/portfolio/${encodeURIComponent(itemId)}`,
      {
        method: 'DELETE',
      }
    ),

  updateDesignerSettings: (
    designerId: string,
    patch: Partial<{
      consultationFee: number;
      offersFreeIntro: boolean;
      availability: AvailabilityStatus;
      specializations: Specialization[];
      bio: string;
    }>
  ) =>
    apiRequest<{ designer: Designer }>(
      `/api/designers/${encodeURIComponent(designerId)}/settings`,
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }
    ),

  saveLookboard: (lookboard: Lookboard) =>
    apiRequest<{
      lookboard: Lookboard;
      consultation?: Consultation;
      thread?: ChatThread;
      message?: ChatMessage;
    }>('/api/lookboards', {
      method: 'POST',
      body: JSON.stringify(lookboard),
    }),

  shareLookboard: (lookboardId: string, note?: string) =>
    apiRequest<{
      thread: ChatThread;
      message: ChatMessage;
      lookboard: Lookboard;
    }>(`/api/lookboards/${encodeURIComponent(lookboardId)}/share`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    }),

  approveLookboard: (lookboardId: string) =>
    apiRequest<{ lookboard: Lookboard }>(
      `/api/lookboards/${encodeURIComponent(lookboardId)}/approve`,
      { method: 'POST' }
    ),

  requestModification: (lookboardId: string, section: string, note: string) =>
    apiRequest<{ lookboard: Lookboard }>(
      `/api/lookboards/${encodeURIComponent(lookboardId)}/modifications`,
      {
        method: 'POST',
        body: JSON.stringify({ section, note }),
      }
    ),

  addressModification: (lookboardId: string, modId: string) =>
    apiRequest<{ lookboard: Lookboard }>(
      `/api/lookboards/${encodeURIComponent(lookboardId)}/modifications/${encodeURIComponent(modId)}/address`,
      { method: 'POST' }
    ),
};

export const adminApi = {
  status: () => adminRequest<AdminStatus>('/api/admin/status'),

  setup: (passcode: string) =>
    adminRequest<{ token: string; overview: AdminOverview }>('/api/admin/setup', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  login: (passcode: string) =>
    adminRequest<{ token: string; overview: AdminOverview }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  overview: () => adminRequest<{ overview: AdminOverview }>('/api/admin/overview'),

  updateUser: (
    userId: string,
    patch: { name?: string; city?: string; role?: UserRole; bio?: string }
  ) =>
    adminRequest<{ overview: AdminOverview }>(`/api/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  deleteUser: (userId: string) =>
    adminRequest<{ overview: AdminOverview; deletedId: string }>(
      `/api/admin/users/${encodeURIComponent(userId)}`,
      { method: 'DELETE' }
    ),
};
