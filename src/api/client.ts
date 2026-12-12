import type { Product, ShoeSize, ThemePalette } from '../data/shoes';

export const API_ORIGIN = (
  (import.meta as any).env?.VITE_API_ORIGIN || 'http://localhost:4000'
).replace(/\/+$/, '');
export const API_BASE = `${API_ORIGIN}/api`;

const TOKEN_KEY = 'aero_admin_token';
const SESSION_KEY = 'aero_wishlist_session';

export function getAdminToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getSessionId(): string {
  try {
    let id = localStorage.getItem(SESSION_KEY);
    if (!id) {
      id = `aero-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
      localStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return 'aero-guest-session';
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string> | undefined),
  };

  if (options.auth) {
    const token = getAdminToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      msg = Array.isArray(data.message) ? data.message.join(', ') : data.message || msg;
    } catch {
      // ignore JSON parse errors
    }
    throw new Error(msg);
  }

  return res.json() as Promise<T>;
}

export interface ThemeRecord extends ThemePalette {
  id: string;
  name: string;
  dark: boolean;
  _count?: { products: number };
}

export interface PromoRecord {
  id: string;
  code: string;
  description: string;
  discountType: 'PERCENT' | 'FIXED';
  discountValue: number;
  minSubtotal: number;
  active: boolean;
  usageCount: number;
  maxUses: number | null;
  expiresAt: string | null;
}

export interface ValidatedPromo {
  valid: boolean;
  code: string;
  description: string;
  discountType: 'PERCENT' | 'FIXED';
  discountValue: number;
  discount: number;
  finalSubtotal: number;
}

export type OrderStatus = 'CONFIRMED' | 'QC_INSPECT' | 'AIR_TRANSIT' | 'DELIVERED' | 'CANCELLED';

export interface OrderItemRecord {
  id: string;
  productId: string;
  productNum: string;
  productModel: string;
  themeName: string;
  sizeUs: string;
  unitPrice: number;
  qty: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerAddress: string;
  delivery: 'standard' | 'express';
  payRail: string;
  promoCode: string | null;
  subtotal: number;
  discount: number;
  shippingCost: number;
  total: number;
  earnedPoints: number;
  status: OrderStatus;
  createdAt: string;
  items: OrderItemRecord[];
}

export interface AdminStats {
  totalRevenue: number;
  totalOrders: number;
  totalUnitsSold: number;
  productsCount: number;
  activeProductsCount: number;
  themesCount: number;
  activePromosCount: number;
  lowStockSkus: number;
  statusBreakdown: Record<OrderStatus, number>;
  recentOrders: OrderRecord[];
}

export type HeroLayout = 'editorial' | 'minimal' | 'spatial';

export interface StoreSettings {
  heroLayout: HeroLayout;
  updatedAt?: string;
}

export interface AdminProfile {
  id: string;
  email: string;
  name: string;
  role: string;
}

export const api = {
  // Public storefront
  getProducts: (includeInactive = false) =>
    apiFetch<Product[]>(`/products${includeInactive ? '?includeInactive=true' : ''}`),
  getThemes: () => apiFetch<ThemeRecord[]>('/themes'),
  getSizes: () => apiFetch<ShoeSize[]>('/sizes'),
  getSettings: () => apiFetch<StoreSettings>('/settings'),
  updateSettings: (payload: { heroLayout: HeroLayout }) =>
    apiFetch<StoreSettings>('/settings', {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  getWishlist: (sessionId: string) =>
    apiFetch<{ items: string[] }>(`/wishlist?sessionId=${encodeURIComponent(sessionId)}`),
  toggleWishlist: (sessionId: string, productNum: string) =>
    apiFetch<{ saved: boolean; productNum: string; items: string[] }>('/wishlist/toggle', {
      method: 'POST',
      body: JSON.stringify({ sessionId, productNum }),
    }),
  validatePromo: (code: string, subtotal: number) =>
    apiFetch<ValidatedPromo>('/promos/validate', {
      method: 'POST',
      body: JSON.stringify({ code, subtotal }),
    }),
  createOrder: (payload: {
    customerName: string;
    customerAddress: string;
    delivery: 'standard' | 'express';
    payRail: string;
    promoCode?: string | null;
    items: Array<{ num: string; size: string; qty: number }>;
  }) =>
    apiFetch<OrderRecord>('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Admin auth
  login: (email: string, password: string) =>
    apiFetch<{ accessToken: string; admin: AdminProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => apiFetch<AdminProfile>('/auth/me', { auth: true }),
  getStats: () => apiFetch<AdminStats>('/admin/stats', { auth: true }),

  // Admin products & inventory
  createProduct: (payload: Record<string, unknown>) =>
    apiFetch<Product>('/products', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  updateProduct: (id: string, payload: Record<string, unknown>) =>
    apiFetch<Product>(`/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  deleteProduct: (id: string) =>
    apiFetch<{ deleted: boolean; archived: boolean; id: string }>(
      `/products/${encodeURIComponent(id)}`,
      { method: 'DELETE', auth: true },
    ),
  updateInventory: (id: string, items: Array<{ us: string; stock: number }>) =>
    apiFetch<Product>(`/products/${encodeURIComponent(id)}/inventory`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ items }),
    }),

  // Admin themes
  createTheme: (payload: Record<string, unknown>) =>
    apiFetch<ThemeRecord>('/themes', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  updateTheme: (name: string, payload: Record<string, unknown>) =>
    apiFetch<ThemeRecord>(`/themes/${encodeURIComponent(name)}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  deleteTheme: (name: string) =>
    apiFetch<ThemeRecord>(`/themes/${encodeURIComponent(name)}`, {
      method: 'DELETE',
      auth: true,
    }),

  // Admin promos
  getPromos: () => apiFetch<PromoRecord[]>('/promos', { auth: true }),
  createPromo: (payload: Record<string, unknown>) =>
    apiFetch<PromoRecord>('/promos', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  updatePromo: (id: string, payload: Record<string, unknown>) =>
    apiFetch<PromoRecord>(`/promos/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  deletePromo: (id: string) =>
    apiFetch<{ deleted: boolean; id: string }>(`/promos/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    }),

  // Admin orders
  getOrders: () => apiFetch<OrderRecord[]>('/orders', { auth: true }),
  updateOrderStatus: (id: string, status: OrderStatus) =>
    apiFetch<OrderRecord>(`/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ status }),
    }),

  // Admin uploads
  uploadImage: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiFetch<{ url: string; filename: string; originalName: string; size: number }>(
      '/uploads/image',
      { method: 'POST', auth: true, body: fd },
    );
  },
  uploadModel: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiFetch<{ url: string; filename: string; originalName: string; size: number }>(
      '/uploads/model',
      { method: 'POST', auth: true, body: fd },
    );
  },
  startGenerate3D: (imageUrl: string, name?: string) =>
    apiFetch<{ taskId: string; status: string; progress: number; url?: string; error?: string }>(
      '/uploads/generate-3d',
      {
        method: 'POST',
        auth: true,
        body: JSON.stringify({ imageUrl, name }),
      },
    ),
  pollGenerate3D: (taskId: string, name?: string) => {
    const qs = name ? `?name=${encodeURIComponent(name)}` : '';
    return apiFetch<{
      taskId: string;
      status: string;
      progress: number;
      url?: string;
      filename?: string;
      error?: string;
    }>(`/uploads/generate-3d/${encodeURIComponent(taskId)}${qs}`, {
      method: 'GET',
      auth: true,
    });
  },
};
