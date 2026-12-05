import { createClient } from '@supabase/supabase-js';
import type { CafeOrderItem } from '../data/menuData';

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? '';
const rawSupabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? '';

export const supabaseUrl = rawSupabaseUrl.trim().replace(/\/+$/, '');
export const supabaseAnonKey = rawSupabaseAnonKey.trim();

function getSupabaseConfigError(): string | null {
  if (!supabaseUrl) {
    return 'Missing VITE_SUPABASE_URL environment variable.';
  }
  if (!supabaseAnonKey) {
    return 'Missing VITE_SUPABASE_ANON_KEY environment variable.';
  }
  try {
    const parsed = new URL(supabaseUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return `Invalid VITE_SUPABASE_URL protocol: ${parsed.protocol}`;
    }
  } catch {
    return `Invalid VITE_SUPABASE_URL format: ${supabaseUrl}`;
  }
  return null;
}

export const supabaseConfigError = getSupabaseConfigError();
export const isSupabaseConfigured = supabaseConfigError === null;

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key'
);

export function formatSupabaseError(
  error: unknown,
  fallback = 'Supabase request failed.'
): string {
  if (supabaseConfigError) {
    return supabaseConfigError;
  }
  if (!error) return fallback;
  if (typeof error === 'string') return error;
  if (error instanceof Error) {
    return error.message || fallback;
  }
  if (typeof error === 'object') {
    const errObj = error as {
      message?: unknown;
      code?: unknown;
      details?: unknown;
      hint?: unknown;
    };
    const parts: string[] = [];
    if (typeof errObj.message === 'string' && errObj.message.trim()) {
      parts.push(errObj.message.trim());
    }
    if (typeof errObj.code === 'string' && errObj.code.trim()) {
      parts.push(`Code: ${errObj.code.trim()}`);
    }
    if (
      typeof errObj.details === 'string' &&
      errObj.details.trim() &&
      errObj.details.trim() !== (typeof errObj.message === 'string' ? errObj.message.trim() : '')
    ) {
      parts.push(`Details: ${errObj.details.trim()}`);
    }
    if (typeof errObj.hint === 'string' && errObj.hint.trim()) {
      parts.push(`Hint: ${errObj.hint.trim()}`);
    }
    if (parts.length > 0) {
      return parts.join(' | ');
    }
  }
  return fallback;
}

export function isNetworkFetchError(error: unknown): boolean {
  if (!isSupabaseConfigured) return true;
  if (!error) return false;
  const text = formatSupabaseError(error, '').toLowerCase();
  return (
    text.includes('failed to fetch') ||
    text.includes('networkerror') ||
    text.includes('load failed') ||
    text.includes('network request failed') ||
    text.includes('err_blocked')
  );
}

export type SupabaseOrderStatus =
  | 'Received'
  | 'Preparing'
  | 'Out for Delivery'
  | 'Completed';

export const ORDER_STATUS_STEPS: SupabaseOrderStatus[] = [
  'Received',
  'Preparing',
  'Out for Delivery',
  'Completed',
];

export interface SupabaseOrderRow {
  id: string | number;
  customer_name: string;
  customer_phone: string;
  items_json: string;
  total_amount: number;
  status: SupabaseOrderStatus;
  created_at?: string;
}

export interface SupabaseReservationRow {
  id: string | number;
  customer_name: string;
  reservation_date: string;
  time_slot: string;
  guests: number;
  seating_zone: string;
  created_at?: string;
}

export interface SupabaseChatHistoryRow {
  id: string | number;
  session_id: string;
  user_message: string;
  ai_reply: string;
  created_at?: string;
}

export function parseItemsJson(itemsJson: string): CafeOrderItem[] {
  try {
    const parsed = JSON.parse(itemsJson) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (item): item is CafeOrderItem =>
          Boolean(item) &&
          typeof item === 'object' &&
          'name' in item &&
          'price' in item &&
          'quantity' in item
      );
    }
    if (parsed && typeof parsed === 'object' && 'items' in parsed) {
      const inner = (parsed as { items?: unknown }).items;
      if (Array.isArray(inner)) {
        return inner as CafeOrderItem[];
      }
    }
    return [];
  } catch {
    return [];
  }
}

