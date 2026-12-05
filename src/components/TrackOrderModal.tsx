import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Clock, Loader2, RefreshCw, Search, X } from 'lucide-react';
import { formatInr } from '../data/menuData';
import {
  findFallbackOrdersByPhone,
  formatSupabaseError,
  isNetworkFetchError,
  parseItemsJson,
  supabase,
  supabaseConfigError,
  type SupabaseOrderRow,
} from '../lib/supabase';
import { OrderProgressTracker } from './OrderProgressTracker';

interface TrackOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function TrackOrderModal({ isOpen, onClose }: TrackOrderModalProps) {
  const [phoneInput, setPhoneInput] = useState('');
  const [activePhone, setActivePhone] = useState('');
  const [orders, setOrders] = useState<SupabaseOrderRow[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const fetchTrackedOrders = useCallback(
    async (phoneQuery: string, options?: { silent?: boolean }) => {
      const cleaned = phoneQuery.trim();
      if (!cleaned) return;

      if (!options?.silent) {
        setLoading(true);
      }
      setError(null);

      try {
        const localMatches = findFallbackOrdersByPhone(cleaned);

        if (supabaseConfigError) {
          setOrders(localMatches);
          setLastSyncedAt(new Date());
          return;
        }

        const { data, error: fetchError } = await supabase
          .from('orders')
          .select('*')
          .ilike('customer_phone', `%${cleaned}%`)
          .order('created_at', { ascending: false });

        if (fetchError) {
          if (isNetworkFetchError(fetchError)) {
            setOrders(localMatches);
            setLastSyncedAt(new Date());
            return;
          }
          console.error('Supabase track order select error:', fetchError);
          throw new Error(formatSupabaseError(fetchError, 'Could not load orders.'));
        }

        const remote = (data as SupabaseOrderRow[]) ?? [];
        const seen = new Set(remote.map((r) => String(r.id)));
        const merged = [...remote, ...localMatches.filter((m) => !seen.has(String(m.id)))];
        setOrders(merged);
        setLastSyncedAt(new Date());
      } catch (err: unknown) {
        if (isNetworkFetchError(err)) {
          setOrders(findFallbackOrdersByPhone(cleaned));
          setLastSyncedAt(new Date());
        } else {
          console.error('Track order lookup failed:', err);
          setError(formatSupabaseError(err, 'Could not load orders.'));
        }
      } finally {
        if (!options?.silent) {
          setLoading(false);
        }
      }
    },
    []
  );

  // Pre-fill saved customer phone and auto-load orders when modal opens
  useEffect(() => {
    if (!isOpen) return;
    try {
      const savedPhone = localStorage.getItem('aroma_last_customer_phone')?.trim();
      if (savedPhone) {
        setPhoneInput((prev) => prev || savedPhone);
        setActivePhone((prev) => prev || savedPhone);
      }
    } catch {
      // Ignore storage access errors
    }
  }, [isOpen]);

  // Initial lookup + Supabase Realtime + 5-second auto-polling + localStorage sync
  useEffect(() => {
    if (!isOpen || !activePhone) return;

    void fetchTrackedOrders(activePhone);

    const pollInterval = window.setInterval(() => {
      void fetchTrackedOrders(activePhone, { silent: true });
    }, 5000);

    const handleLocalUpdate = () => {
      void fetchTrackedOrders(activePhone, { silent: true });
    };
    window.addEventListener('aroma-orders-updated', handleLocalUpdate);

    const channel = supabase
      .channel(`track-orders-${activePhone.replace(/\W/g, '')}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          void fetchTrackedOrders(activePhone, { silent: true });
        }
      )
      .subscribe();

    return () => {
      window.clearInterval(pollInterval);
      window.removeEventListener('aroma-orders-updated', handleLocalUpdate);
      void supabase.removeChannel(channel);
    };
  }, [isOpen, activePhone, fetchTrackedOrders]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = phoneInput.trim();
    if (!cleaned) {
      setError('Please enter your mobile number to track your orders.');
      return;
    }
    try {
      localStorage.setItem('aroma_last_customer_phone', cleaned);
    } catch {
      // Ignore storage error
    }
    if (cleaned === activePhone) {
      void fetchTrackedOrders(cleaned);
    } else {
      setActivePhone(cleaned);
    }
  };

  const activeOrders = (orders ?? []).filter((o) => o.status !== 'Completed');
  const completedOrders = (orders ?? []).filter((o) => o.status === 'Completed');

  const renderOrderCard = (ord: SupabaseOrderRow) => {
    const parsedItems = parseItemsJson(ord.items_json);
    return (
      <article
        key={String(ord.id)}
        className="p-4 sm:p-5 bg-white border border-[#1E1B18]/12 rounded-lg space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#5A524A] mb-0.5 tabular-nums">
              <span className="font-semibold text-[#1E1B18]">
                #{String(ord.id).slice(0, 8)}
              </span>
              {ord.created_at && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {new Date(ord.created_at).toLocaleString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </>
              )}
            </div>
            <p className="text-sm font-semibold text-[#1E1B18]">
              {ord.customer_name}{' '}
              <span className="font-normal text-xs text-[#5A524A] tabular-nums">
                ({ord.customer_phone})
              </span>
            </p>
          </div>

          <span
            className={`px-2.5 py-1 text-xs font-semibold rounded-sm border ${
              ord.status === 'Completed'
                ? 'bg-[#1E1B18] text-[#FAF7F2] border-[#1E1B18]'
                : 'bg-[#F3EDE3] text-[#C85A32] border-[#C85A32]/30'
            }`}
          >
            {ord.status}
          </span>
        </div>

        <div className="p-3 bg-[#FAF7F2] border border-[#1E1B18]/10 rounded-md">
          <OrderProgressTracker status={ord.status} />
        </div>

        <ul className="text-xs text-[#5A524A] space-y-1 border-t border-[#1E1B18]/10 pt-2.5">
          {parsedItems.map((it, idx) => (
            <li key={`${ord.id}-${idx}`} className="flex justify-between tabular-nums">
              <span>
                {it.quantity}x {it.name}
              </span>
              <span>{formatInr(it.price * it.quantity)}</span>
            </li>
          ))}
        </ul>

        <div className="pt-2 border-t border-[#1E1B18]/10 flex justify-between text-xs font-semibold text-[#1E1B18] tabular-nums">
          <span>Order Total</span>
          <span>{formatInr(ord.total_amount)}</span>
        </div>
      </article>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E1B18]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Track Your Order"
    >
      <div className="w-full max-w-2xl bg-[#FAF7F2] text-[#1E1B18] border border-[#1E1B18]/15 rounded-lg shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#1E1B18]/12 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-[#C85A32]" aria-hidden="true" />
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#1E1B18]">
                Track Order
              </h2>
              <p className="text-xs text-[#5A524A]">
                Live status updates automatically without refreshing
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close track order modal"
            className="p-2 text-[#5A524A] hover:text-[#1E1B18] rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Lookup Bar */}
        <div className="px-6 py-4 bg-[#F3EDE3] border-b border-[#1E1B18]/10">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="Enter your mobile number (e.g., 9826000000)"
              aria-label="Mobile number to track order"
              className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-[#1E1B18]/20 rounded-md focus:outline-2 focus:outline-[#C85A32]"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-semibold bg-[#C85A32] text-[#FAF7F2] rounded-md hover:bg-[#A64623] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>Track Orders</span>
            </button>
          </form>

          {activePhone && (
            <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#5A524A]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#C85A32] animate-pulse" aria-hidden="true" />
                <span>
                  Showing orders for <strong className="text-[#1E1B18] tabular-nums">{activePhone}</strong> · Auto-refreshing every 5s
                </span>
              </span>
              {lastSyncedAt && (
                <button
                  type="button"
                  onClick={() => void fetchTrackedOrders(activePhone)}
                  className="inline-flex items-center gap-1 text-[#1E1B18] hover:text-[#C85A32] font-medium"
                >
                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                  <span>Refresh</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {error && (
            <div
              role="alert"
              className="p-4 bg-[#F3EDE3] border border-[#C85A32]/40 rounded-md text-xs text-[#1E1B18]"
            >
              <strong className="text-[#C85A32]">Supabase Error:</strong> {error}
            </div>
          )}

          {loading && orders === null ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-sm text-[#5A524A]">
              <Loader2 className="w-5 h-5 animate-spin text-[#C85A32]" aria-hidden="true" />
              <span>Finding your orders...</span>
            </div>
          ) : orders === null ? (
            <div className="py-10 text-center space-y-2">
              <p className="font-serif text-lg text-[#1E1B18]">Enter your mobile number</p>
              <p className="text-sm text-[#5A524A] max-w-md mx-auto">
                See where your order is across all 4 stages: Received, Preparing, Out for Delivery, and Completed.
              </p>
            </div>
          ) : orders.length === 0 ? (
            <div className="py-10 text-center space-y-2 bg-[#F3EDE3] rounded-lg p-6">
              <p className="font-serif text-lg text-[#1E1B18]">
                No orders found for &ldquo;{activePhone}&rdquo;
              </p>
              <p className="text-sm text-[#5A524A]">
                Double-check the mobile number you entered at checkout.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {activeOrders.length > 0 && (
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#C85A32]">
                    Active Orders ({activeOrders.length})
                  </p>
                  <div className="space-y-4">
                    {activeOrders.map(renderOrderCard)}
                  </div>
                </div>
              )}

              {completedOrders.length > 0 && (
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5A524A]">
                    Past Completed Orders ({completedOrders.length})
                  </p>
                  <div className="space-y-4">
                    {completedOrders.map(renderOrderCard)}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
