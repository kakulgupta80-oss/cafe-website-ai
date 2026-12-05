import { useState } from 'react';
import { ArrowLeft, Calendar, CheckCircle2, Clock, RefreshCw, UtensilsCrossed } from 'lucide-react';
import {
  formatInr,
  type CafeOrder,
  type OrderStatus,
  type ReservationStatus,
  type TableReservation,
} from '../data/menuData';

interface OwnerViewProps {
  orders: CafeOrder[];
  reservations: TableReservation[];
  isLiveConnected: boolean;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onUpdateReservationStatus: (resId: string, status: ReservationStatus) => Promise<void>;
  onRefresh: () => Promise<void>;
  onBackToStorefront: () => void;
}

const ORDER_FLOW: OrderStatus[] = ['New', 'Preparing', 'Ready', 'Completed'];
const RESERVATION_FLOW: ReservationStatus[] = ['Confirmed', 'Seated', 'Completed', 'Cancelled'];

export function OwnerView({
  orders,
  reservations,
  isLiveConnected,
  onUpdateOrderStatus,
  onUpdateReservationStatus,
  onRefresh,
  onBackToStorefront,
}: OwnerViewProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const activeKitchenCount = orders.filter(
    (o) => o.status === 'New' || o.status === 'Preparing'
  ).length;
  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
  const confirmedGuests = reservations
    .filter((r) => r.status === 'Confirmed' || r.status === 'Seated')
    .reduce((sum, r) => sum + r.guests, 0);

  const handleOrderChange = async (orderId: string, status: OrderStatus) => {
    setBusyId(orderId);
    try {
      await onUpdateOrderStatus(orderId, status);
    } finally {
      setBusyId(null);
    }
  };

  const handleResChange = async (resId: string, status: ReservationStatus) => {
    setBusyId(resId);
    try {
      await onUpdateReservationStatus(resId, status);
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
                {isLiveConnected ? 'Live stream active' : 'Syncing updates'}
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
                className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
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
            <p className="text-xs text-[#5A524A] mb-1">Active Reserved Covers</p>
            <p className="font-serif text-3xl font-semibold text-[#1E1B18] tabular-nums">
              {confirmedGuests}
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

            {orders.length === 0 ? (
              <div className="p-8 border border-[#1E1B18]/12 rounded-lg text-center text-sm text-[#5A524A]">
                No orders placed yet. New orders from Order Online appear here instantly.
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <article
                    key={order.id}
                    className="p-5 bg-white border border-[#1E1B18]/12 rounded-lg space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-[#5A524A] mb-1">
                          <span className="font-semibold text-[#1E1B18] tabular-nums">
                            {order.orderNumber}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{order.orderType}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {new Date(order.createdAt).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-[#1E1B18]">
                          {order.customerName}{' '}
                          <span className="font-normal text-sm text-[#5A524A] tabular-nums">
                            ({order.phone})
                          </span>
                        </h3>
                        <p className="text-xs text-[#5A524A]">{order.tableOrAddress}</p>
                        {order.notes && (
                          <p className="text-xs text-[#C85A32] font-medium mt-1">
                            Note: {order.notes}
                          </p>
                        )}
                      </div>

                      <div className="text-right">
                        <p className="font-serif text-xl font-semibold text-[#1E1B18] tabular-nums">
                          {formatInr(order.total)}
                        </p>
                        <span className="text-xs font-semibold text-[#C85A32]">
                          Status: {order.status}
                        </span>
                      </div>
                    </div>

                    <ul className="pt-3 border-t border-[#1E1B18]/10 space-y-1 text-sm">
                      {order.items.map((item) => (
                        <li key={item.id} className="flex justify-between tabular-nums">
                          <span>
                            {item.quantity}x {item.name}
                          </span>
                          <span className="text-[#5A524A]">
                            {formatInr(item.price * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="pt-3 border-t border-[#1E1B18]/10 flex flex-wrap items-center gap-2">
                      {ORDER_FLOW.map((status) => {
                        const active = order.status === status;
                        return (
                          <button
                            key={status}
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => void handleOrderChange(order.id, status)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                              active
                                ? 'bg-[#1E1B18] text-[#FAF7F2]'
                                : 'bg-[#F3EDE3] text-[#5A524A] hover:text-[#1E1B18]'
                            }`}
                          >
                            {status}
                          </button>
                        );
                      })}
                    </div>
                  </article>
                ))}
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

            {reservations.length === 0 ? (
              <div className="p-8 border border-[#1E1B18]/12 rounded-lg text-center text-sm text-[#5A524A]">
                No table reservations yet. Bookings appear here live.
              </div>
            ) : (
              <div className="space-y-4">
                {reservations.map((res) => (
                  <article
                    key={res.id}
                    className="p-5 bg-white border border-[#1E1B18]/12 rounded-lg space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-[#5A524A] mb-1">
                          <span className="font-semibold text-[#1E1B18] tabular-nums">
                            {res.reservationCode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{res.seatingPreference}</span>
                        </div>
                        <h3 className="text-base font-semibold text-[#1E1B18]">
                          {res.guestName}
                        </h3>
                        <p className="text-xs text-[#5A524A] tabular-nums">{res.phone}</p>
                      </div>

                      <div className="text-right text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#C85A32]">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{res.status}</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#1E1B18] bg-[#F3EDE3] px-3 py-2 rounded-md tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#C85A32]" aria-hidden="true" />
                        {res.date} · {res.timeSlot}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {res.guests} {res.guests === 1 ? 'Guest' : 'Guests'}
                      </span>
                    </div>

                    {res.dietaryNotes && (
                      <p className="text-xs text-[#C85A32] font-medium">
                        Preference: {res.dietaryNotes}
                      </p>
                    )}

                    <div className="pt-2 border-t border-[#1E1B18]/10 flex flex-wrap gap-1.5">
                      {RESERVATION_FLOW.map((status) => (
                        <button
                          key={status}
                          type="button"
                          disabled={busyId === res.id}
                          onClick={() => void handleResChange(res.id, status)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                            res.status === status
                              ? 'bg-[#1E1B18] text-[#FAF7F2]'
                              : 'bg-[#FAF7F2] border border-[#1E1B18]/15 text-[#5A524A] hover:text-[#1E1B18]'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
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