export function getSavedReservationIds(): Array<string | number> {
  try {
    const raw = localStorage.getItem('aroma_my_reservation_ids');
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveReservationId(id: string | number): void {
  try {
    const existing = getSavedReservationIds();
    if (!existing.some((entry) => String(entry) === String(id))) {
      localStorage.setItem('aroma_my_reservation_ids', JSON.stringify([id, ...existing]));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getOrCreateBaristaSessionId(): string {
  const storageKey = 'aroma_barista_session_id';
  try {
    const existing = localStorage.getItem(storageKey);
    if (existing) return existing;
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `barista-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(storageKey, created);
    return created;
  } catch {
    return `barista-${Date.now()}`;
  }
}

// Graceful localStorage fallbacks when sandbox iframe blocks external Supabase fetch calls
const FALLBACK_ORDERS_KEY = 'aroma_fallback_orders';
const FALLBACK_RESERVATIONS_KEY = 'aroma_fallback_reservations';
const FALLBACK_CHAT_KEY = 'aroma_fallback_chat_history';

export function getFallbackOrders(): SupabaseOrderRow[] {
  try {
    const raw = localStorage.getItem(FALLBACK_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SupabaseOrderRow[]) : [];
  } catch {
    return [];
  }
}

export function saveFallbackOrder(input: {
  customer_name: string;
  customer_phone: string;
  items_json: string;
  total_amount: number;
  status: SupabaseOrderStatus;
}): SupabaseOrderRow {
  const row: SupabaseOrderRow = {
    id: `local-ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ...input,
    created_at: new Date().toISOString(),
  };
  try {
    const existing = getFallbackOrders();
    localStorage.setItem(FALLBACK_ORDERS_KEY, JSON.stringify([row, ...existing]));
    window.dispatchEvent(new CustomEvent('aroma-orders-updated'));
  } catch {
    // Ignore storage errors
  }
  return row;
}

export function findFallbackOrdersByPhone(phoneQuery: string): SupabaseOrderRow[] {
  const normalized = phoneQuery.trim().toLowerCase();
  if (!normalized) return [];
  return getFallbackOrders().filter((ord) =>
    String(ord.customer_phone || '').toLowerCase().includes(normalized)
  );
}

export function updateFallbackOrderStatus(
  orderId: string | number,
  status: SupabaseOrderStatus
): SupabaseOrderRow | null {
  try {
    const orders = getFallbackOrders();
    let updatedRow: SupabaseOrderRow | null = null;
    const next = orders.map((ord) => {
      if (String(ord.id) === String(orderId)) {
        updatedRow = { ...ord, status };
        return updatedRow;
      }
      return ord;
    });
    if (updatedRow) {
      localStorage.setItem(FALLBACK_ORDERS_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('aroma-orders-updated'));
    }
    return updatedRow;
  } catch {
    return null;
  }
}

export function getFallbackReservations(): SupabaseReservationRow[] {
  try {
    const raw = localStorage.getItem(FALLBACK_RESERVATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SupabaseReservationRow[]) : [];
  } catch {
    return [];
  }
}

export function saveFallbackReservation(input: {
  customer_name: string;
  reservation_date: string;
  time_slot: string;
  guests: number;
  seating_zone: string;
}): SupabaseReservationRow {
  const row: SupabaseReservationRow = {
    id: `local-res-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ...input,
    created_at: new Date().toISOString(),
  };
  try {
    const existing = getFallbackReservations();
    localStorage.setItem(FALLBACK_RESERVATIONS_KEY, JSON.stringify([row, ...existing]));
  } catch {
    // Ignore storage errors
  }
  saveReservationId(row.id);
  return row;
}

export function getFallbackChatHistory(sessionId: string): SupabaseChatHistoryRow[] {
  try {
    const raw = localStorage.getItem(FALLBACK_CHAT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return (parsed as SupabaseChatHistoryRow[]).filter((row) => row.session_id === sessionId);
  } catch {
    return [];
  }
}

export function saveFallbackChatTurn(input: {
  session_id: string;
  user_message: string;
  ai_reply: string;
}): SupabaseChatHistoryRow {
  const row: SupabaseChatHistoryRow = {
    id: `local-chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ...input,
    created_at: new Date().toISOString(),
  };
  try {
    const raw = localStorage.getItem(FALLBACK_CHAT_KEY);
    const existing = raw ? (JSON.parse(raw) as SupabaseChatHistoryRow[]) : [];
    const list = Array.isArray(existing) ? existing : [];
    localStorage.setItem(FALLBACK_CHAT_KEY, JSON.stringify([...list, row]));
  } catch {
    // Ignore storage errors
  }
  return row;
}
