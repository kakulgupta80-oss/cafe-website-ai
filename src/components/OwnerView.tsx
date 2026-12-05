import { useState } from 'react';
import { ArrowLeft, Calendar, CheckCircle2, Clock, RefreshCw, UtensilsCrossed } from 'lucide-react';
import { formatInr } from '../data/menuData';
import {
  ORDER_STATUS_STEPS,
  parseItemsJson,
  type SupabaseOrderRow,
  type SupabaseOrderStatus,
  type SupabaseReservationRow,
} from '../lib/supabase';

interface OwnerViewProps {
  orders: SupabaseOrderRow[];
  reservations: SupabaseReservationRow[];
  loading: boolean;
  error: string | null;
  isLiveConnected: boolean;
  onUpdateOrderStatus: (orderId: string | number, status: SupabaseOrderStatus) => Promise<void>;
  onRefresh: () => Promise<void>;
  onBackToStorefront: () => void;
}

export function OwnerView({
  orders,
  reservations,
  loading,
  error,
  isLiveConnected,
  onUpdateOrderStatus,
  onRefresh,
  onBackToStorefront,
}: OwnerViewProps) {
  const [busyId, setBusyId] = useState<string | number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const activeKitchenCount = orders.filter((o) => o.status !== 'Completed').length;
  const totalRevenue = orders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
  const totalReservedGuests = reservations.reduce((sum, r) => sum + Number(r.guests || 0), 0);

  const handleOrderChange = async (orderId: string | number, status: SupabaseOrderStatus) => {
    setBusyId(orderId);
    try {
      await onUpdateOrderStatus(orderId, status);
    } finally {
      setBusyId(null);
    }
  };

  const triggerRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <main className="min-h-[82vh] bg-[#FAF7F2] py-10 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Owner Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#1E1B18]/12">
          <div>
            <div className="flex items-center gap-3 text-xs text-[#5A524A] mb-1.5">
              <span className="font-semibold uppercase tracking-wider text-[#C85A32]">
                Owner Operations Console
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isLiveConnected ? 'Live Supabase sync active' : 'Connected to Supabase'}
              </span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1E1B18]">
              Live Orders &amp; Table Reservations
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={triggerRefresh}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#1E1B18]/20 rounded-md hover:border-[#1E1B18] transition-colors"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing || loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={onBackToStorefront}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#1E1B18] text-[#FAF7F2] rounded-md hover:bg-[#C85A32] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Storefront View</span>
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="p-4 bg-[#F3EDE3] border border-[#C85A32]/40 rounded-lg text-sm text-[#1E1B18]"
          >
            <strong className="text-[#C85A32]">Supabase Sync Error:</strong> {error}
          </div>
        )}

        {/* Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 bg-[#F3EDE3] border border-[#1E1B18]/10 rounded-lg">
            <p className="text-xs text-[#5A524A] mb-1">Total Placed Orders</p>
            <p className="font-serif text-3xl font-semibold text-[#1E1B18] tabular-nums">
              {orders.length}
            </p>
          </div>
          <div className="p-5 bg-[#F3EDE3] border border-[#1E1B18]/10 rounded-lg">
            <p className="text-xs text-[#5A524A] mb-1">Active Kitchen Queue</p>
            <p className="font-serif text-3xl font-semibold text-[#C85A32] tabular-nums">
              {activeKitchenCount}
            </p>
          </div>
          <div className="p-5 bg-[#F3EDE3] border border-[#1E1B18]/10 rounded-lg">
            <p className="text-xs text-[#5A524A] mb-1">Order Volume (incl. GST)</p>
            <p className="font-serif text-3xl font-semibold text-[#1E1B18] tabular-nums">
              {formatInr(totalRevenue)}
            </p>
          </div>
          <div className="p-5 bg-[#F3EDE3] border border-[#1E1B18]/10 rounded-lg">
            <p className="text-xs text-[#5A524A] mb-1">Total Reserved Guests</p>
            <p className="font-serif text-3xl font-semibold text-[#1E1B18] tabular-nums">
              {totalReservedGuests}
            </p>
          </div>
        </div>

        {/* Split Orders & Reservations */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Orders Queue */}
          <section className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold text-[#1E1B18] flex items-center gap-2">
                <UtensilsCrossed className="w-5 h-5 text-[#C85A32]" aria-hidden="true" />
                <span>Incoming Orders</span>
              </h2>
              <span className="text-xs text-[#5A524A] tabular-nums">{orders.length} total</span>
            </div>

            {loading && orders.length === 0 ? (
              <div className="p-8 border border-[#1E1B18]/12 rounded-lg text-center text-sm text-[#5A524A]">
                Loading orders from Supabase...
              </div>
            ) : orders.length === 0 ? (
              <div className="p-8 border border-[#1E1B18]/12 rounded-lg text-center text-sm text-[#5A524A]">
                No orders found in Supabase yet. Orders placed from Order Online appear here.
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => {
                  const parsedItems = parseItemsJson(order.items_json);
                  return (
                    <article
                      key={String(order.id)}
                      className="p-5 bg-white border border-[#1E1B18]/12 rounded-lg space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-xs text-[#5A524A] mb-1">
                            <span className="font-semibold text-[#1E1B18] tabular-nums">
                              #{String(order.id).slice(0, 8)}
                            </span>
                            {order.created_at && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                  {new Date(order.created_at).toLocaleString('en-IN', {
                                    day: 'numeric',
                                    month: 'short',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </>
                            )}
                          </div>
                          <h3 className="text-base font-semibold text-[#1E1B18]">
                            {order.customer_name}{' '}
                            <span className="font-normal text-sm text-[#5A524A] tabular-nums">
                              ({order.customer_phone})
                            </span>
                          </h3>
                        </div>

                        <div className="text-right">
                          <p className="font-serif text-xl font-semibold text-[#1E1B18] tabular-nums">
                            {formatInr(Number(order.total_amount || 0))}
                          </p>
                          <span className="text-xs font-semibold text-[#C85A32]">
                            Status: {order.status}
                          </span>
                        </div>
                      </div>

                      <ul className="pt-3 border-t border-[#1E1B18]/10 space-y-1 text-sm">
                        {parsedItems.map((item, idx) => (
                          <li key={`${order.id}-${idx}`} className="flex justify-between tabular-nums">
                            <span>
                              {item.quantity}x {item.name}
                            </span>
                            <span className="text-[#5A524A]">
                              {formatInr(item.price * item.quantity)}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <div className="pt-3 border-t border-[#1E1B18]/10 flex flex-wrap items-center justify-between gap-3">
                        <label
                          htmlFor={`order-status-${String(order.id)}`}
                          className="text-xs font-medium text-[#5A524A]"
                        >
                          Update Order Status
                        </label>
                        <div className="flex items-center gap-2">
                          <select
                            id={`order-status-${String(order.id)}`}
                            value={order.status}
                            disabled={busyId === order.id}
                            onChange={(e) =>
                              void handleOrderChange(
                                order.id,
                                e.target.value as SupabaseOrderStatus
                              )
                            }
                            aria-label={`Order status for ${order.customer_name}`}
                            className="px-3 py-1.5 text-xs font-semibold bg-[#F3EDE3] text-[#1E1B18] border border-[#1E1B18]/20 rounded-md focus:outline-2 focus:outline-[#C85A32] disabled:opacity-60"
                          >
                            {ORDER_STATUS_STEPS.map((statusOption) => (
                              <option key={statusOption} value={statusOption}>
                                {statusOption}
                              </option>
                            ))}
                          </select>
                          {busyId === order.id && (
                            <span className="text-[11px] text-[#C85A32] font-medium">
                              Saving...
                            </span>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Table Reservations */}
          <section className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold text-[#1E1B18] flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#C85A32]" aria-hidden="true" />
                <span>Table Reservations</span>
              </h2>
              <span className="text-xs text-[#5A524A] tabular-nums">
                {reservations.length} bookings
              </span>
            </div>

            {loading && reservations.length === 0 ? (
              <div className="p-8 border border-[#1E1B18]/12 rounded-lg text-center text-sm text-[#5A524A]">
                Loading reservations from Supabase...
              </div>
            ) : reservations.length === 0 ? (
              <div className="p-8 border border-[#1E1B18]/12 rounded-lg text-center text-sm text-[#5A524A]">
                No table reservations in Supabase yet. Bookings appear here live.
              </div>
            ) : (
              <div className="space-y-4">
                {reservations.map((res) => (
                  <article
                    key={String(res.id)}
                    className="p-5 bg-white border border-[#1E1B18]/12 rounded-lg space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-[#5A524A] mb-0.5">
                          {res.seating_zone}
                        </p>
                        <h3 className="text-base font-semibold text-[#1E1B18]">
                          {res.customer_name}
                        </h3>
                      </div>

                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C85A32]">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Confirmed</span>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#1E1B18] bg-[#F3EDE3] px-3 py-2 rounded-md tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#C85A32]" aria-hidden="true" />
                        {res.reservation_date} · {res.time_slot}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {res.guests} {res.guests === 1 ? 'Guest' : 'Guests'}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
