import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  History,
  Loader2,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { formatInr, type CafeOrderItem } from '../data/menuData';
import {
  findFallbackOrdersByPhone,
  formatSupabaseError,
  isNetworkFetchError,
  parseItemsJson,
  saveFallbackOrder,
  supabase,
  supabaseConfigError,
  type SupabaseOrderRow,
} from '../lib/supabase';
import { OrderProgressTracker } from './OrderProgressTracker';

interface CartDrawerProps {
  isOpen: boolean;
  items: CafeOrderItem[];
  onClose: () => void;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
  onOrderPlaced: (order: SupabaseOrderRow) => void;
}

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderPlaced,
}: CartDrawerProps) {
  const [activeTab, setActiveTab] = useState<'cart' | 'history'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<SupabaseOrderRow | null>(null);

  // Order History lookup state
  const [lookupPhone, setLookupPhone] = useState('');
  const [activeLookupPhone, setActiveLookupPhone] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [pastOrders, setPastOrders] = useState<SupabaseOrderRow[] | null>(null);

  useEffect(() => {
    try {
      const savedPhone = localStorage.getItem('aroma_last_customer_phone');
      if (savedPhone) {
        setLookupPhone((prev) => prev || savedPhone);
        setActiveLookupPhone((prev) => prev || savedPhone);
      }
    } catch {
      // Ignore storage access errors
    }
  }, [isOpen]);

  const fetchPastOrders = useCallback(
    async (phoneQuery: string, options?: { silent?: boolean }) => {
      const cleaned = phoneQuery.trim();
      if (!cleaned) return;

      if (!options?.silent) {
        setLoadingHistory(true);
      }
      setHistoryError(null);

      try {
        const localMatches = findFallbackOrdersByPhone(cleaned);

        if (supabaseConfigError) {
          setPastOrders(localMatches);
          return;
        }

        const { data, error: fetchError } = await supabase
          .from('orders')
          .select('*')
          .ilike('customer_phone', `%${cleaned}%`)
          .order('created_at', { ascending: false });

        if (fetchError) {
          if (isNetworkFetchError(fetchError)) {
            setPastOrders(localMatches);
            return;
          }
          console.error('Supabase orders select error:', fetchError);
          throw new Error(formatSupabaseError(fetchError, 'Could not fetch order history.'));
        }

        const remote = (data as SupabaseOrderRow[]) ?? [];
        const seen = new Set(remote.map((r) => String(r.id)));
        const merged = [...remote, ...localMatches.filter((m) => !seen.has(String(m.id)))];
        setPastOrders(merged);
        setConfirmedOrder((prev) => {
          if (!prev) return prev;
          const updated = merged.find((m) => String(m.id) === String(prev.id));
          return updated ?? prev;
        });
      } catch (err: unknown) {
        if (isNetworkFetchError(err)) {
          setPastOrders(findFallbackOrdersByPhone(cleaned));
        } else {
          console.error('Order history lookup failed:', err);
          setHistoryError(formatSupabaseError(err, 'Could not fetch order history.'));
        }
      } finally {
        if (!options?.silent) {
          setLoadingHistory(false);
        }
      }
    },
    []
  );

  // Live Realtime + 5s auto-polling while Order History or Confirmed Order is open
  useEffect(() => {
    if (!isOpen) return;
    const phoneToWatch = activeLookupPhone || confirmedOrder?.customer_phone || '';
    if (!phoneToWatch) return;

    if (activeTab === 'history') {
      void fetchPastOrders(phoneToWatch);
    }

    const pollTimer = window.setInterval(() => {
      void fetchPastOrders(phoneToWatch, { silent: true });
    }, 5000);

    const handleLocalUpdate = () => {
      void fetchPastOrders(phoneToWatch, { silent: true });
    };
    window.addEventListener('aroma-orders-updated', handleLocalUpdate);

    const channel = supabase
      .channel(`cart-orders-${phoneToWatch.replace(/\W/g, '')}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          void fetchPastOrders(phoneToWatch, { silent: true });
        }
      )
      .subscribe();

    return () => {
      window.clearInterval(pollTimer);
      window.removeEventListener('aroma-orders-updated', handleLocalUpdate);
      void supabase.removeChannel(channel);
    };
  }, [isOpen, activeTab, activeLookupPhone, confirmedOrder?.customer_phone, fetchPastOrders]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const gst = Math.round(subtotal * 0.05);
  const total = subtotal + gst;

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = customerName.trim();
    const trimmedPhone = customerPhone.trim();

    if (!trimmedName || !trimmedPhone) {
      setError('Please enter your name and mobile number.');
      return;
    }
    if (items.length === 0) {
      setError('Add at least one item to place an order.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      let inserted: SupabaseOrderRow;

      if (supabaseConfigError) {
        inserted = saveFallbackOrder({
          customer_name: trimmedName,
          customer_phone: trimmedPhone,
          items_json: JSON.stringify(items),
          total_amount: total,
          status: 'Received',
        });
      } else {
        const { data, error: insertError } = await supabase
          .from('orders')
          .insert([
            {
              customer_name: trimmedName,
              customer_phone: trimmedPhone,
              items_json: JSON.stringify(items),
              total_amount: total,
              status: 'Received',
            },
          ])
          .select()
          .single();

        if (insertError) {
          if (isNetworkFetchError(insertError)) {
            console.warn('Supabase fetch blocked; saving order to localStorage fallback.');
            inserted = saveFallbackOrder({
              customer_name: trimmedName,
              customer_phone: trimmedPhone,
              items_json: JSON.stringify(items),
              total_amount: total,
              status: 'Received',
            });
          } else {
            console.error('Supabase orders insert error:', insertError);
            throw new Error(formatSupabaseError(insertError, 'Could not save your order to Supabase.'));
          }
        } else if (!data) {
          throw new Error('Order insert returned no data from Supabase.');
        } else {
          inserted = data as SupabaseOrderRow;
        }
      }

      try {
        localStorage.setItem('aroma_last_customer_phone', trimmedPhone);
      } catch {
        // Ignore storage error
      }
      setLookupPhone(trimmedPhone);
      setActiveLookupPhone(trimmedPhone);
      setConfirmedOrder(inserted);
      onOrderPlaced(inserted);
      onClearCart();
      setCustomerName('');
      setCustomerPhone('');
    } catch (err: unknown) {
      if (isNetworkFetchError(err)) {
        console.warn('Network fetch blocked; saving order to localStorage fallback.');
        const fallbackOrder = saveFallbackOrder({
          customer_name: trimmedName,
          customer_phone: trimmedPhone,
          items_json: JSON.stringify(items),
          total_amount: total,
          status: 'Received',
        });
        try {
          localStorage.setItem('aroma_last_customer_phone', trimmedPhone);
        } catch {
          // Ignore storage error
        }
        setLookupPhone(trimmedPhone);
        setActiveLookupPhone(trimmedPhone);
        setConfirmedOrder(fallbackOrder);
        onOrderPlaced(fallbackOrder);
        onClearCart();
        setCustomerName('');
        setCustomerPhone('');
      } else {
        console.error('Order submission failed:', err);
        setError(formatSupabaseError(err, 'Unable to place order.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookupHistory = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = lookupPhone.trim();
    if (!cleaned) {
      setHistoryError('Enter a phone number to check past orders.');
      return;
    }
    setActiveLookupPhone(cleaned);
    await fetchPastOrders(cleaned);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1E1B18]/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Order Online Cart and History"
    >
      <div className="w-full max-w-md bg-[#FAF7F2] text-[#1E1B18] h-full flex flex-col border-l border-[#1E1B18]/15 shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 pt-5 pb-3 border-b border-[#1E1B18]/12">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-[#C85A32]" aria-hidden="true" />
              <h2 className="font-serif text-xl font-semibold text-[#1E1B18]">
                Order Online
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                onClose();
              }}
              aria-label="Close order drawer"
              className="p-2 text-[#5A524A] hover:text-[#1E1B18] rounded-md"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('cart')}
              className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors ${
                activeTab === 'cart'
                  ? 'bg-[#1E1B18] text-[#FAF7F2]'
                  : 'bg-[#F3EDE3] text-[#5A524A] hover:text-[#1E1B18]'
              }`}
            >
              Current Tray ({items.reduce((sum, i) => sum + i.quantity, 0)})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-md transition-colors ${
                activeTab === 'history'
                  ? 'bg-[#1E1B18] text-[#FAF7F2]'
                  : 'bg-[#F3EDE3] text-[#5A524A] hover:text-[#1E1B18]'
              }`}
            >
              <History className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Order History</span>
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {activeTab === 'history' ? (
            <div className="space-y-5">
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#1E1B18] mb-1">
                  Find Past Orders
                </h3>
                <p className="text-xs text-[#5A524A]">
                  Enter the mobile number you used at checkout to see all your past orders and live status.
                </p>
              </div>

              <form onSubmit={handleLookupHistory} className="flex gap-2">
                <input
                  type="tel"
                  value={lookupPhone}
                  onChange={(e) => setLookupPhone(e.target.value)}
                  placeholder="Enter mobile number"
                  aria-label="Mobile number for order history"
                  className="flex-1 px-3 py-2 text-sm bg-white border border-[#1E1B18]/20 rounded-md"
                />
                <button
                  type="submit"
                  disabled={loadingHistory}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#C85A32] text-[#FAF7F2] rounded-md hover:bg-[#A64623] disabled:opacity-60 whitespace-nowrap"
                >
                  {loadingHistory ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Search className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Search</span>
                </button>
              </form>

              {historyError && (
                <p className="text-xs text-[#C85A32] font-medium" role="alert">
                  {historyError}
                </p>
              )}

              {pastOrders !== null && (
                pastOrders.length === 0 ? (
                  <div className="p-6 bg-[#F3EDE3] rounded-lg text-center text-sm text-[#5A524A]">
                    No orders found for &ldquo;{lookupPhone}&rdquo;.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pastOrders.map((ord) => {
                      const parsedItems = parseItemsJson(ord.items_json);
                      return (
                        <div
                          key={String(ord.id)}
                          className="p-4 bg-white border border-[#1E1B18]/12 rounded-lg space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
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
                            <span className="px-2 py-0.5 text-[11px] font-semibold bg-[#F3EDE3] text-[#C85A32] border border-[#C85A32]/25 rounded-sm">
                              {ord.status}
                            </span>
                          </div>

                          <div className="p-2.5 bg-[#FAF7F2] border border-[#1E1B18]/10 rounded-md">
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
          ) : confirmedOrder ? (
            <div className="p-6 bg-[#F3EDE3] border border-[#1E1B18]/12 rounded-lg space-y-4">
              <div className="flex items-center gap-2.5 text-[#C85A32]">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Order {confirmedOrder.status}
                </span>
              </div>
              <h3 className="font-serif text-2xl font-semibold text-[#1E1B18]">
                Thank you, {confirmedOrder.customer_name}
              </h3>
              <p className="text-sm text-[#5A524A]">
                Your order has been saved and updates live below. Track it anytime via Track Order or Order History with{' '}
                <strong className="tabular-nums">{confirmedOrder.customer_phone}</strong>.
              </p>
              <div className="p-3 bg-[#FAF7F2] border border-[#1E1B18]/10 rounded-md">
                <OrderProgressTracker status={confirmedOrder.status} />
              </div>
              <div className="pt-3 border-t border-[#1E1B18]/10 space-y-1.5 text-sm">
                {parseItemsJson(confirmedOrder.items_json).map((item) => (
                  <div key={item.id} className="flex justify-between tabular-nums">
                    <span>
                      {item.quantity}x {item.name}
                    </span>
                    <span className="font-medium">{formatInr(item.price * item.quantity)}</span>
                  </div>
                ))}
                <div className="pt-2 border-t border-[#1E1B18]/10 flex justify-between font-semibold tabular-nums">
                  <span>Total (incl. 5% GST)</span>
                  <span>{formatInr(confirmedOrder.total_amount)}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                }}
                className="w-full py-2.5 text-xs font-semibold bg-[#1E1B18] text-[#FAF7F2] rounded-md hover:bg-[#C85A32] transition-colors"
              >
                Done
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="w-10 h-10 text-[#5A524A]/50 mx-auto" aria-hidden="true" />
              <p className="font-serif text-lg text-[#1E1B18]">Your tray is empty</p>
              <p className="text-sm text-[#5A524A]">
                Add dishes from our menu, or switch to Order History to view past orders.
              </p>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-[#1E1B18]/10">
                {items.map((item) => (
                  <li key={item.id} className="py-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1E1B18]">{item.name}</p>
                      <p className="text-xs text-[#5A524A] tabular-nums">
                        {formatInr(item.price)} each · {item.kind === 'combo' ? 'Combo' : 'À la carte'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="inline-flex items-center border border-[#1E1B18]/20 rounded-md">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, -1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="p-1.5 text-[#1E1B18] hover:bg-[#F3EDE3]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="p-1.5 text-[#1E1B18] hover:bg-[#F3EDE3]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="p-1.5 text-[#5A524A] hover:text-[#C85A32]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="p-4 bg-[#F3EDE3] rounded-lg space-y-2 text-sm">
                <div className="flex justify-between text-[#5A524A] tabular-nums">
                  <span>Subtotal</span>
                  <span>{formatInr(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#5A524A] tabular-nums">
                  <span>GST (5%)</span>
                  <span>{formatInr(gst)}</span>
                </div>
                <div className="pt-2 border-t border-[#1E1B18]/12 flex justify-between font-semibold text-base text-[#1E1B18] tabular-nums">
                  <span>Order Total</span>
                  <span>{formatInr(total)}</span>
                </div>
              </div>

              <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-3.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#C85A32]">
                  Your Details
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="order-name" className="block text-xs font-medium text-[#5A524A] mb-1">
                      Full Name
                    </label>
                    <input
                      id="order-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#1E1B18]/20 rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="order-phone" className="block text-xs font-medium text-[#5A524A] mb-1">
                      Mobile Number
                    </label>
                    <input
                      id="order-phone"
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="9826000000"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#1E1B18]/20 rounded-md"
                    />
                  </div>
                </div>

                {error && (
                  <p className="text-xs text-[#C85A32] font-medium" role="alert">
                    {error}
                  </p>
                )}
              </form>
            </>
          )}
        </div>

        {/* Sticky Checkout Footer */}
        {activeTab === 'cart' && !confirmedOrder && items.length > 0 && (
          <div className="px-6 py-4 border-t border-[#1E1B18]/12 bg-[#FAF7F2]">
            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="w-full py-3 text-sm font-semibold text-[#FAF7F2] bg-[#C85A32] hover:bg-[#A64623] disabled:opacity-60 rounded-md transition-colors tabular-nums"
            >
              {submitting ? 'Placing Order...' : `Place Order · ${formatInr(total)}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
