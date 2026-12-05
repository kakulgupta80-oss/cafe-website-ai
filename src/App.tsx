import { useCallback, useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { LocationMapSection } from './components/LocationMapSection';
import { SignatureDishes } from './components/SignatureDishes';
import { CuratedCombos } from './components/CuratedCombos';
import { MenuAndConcierge } from './components/MenuAndConcierge';
import { MyActivitySection } from './components/MyActivitySection';
import { WhyChooseUsSection } from './components/WhyChooseUsSection';
import { CartDrawer } from './components/CartDrawer';
import { ReservationModal } from './components/ReservationModal';
import { TrackOrderModal } from './components/TrackOrderModal';
import { OwnerView } from './components/OwnerView';
import { downloadPrintableMenu } from './utils/menuDownload';
import { CAFE_INFO, type CafeOrderItem } from './data/menuData';
import {
  formatSupabaseError,
  getFallbackOrders,
  getFallbackReservations,
  getSavedReservationIds,
  isNetworkFetchError,
  supabase,
  supabaseConfigError,
  updateFallbackOrderStatus,
  type SupabaseOrderRow,
  type SupabaseOrderStatus,
  type SupabaseReservationRow,
} from './lib/supabase';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';

export default function App() {
  const [activeView, setActiveView] = useState<'storefront' | 'owner'>('storefront');
  const [cartItems, setCartItems] = useState<CafeOrderItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [reservationOpen, setReservationOpen] = useState(false);
  const [trackOrderOpen, setTrackOrderOpen] = useState(false);

  // Supabase Owner View & Persistent Customer Reservations
  const [orders, setOrders] = useState<SupabaseOrderRow[]>([]);
  const [reservations, setReservations] = useState<SupabaseReservationRow[]>([]);
  const [myReservations, setMyReservations] = useState<SupabaseReservationRow[]>([]);
  const [loadingAdmin, setLoadingAdmin] = useState(true);
  const [loadingMyRes, setLoadingMyRes] = useState(true);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [myReservationsError, setMyReservationsError] = useState<string | null>(null);
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  // Listen for Google Maps Platform Case A quota exhaustion events
  useEffect(() => {
    const handleQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  const fetchSupabaseAdminData = useCallback(async () => {
    setLoadingAdmin(true);
    setAdminError(null);
    const fallbackOrders = getFallbackOrders();
    const fallbackReservations = getFallbackReservations();

    try {
      if (supabaseConfigError) {
        setOrders(fallbackOrders);
        setReservations(fallbackReservations);
        return;
      }

      const [ordersRes, reservationsRes] = await Promise.all([
        supabase.from('orders').select('*').order('created_at', { ascending: false }),
        supabase.from('reservations').select('*').order('created_at', { ascending: false }),
      ]);

      const errors: string[] = [];

      if (ordersRes.error) {
        if (isNetworkFetchError(ordersRes.error)) {
          setOrders(fallbackOrders);
        } else {
          console.error('Supabase orders select error:', ordersRes.error);
          errors.push(`Orders: ${formatSupabaseError(ordersRes.error)}`);
        }
      } else if (ordersRes.data) {
        const remoteOrders = ordersRes.data as SupabaseOrderRow[];
        const seen = new Set(remoteOrders.map((o) => String(o.id)));
        setOrders([...remoteOrders, ...fallbackOrders.filter((f) => !seen.has(String(f.id)))]);
      }

      if (reservationsRes.error) {
        if (isNetworkFetchError(reservationsRes.error)) {
          setReservations(fallbackReservations);
        } else {
          console.error('Supabase reservations select error:', reservationsRes.error);
          errors.push(`Reservations: ${formatSupabaseError(reservationsRes.error)}`);
        }
      } else if (reservationsRes.data) {
        const remoteRes = reservationsRes.data as SupabaseReservationRow[];
        const seen = new Set(remoteRes.map((r) => String(r.id)));
        setReservations([
          ...remoteRes,
          ...fallbackReservations.filter((f) => !seen.has(String(f.id))),
        ]);
      }

      if (errors.length > 0) {
        setAdminError(errors.join(' — '));
      }
    } catch (err: unknown) {
      if (isNetworkFetchError(err)) {
        console.warn('Network fetch blocked; loading Owner View from localStorage fallback.');
        setOrders(fallbackOrders);
        setReservations(fallbackReservations);
      } else {
        console.error('Supabase admin fetch error:', err);
        setAdminError(formatSupabaseError(err, 'Unable to fetch data from Supabase.'));
      }
    } finally {
      setLoadingAdmin(false);
    }
  }, []);

  const fetchMyReservations = useCallback(async () => {
    setLoadingMyRes(true);
    setMyReservationsError(null);
    const savedIds = getSavedReservationIds();
    const savedIdSet = new Set(savedIds.map((id) => String(id)));
    const fallbackMatching = getFallbackReservations().filter(
      (r) => savedIdSet.size === 0 || savedIdSet.has(String(r.id))
    );

    try {
      if (savedIds.length === 0) {
        setMyReservations(fallbackMatching);
        return;
      }

      if (supabaseConfigError) {
        setMyReservations(fallbackMatching);
        return;
      }

      const remoteLookupIds = savedIds.filter((id) => !String(id).startsWith('local-res-'));
      if (remoteLookupIds.length === 0) {
        setMyReservations(fallbackMatching);
        return;
      }

      const { data, error } = await supabase
        .from('reservations')
        .select('*')
        .in('id', remoteLookupIds)
        .order('created_at', { ascending: false });

      if (error) {
        if (isNetworkFetchError(error)) {
          console.warn('Supabase fetch blocked; loading My Reservations from localStorage.');
          setMyReservations(fallbackMatching);
          return;
        }
        console.error('Supabase my reservations select error:', error);
        setMyReservationsError(formatSupabaseError(error, 'Unable to load your reservations.'));
        return;
      }

      const remoteRows = (data as SupabaseReservationRow[]) ?? [];
      const seen = new Set(remoteRows.map((r) => String(r.id)));
      setMyReservations([
        ...remoteRows,
        ...fallbackMatching.filter((f) => !seen.has(String(f.id))),
      ]);
    } catch (err: unknown) {
      if (isNetworkFetchError(err)) {
        console.warn('Network fetch blocked; loading My Reservations from localStorage.');
        setMyReservations(fallbackMatching);
      } else {
        console.error('My reservations fetch failed:', err);
        setMyReservationsError(formatSupabaseError(err, 'Unable to load your reservations.'));
      }
    } finally {
      setLoadingMyRes(false);
    }
  }, []);

  // Load initial data and subscribe to Supabase Realtime changes
  useEffect(() => {
    void fetchSupabaseAdminData();
    void fetchMyReservations();

    const channel = supabase
      .channel('aroma-ember-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          void fetchSupabaseAdminData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reservations' },
        () => {
          void fetchSupabaseAdminData();
          void fetchMyReservations();
        }
      )
      .subscribe((status) => {
        setIsLiveConnected(status === 'SUBSCRIBED');
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [fetchSupabaseAdminData, fetchMyReservations]);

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

  const handleOrderPlaced = useCallback((newOrder: SupabaseOrderRow) => {
    setOrders((prev) => {
      if (prev.some((o) => String(o.id) === String(newOrder.id))) return prev;
      return [newOrder, ...prev];
    });
  }, []);

  const handleReservationCreated = useCallback((newReservation: SupabaseReservationRow) => {
    setReservations((prev) => {
      if (prev.some((r) => String(r.id) === String(newReservation.id))) return prev;
      return [newReservation, ...prev];
    });
    setMyReservations((prev) => {
      if (prev.some((r) => String(r.id) === String(newReservation.id))) return prev;
      return [newReservation, ...prev];
    });
  }, []);

  const handleUpdateOrderStatus = useCallback(
    async (orderId: string | number, status: SupabaseOrderStatus) => {
      setAdminError(null);
      if (String(orderId).startsWith('local-ord-') || supabaseConfigError) {
        const updatedLocal = updateFallbackOrderStatus(orderId, status);
        setOrders((prev) =>
          prev.map((o) =>
            String(o.id) === String(orderId) ? updatedLocal ?? { ...o, status } : o
          )
        );
        return;
      }

      try {
        const { data, error } = await supabase
          .from('orders')
          .update({ status })
          .eq('id', orderId)
          .select()
          .single();

        if (error) {
          if (isNetworkFetchError(error)) {
            const updatedLocal = updateFallbackOrderStatus(orderId, status);
            setOrders((prev) =>
              prev.map((o) =>
                String(o.id) === String(orderId) ? updatedLocal ?? { ...o, status } : o
              )
            );
            return;
          }
          console.error('Supabase order update error:', error);
          setAdminError(formatSupabaseError(error, 'Unable to update order status.'));
          return;
        }

        if (data) {
          const updated = data as SupabaseOrderRow;
          setOrders((prev) =>
            prev.map((o) => (String(o.id) === String(orderId) ? updated : o))
          );
          window.dispatchEvent(new CustomEvent('aroma-orders-updated'));
        }
      } catch (err: unknown) {
        if (isNetworkFetchError(err)) {
          const updatedLocal = updateFallbackOrderStatus(orderId, status);
          setOrders((prev) =>
            prev.map((o) =>
              String(o.id) === String(orderId) ? updatedLocal ?? { ...o, status } : o
            )
          );
        } else {
          console.error('Order status update failed:', err);
          setAdminError(formatSupabaseError(err, 'Unable to update order status.'));
        }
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
          onOpenTrackOrder={() => setTrackOrderOpen(true)}
        />

        {activeView === 'owner' ? (
          <OwnerView
            orders={orders}
            reservations={reservations}
            loading={loadingAdmin}
            error={adminError}
            isLiveConnected={isLiveConnected}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onRefresh={fetchSupabaseAdminData}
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
            <MyActivitySection
              myReservations={myReservations}
              loadingReservations={loadingMyRes}
              reservationsError={myReservationsError}
              onBookTable={() => setReservationOpen(true)}
            />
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
                onClick={() => setTrackOrderOpen(true)}
                className="hover:text-[#C85A32] transition-colors"
              >
                Track Order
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
          myReservations={myReservations}
          myReservationsError={myReservationsError}
          onClose={() => setReservationOpen(false)}
          onReservationCreated={handleReservationCreated}
        />

        <TrackOrderModal
          isOpen={trackOrderOpen}
          onClose={() => setTrackOrderOpen(false)}
        />
      </div>
    </APIProvider>
  );
}
