import { useCallback, useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { LocationMapSection } from './components/LocationMapSection';
import { SignatureDishes } from './components/SignatureDishes';
import { CuratedCombos } from './components/CuratedCombos';
import { MenuAndConcierge } from './components/MenuAndConcierge';
import { WhyChooseUsSection } from './components/WhyChooseUsSection';
import { CartDrawer } from './components/CartDrawer';
import { ReservationModal } from './components/ReservationModal';
import { OwnerView } from './components/OwnerView';
import { downloadPrintableMenu } from './utils/menuDownload';
import {
  CAFE_INFO,
  type CafeOrder,
  type CafeOrderItem,
  type OrderStatus,
  type ReservationStatus,
  type TableReservation,
} from './data/menuData';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';

export default function App() {
  const [activeView, setActiveView] = useState<'storefront' | 'owner'>('storefront');
  const [cartItems, setCartItems] = useState<CafeOrderItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [reservationOpen, setReservationOpen] = useState(false);
  const [orders, setOrders] = useState<CafeOrder[]>([]);
  const [reservations, setReservations] = useState<TableReservation[]>([]);
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  // Listen for Google Maps Platform Case A quota exhaustion events
  useEffect(() => {
    const handleQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  const fetchAdminData = useCallback(async () => {
    try {
      const [ordRes, resRes] = await Promise.all([
        fetch('/api/orders'),
        fetch('/api/reservations'),
      ]);
      if (ordRes.ok) {
        const ordData = (await ordRes.json()) as { orders?: CafeOrder[] };
        if (ordData.orders) setOrders(ordData.orders);
      }
      if (resRes.ok) {
        const resData = (await resRes.json()) as { reservations?: TableReservation[] };
        if (resData.reservations) setReservations(resData.reservations);
      }
    } catch {
      // Initial fetch error handled silently; SSE will retry
    }
  }, []);

  // Connect to live SSE stream for Owner View updates
  useEffect(() => {
    void fetchAdminData();

    const evtSource = new EventSource('/api/admin/stream');
    evtSource.onopen = () => setIsLiveConnected(true);
    evtSource.addEventListener('sync', (event) => {
      try {
        const payload = JSON.parse((event as MessageEvent).data) as {
          orders?: CafeOrder[];
          reservations?: TableReservation[];
        };
        if (payload.orders) setOrders(payload.orders);
        if (payload.reservations) setReservations(payload.reservations);
        setIsLiveConnected(true);
      } catch {
        // Ignore malformed SSE frame
      }
    });
    evtSource.onerror = () => {
      setIsLiveConnected(false);
    };

    return () => {
      evtSource.close();
    };
  }, [fetchAdminData]);

  const handleAddToCart = useCallback(
    (entry: { id: string; name: string; price: number; kind: 'item' | 'combo' }) => {
      setCartItems((prev) => {
        const existing = prev.find((i) => i.id === entry.id);
        if (existing) {
          return prev.map((i) =>
            i.id === entry.id ? { ...i, quantity: i.quantity + 1 } : i
          );
        }
        return [...prev, { ...entry, quantity: 1 }];
      });
    },
    []
  );

  const handleUpdateQty = useCallback((id: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((id: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleClearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const handleOrderPlaced = useCallback((newOrder: CafeOrder) => {
    setOrders((prev) => {
      if (prev.some((o) => o.id === newOrder.id)) return prev;
      return [newOrder, ...prev];
    });
  }, []);

  const handleReservationCreated = useCallback((newReservation: TableReservation) => {
    setReservations((prev) => {
      if (prev.some((r) => r.id === newReservation.id)) return prev;
      return [newReservation, ...prev];
    });
  }, []);

  const handleUpdateOrderStatus = useCallback(async (orderId: string, status: OrderStatus) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = (await res.json()) as { order: CafeOrder };
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
    }
  }, []);

  const handleUpdateReservationStatus = useCallback(
    async (resId: string, status: ReservationStatus) => {
      const res = await fetch(`/api/reservations/${resId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const data = (await res.json()) as { reservation: TableReservation };
        setReservations((prev) =>
          prev.map((r) => (r.id === resId ? data.reservation : r))
        );
      }
    },
    []
  );

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <APIProvider
      apiKey={MAPS_API_KEY}
      libraries={['marker', 'places']}
      language="en"
      region="IN"
    >
      <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1E1B18]">
        {/* Case A Required Google Maps Platform Demo Quota Notice */}
        {gmpQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        <Navbar
          cartCount={totalCartCount}
          activeView={activeView}
          onToggleView={setActiveView}
          onOpenCart={() => setCartOpen(true)}
          onOpenReservation={() => setReservationOpen(true)}
        />

        {activeView === 'owner' ? (
          <OwnerView
            orders={orders}
            reservations={reservations}
            isLiveConnected={isLiveConnected}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onUpdateReservationStatus={handleUpdateReservationStatus}
            onRefresh={fetchAdminData}
            onBackToStorefront={() => setActiveView('storefront')}
          />
        ) : (
          <main className="flex-1">
            <HeroSection
              onExploreMenu={() =>
                document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' })
              }
              onBookTable={() => setReservationOpen(true)}
            />
            <LocationMapSection />
            <SignatureDishes onAddItem={handleAddToCart} />
            <CuratedCombos onAddCombo={handleAddToCart} />
            <MenuAndConcierge onAddItem={handleAddToCart} />
            <WhyChooseUsSection />
          </main>
        )}

        <footer className="bg-[#1E1B18] text-[#FAF7F2] py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <p className="font-serif text-2xl font-semibold tracking-tight mb-1">
                {CAFE_INFO.name}
              </p>
              <p className="text-xs text-[#FAF7F2]/70">
                {CAFE_INFO.addressLine1}, {CAFE_INFO.addressLine2} · {CAFE_INFO.hoursDisplay}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs text-[#FAF7F2]/80">
              <button
                type="button"
                onClick={downloadPrintableMenu}
                className="hover:text-[#C85A32] transition-colors"
              >
                Download Menu
              </button>
              <button
                type="button"
                onClick={() => setReservationOpen(true)}
                className="hover:text-[#C85A32] transition-colors"
              >
                Reserve a Table
              </button>
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="hover:text-[#C85A32] transition-colors"
              >
                Order Online
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView((prev) => (prev === 'owner' ? 'storefront' : 'owner'));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-[#C85A32] font-semibold hover:underline"
              >
                {activeView === 'owner' ? 'Return to Storefront' : 'Owner View'}
              </button>
            </div>
          </div>
        </footer>

        <CartDrawer
          isOpen={cartOpen}
          items={cartItems}
          onClose={() => setCartOpen(false)}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onOrderPlaced={handleOrderPlaced}
        />

        <ReservationModal
          isOpen={reservationOpen}
          onClose={() => setReservationOpen(false)}
          onReservationCreated={handleReservationCreated}
        />
      </div>
    </APIProvider>
  );
}
