import { useState, type FormEvent } from 'react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatInr, type CafeOrder, type CafeOrderItem } from '../data/menuData';

interface CartDrawerProps {
  isOpen: boolean;
  items: CafeOrderItem[];
  onClose: () => void;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
  onOrderPlaced: (order: CafeOrder) => void;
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
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [orderType, setOrderType] = useState<CafeOrder['orderType']>('Dine-In Pickup');
  const [tableOrAddress, setTableOrAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<CafeOrder | null>(null);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const gst = Math.round(subtotal * 0.05);
  const total = subtotal + gst;

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !phone.trim()) {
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
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          phone: phone.trim(),
          orderType,
          tableOrAddress: tableOrAddress.trim(),
          notes: notes.trim(),
          items: items.map((i) => ({ id: i.id, quantity: i.quantity, kind: i.kind })),
        }),
      });
      const data = (await res.json()) as { order?: CafeOrder; error?: string };
      if (!res.ok || !data.order) {
        throw new Error(data.error || 'Could not submit your order.');
      }

      setConfirmedOrder(data.order);
      onOrderPlaced(data.order);
      onClearCart();
      setCustomerName('');
      setPhone('');
      setTableOrAddress('');
      setNotes('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to submit order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1E1B18]/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Order Online Cart"
    >
      <div className="w-full max-w-md bg-[#FAF7F2] text-[#1E1B18] h-full flex flex-col border-l border-[#1E1B18]/15 shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-[#1E1B18]/12 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#C85A32]" aria-hidden="true" />
            <h2 className="font-serif text-xl font-semibold text-[#1E1B18]">Your Order</h2>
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

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {confirmedOrder ? (
            <div className="p-6 bg-[#F3EDE3] border border-[#1E1B18]/12 rounded-lg space-y-4">
              <div className="flex items-center gap-2.5 text-[#C85A32]">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Order Confirmed
                </span>
              </div>
              <h3 className="font-serif text-2xl font-semibold text-[#1E1B18]">
                {confirmedOrder.orderNumber} — Preparing Now
              </h3>
              <p className="text-sm text-[#5A524A]">
                Thank you, {confirmedOrder.customerName}. Your order has been sent directly to our
                Vijay Nagar kitchen and appears live in Owner View.
              </p>
              <div className="pt-3 border-t border-[#1E1B18]/10 space-y-1.5 text-sm">
                {confirmedOrder.items.map((item) => (
                  <div key={item.id} className="flex justify-between tabular-nums">
                    <span>
                      {item.quantity}x {item.name}
                    </span>
                    <span className="font-medium">{formatInr(item.price * item.quantity)}</span>
                  </div>
                ))}
                <div className="pt-2 border-t border-[#1E1B18]/10 flex justify-between font-semibold tabular-nums">
                  <span>Total Paid (incl. 5% GST)</span>
                  <span>{formatInr(confirmedOrder.total)}</span>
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
                Explore our signature dishes, curated combos, or ask the AI Barista Concierge.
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
                  Guest Details
                </p>

                <div>
                  <label htmlFor="order-type" className="block text-xs font-medium text-[#5A524A] mb-1">
                    Fulfillment
                  </label>
                  <select
                    id="order-type"
                    value={orderType}
                    onChange={(e) => setOrderType(e.target.value as CafeOrder['orderType'])}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#1E1B18]/20 rounded-md"
                  >
                    <option value="Dine-In Pickup">Dine-In Table Service</option>
                    <option value="Takeaway">Roastery Counter Takeaway</option>
                    <option value="Vijay Nagar Delivery">Vijay Nagar Delivery</option>
                  </select>
                </div>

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
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98260 00000"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#1E1B18]/20 rounded-md"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="order-loc" className="block text-xs font-medium text-[#5A524A] mb-1">
                    {orderType === 'Vijay Nagar Delivery'
                      ? 'Vijay Nagar Street / Building'
                      : 'Table Number or Pickup Note'}
                  </label>
                  <input
                    id="order-loc"
                    type="text"
                    value={tableOrAddress}
                    onChange={(e) => setTableOrAddress(e.target.value)}
                    placeholder={
                      orderType === 'Vijay Nagar Delivery'
                        ? 'Scheme No. 54, Near Brilliant Convention'
                        : 'Table 07 or arriving in 15 mins'
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-[#1E1B18]/20 rounded-md"
                  />
                </div>

                <div>
                  <label htmlFor="order-notes" className="block text-xs font-medium text-[#5A524A] mb-1">
                    Kitchen / Jain Prep Notes (Optional)
                  </label>
                  <input
                    id="order-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g., Strict Jain preparation, oat milk"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#1E1B18]/20 rounded-md"
                  />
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
        {!confirmedOrder && items.length > 0 && (
          <div className="px-6 py-4 border-t border-[#1E1B18]/12 bg-[#FAF7F2]">
            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="w-full py-3 text-sm font-semibold text-[#FAF7F2] bg-[#C85A32] hover:bg-[#A64623] disabled:opacity-60 rounded-md transition-colors tabular-nums"
            >
              {submitting ? 'Sending to Kitchen...' : `Place Order · ${formatInr(total)}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
