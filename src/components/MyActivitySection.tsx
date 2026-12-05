import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Calendar, CheckCircle2, Clock, History, Loader2, Search } from 'lucide-react';
import { formatInr } from '../data/menuData';
import {
  findFallbackOrdersByPhone,
  formatSupabaseError,
  isNetworkFetchError,
  parseItemsJson,
  supabase,
  supabaseConfigError,
  type SupabaseOrderRow,
  type SupabaseReservationRow,
} from '../lib/supabase';
import { OrderProgressTracker } from './OrderProgressTracker';

interface MyActivitySectionProps {
  myReservations: SupabaseReservationRow[];
  loadingReservations: boolean;
  reservationsError: string | null;
  onBookTable: () => void;
}

export function MyActivitySection({
  myReservations,
  loadingReservations,
  reservationsError,
  onBookTable,
}: MyActivitySectionProps) {
  const [phoneInput, setPhoneInput] = useState('');
  const [activeLookupPhone, setActiveLookupPhone] = useState('');
  const [searchingOrders, setSearchingOrders] = useState(false);
  const [orderLookupError, setOrderLookupError] = useState<string | null>(null);
  const [foundOrders, setFoundOrders] = useState<SupabaseOrderRow[] | null>(null);

  const fetchOrdersForPhone = useCallback(
    async (phoneQuery: string, options?: { silent?: boolean }) => {
      const cleaned = phoneQuery.trim();
      if (!cleaned) return;

      if (!options?.silent) {
        setSearchingOrders(true);
      }
      setOrderLookupError(null);

      try {
        const localMatches = findFallbackOrdersByPhone(cleaned);

        if (supabaseConfigError) {
          setFoundOrders(localMatches);
          return;
        }

        const { data, error } = await supabase
          .from('orders')
          .select('*')
          .ilike('customer_phone', `%${cleaned}%`)
          .order('created_at', { ascending: false });

        if (error) {
          if (isNetworkFetchError(error)) {
            setFoundOrders(localMatches);
            return;
          }
          console.error('Supabase orders lookup error:', error);
          throw new Error(formatSupabaseError(error, 'Unable to look up order history.'));
        }

        const remote = (data as SupabaseOrderRow[]) ?? [];
        const seen = new Set(remote.map((r) => String(r.id)));
        const merged = [...remote, ...localMatches.filter((m) => !seen.has(String(m.id)))];
        setFoundOrders(merged);
      } catch (err: unknown) {
        if (isNetworkFetchError(err)) {
          setFoundOrders(findFallbackOrdersByPhone(cleaned));
        } else {
          console.error('Order history search failed:', err);
          setOrderLookupError(formatSupabaseError(err, 'Unable to look up order history.'));
        }
      } finally {
        if (!options?.silent) {
          setSearchingOrders(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    try {
      const savedPhone = localStorage.getItem('aroma_last_customer_phone')?.trim();
      if (savedPhone) {
        setPhoneInput(savedPhone);
        setActiveLookupPhone(savedPhone);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  // Auto-refresh searched orders via Supabase Realtime + 5s polling + localStorage events
  useEffect(() => {
    if (!activeLookupPhone) return;

    void fetchOrdersForPhone(activeLookupPhone);

    const pollTimer = window.setInterval(() => {
      void fetchOrdersForPhone(activeLookupPhone, { silent: true });
    }, 5000);

    const handleLocalUpdate = () => {
      void fetchOrdersForPhone(activeLookupPhone, { silent: true });
    };
    window.addEventListener('aroma-orders-updated', handleLocalUpdate);

    const channel = supabase
      .channel(`activity-orders-${activeLookupPhone.replace(/\W/g, '')}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          void fetchOrdersForPhone(activeLookupPhone, { silent: true });
        }
      )
      .subscribe();

    return () => {
      window.clearInterval(pollTimer);
      window.removeEventListener('aroma-orders-updated', handleLocalUpdate);
      void supabase.removeChannel(channel);
    };
  }, [activeLookupPhone, fetchOrdersForPhone]);

  const handleSearchOrders = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = phoneInput.trim();
    if (!cleaned) {
      setOrderLookupError('Please enter your phone number to view past orders.');
      return;
    }
    setActiveLookupPhone(cleaned);
    await fetchOrdersForPhone(cleaned);
  };

  return (
    <section
      id="my-activity"
      className="py-14 sm:py-16 bg-[#FAF7F2] border-b border-[#1E1B18]/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Order History Lookup by Phone */}
          <div className="lg:col-span-6 bg-[#F3EDE3] border border-[#1E1B18]/12 rounded-lg p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C85A32]">
              <History className="w-4 h-4" aria-hidden="true" />
              <span>Order History</span>
            </div>
            <div>
              <h3 className="font-serif text-2xl font-semibold text-[#1E1B18] mb-1">
                Track Your Past Orders
              </h3>
              <p className="text-sm text-[#5A524A]">
                Enter your phone number to view all your previous orders and live kitchen status.
              </p>
            </div>

            <form onSubmit={handleSearchOrders} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="Enter your mobile number"
                aria-label="Phone number for order history lookup"
                className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-[#1E1B18]/20 rounded-md focus:outline-2 focus:outline-[#C85A32]"
              />
              <button
                type="submit"
                disabled={searchingOrders}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-semibold bg-[#1E1B18] text-[#FAF7F2] rounded-md hover:bg-[#C85A32] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                {searchingOrders ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Search className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>View Past Orders</span>
              </button>
            </form>

            {orderLookupError && (
              <p className="text-xs text-[#C85A32] font-medium" role="alert">
                {orderLookupError}
              </p>
            )}

            {foundOrders !== null && (
              foundOrders.length === 0 ? (
                <p className="text-sm text-[#5A524A] pt-2">
                  No orders found for &ldquo;{phoneInput}&rdquo;.
                </p>
              ) : (
                <div className="space-y-3 pt-2 max-h-80 overflow-y-auto pr-1">
                  {foundOrders.map((ord) => {
                    const parsedItems = parseItemsJson(ord.items_json);
                    return (
                      <div
                        key={String(ord.id)}
                        className="p-4 bg-[#FAF7F2] border border-[#1E1B18]/12 rounded-md space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-[#1E1B18]">
                              {ord.customer_name}
                            </p>
                            <p className="text-xs text-[#5A524A] tabular-nums">
                              {ord.created_at
                                ? new Date(ord.created_at).toLocaleString('en-IN', {
                                    day: 'numeric',
                                    month: 'short',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : `Order #${String(ord.id).slice(0, 8)}`}
                            </p>
                          </div>
                          <span className="px-2.5 py-0.5 text-xs font-semibold bg-[#FAF7F2] text-[#C85A32] border border-[#C85A32]/30 rounded-sm">
                            {ord.status}
                          </span>
                        </div>

                        <div className="p-2.5 bg-white border border-[#1E1B18]/10 rounded-md">
                          <OrderProgressTracker status={ord.status} />
                        </div>

                        <ul className="text-xs text-[#5A524A] space-y-1 border-t border-[#1E1B18]/10 pt-2">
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
                          <span>Total Paid</span>
                          <span>{formatInr(ord.total_amount)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            )}
          </div>

          {/* Persistent My Reservations List */}
          <div className="lg:col-span-6 bg-[#F3EDE3] border border-[#1E1B18]/12 rounded-lg p-6 sm:p-7 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C85A32]">
                <Calendar className="w-4 h-4" aria-hidden="true" />
                <span>My Reservations</span>
              </div>
              <button
                type="button"
                onClick={onBookTable}
                className="text-xs font-semibold text-[#1E1B18] underline underline-offset-4 hover:text-[#C85A32]"
              >
                Book Another Table
              </button>
            </div>

            <div>
              <h3 className="font-serif text-2xl font-semibold text-[#1E1B18] mb-1">
                Confirmed Table Bookings
              </h3>
              <p className="text-sm text-[#5A524A]">
                Your saved reservations stay here even when you refresh or return later.
              </p>
            </div>

            {loadingReservations ? (
              <div className="py-6 flex items-center gap-2 text-sm text-[#5A524A]">
                <Loader2 className="w-4 h-4 animate-spin text-[#C85A32]" aria-hidden="true" />
                <span>Loading your reservations...</span>
              </div>
            ) : reservationsError ? (
              <div
                role="alert"
                className="p-4 bg-[#FAF7F2] border border-[#C85A32]/40 rounded-md text-xs text-[#1E1B18]"
              >
                <strong className="text-[#C85A32]">Supabase Error:</strong> {reservationsError}
              </div>
            ) : myReservations.length === 0 ? (
              <div className="p-5 bg-[#FAF7F2] border border-[#1E1B18]/10 rounded-md text-sm text-[#5A524A]">
                You haven&apos;t reserved a table in this browser yet. Click{' '}
                <button
                  type="button"
                  onClick={onBookTable}
                  className="font-semibold text-[#C85A32] underline"
                >
                  Reserve a Table
                </button>{' '}
                to book a spot.
              </div>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {myReservations.map((res) => (
                  <div
                    key={String(res.id)}
                    className="p-4 bg-[#FAF7F2] border border-[#1E1B18]/12 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#1E1B18]">
                        {res.customer_name} · {res.seating_zone}
                      </p>
                      <p className="text-xs text-[#5A524A] tabular-nums flex items-center gap-1.5 mt-0.5">
                        <Clock className="w-3.5 h-3.5 text-[#C85A32]" aria-hidden="true" />
                        <span>
                          {res.reservation_date} at {res.time_slot} · {res.guests}{' '}
                          {res.guests === 1 ? 'Guest' : 'Guests'}
                        </span>
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C85A32] shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Confirmed</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
