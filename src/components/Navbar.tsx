import { useState } from 'react';
import { Calendar, Clock, Download, Menu, ShoppingBag, X } from 'lucide-react';
import { downloadPrintableMenu } from '../utils/menuDownload';

interface NavbarProps {
  cartCount: number;
  activeView: 'storefront' | 'owner';
  onToggleView: (view: 'storefront' | 'owner') => void;
  onOpenCart: () => void;
  onOpenReservation: () => void;
  onOpenTrackOrder: () => void;
}

export function Navbar({
  cartCount,
  activeView,
  onToggleView,
  onOpenCart,
  onOpenReservation,
  onOpenTrackOrder,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavJump = (sectionId: string) => {
    setMobileOpen(false);
    if (activeView !== 'storefront') {
      onToggleView('storefront');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#1E1B18]/12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 lg:gap-6">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavJump('home')}
          className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-[#1E1B18] whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C85A32]"
        >
          Aroma &amp; Ember
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-5 text-sm font-medium text-[#5A524A]"
        >
          <button
            type="button"
            onClick={() => handleNavJump('home')}
            className="hover:text-[#1E1B18] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#C85A32]"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNavJump('menu')}
            className="hover:text-[#1E1B18] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#C85A32]"
          >
            Menu
          </button>
          <button
            type="button"
            onClick={() => handleNavJump('about')}
            className="hover:text-[#1E1B18] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#C85A32]"
          >
            About Us
          </button>
          <button
            type="button"
            onClick={() => handleNavJump('contact')}
            className="hover:text-[#1E1B18] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#C85A32]"
          >
            Contact Details
          </button>
          <button
            type="button"
            onClick={() => onToggleView(activeView === 'owner' ? 'storefront' : 'owner')}
            className={`transition-colors whitespace-nowrap shrink-0 py-1 border-b ${
              activeView === 'owner'
                ? 'text-[#C85A32] border-[#C85A32] font-semibold'
                : 'text-[#5A524A] border-transparent hover:text-[#1E1B18] hover:border-[#1E1B18]/40'
            }`}
          >
            Owner View
          </button>
        </nav>

        {/* Zone 3: 3 Action Buttons (Desktop) & Compact Cart + Toggle (Mobile) */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={downloadPrintableMenu}
            className="hidden xl:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1E1B18] hover:text-[#C85A32] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download Menu</span>
          </button>

          <button
            type="button"
            onClick={onOpenTrackOrder}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1E1B18] border border-[#1E1B18]/25 rounded-md hover:border-[#C85A32] hover:text-[#C85A32] transition-colors whitespace-nowrap shrink-0"
          >
            <Clock className="w-3.5 h-3.5 text-[#C85A32]" aria-hidden="true" />
            <span>Track Order</span>
          </button>

          <button
            type="button"
            onClick={onOpenReservation}
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1E1B18] border border-[#1E1B18]/25 rounded-md hover:border-[#1E1B18] transition-colors whitespace-nowrap shrink-0"
          >
            <Calendar className="w-3.5 h-3.5 text-[#C85A32]" aria-hidden="true" />
            <span>Reserve a Table</span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#1E1B18] rounded-md hover:bg-[#C85A32] transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Order Online</span>
            <span
              className="tabular-nums inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1 text-[11px] font-bold bg-[#C85A32] text-[#FAF7F2] rounded-sm"
              aria-label={`${cartCount} items in order`}
            >
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 text-[#1E1B18] border border-[#1E1B18]/20 rounded-md"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#1E1B18]/10 bg-[#FAF7F2] px-4 py-4 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleNavJump('home')}
              className="text-left px-3 py-2.5 text-sm font-medium text-[#1E1B18] hover:bg-[#F3EDE3] rounded-md"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleNavJump('menu')}
              className="text-left px-3 py-2.5 text-sm font-medium text-[#1E1B18] hover:bg-[#F3EDE3] rounded-md"
            >
              Menu
            </button>
            <button
              type="button"
              onClick={() => handleNavJump('about')}
              className="text-left px-3 py-2.5 text-sm font-medium text-[#1E1B18] hover:bg-[#F3EDE3] rounded-md"
            >
              About Us
            </button>
            <button
              type="button"
              onClick={() => handleNavJump('contact')}
              className="text-left px-3 py-2.5 text-sm font-medium text-[#1E1B18] hover:bg-[#F3EDE3] rounded-md"
            >
              Contact Details
            </button>
          </div>
          <div className="pt-2 border-t border-[#1E1B18]/10 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                downloadPrintableMenu();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1E1B18] border border-[#1E1B18]/20 rounded-md"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download Menu</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenTrackOrder();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1E1B18] border border-[#1E1B18]/20 rounded-md"
            >
              <Clock className="w-3.5 h-3.5 text-[#C85A32]" aria-hidden="true" />
              <span>Track Order</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenReservation();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1E1B18] border border-[#1E1B18]/20 rounded-md"
            >
              <Calendar className="w-3.5 h-3.5 text-[#C85A32]" aria-hidden="true" />
              <span>Reserve a Table</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onToggleView(activeView === 'owner' ? 'storefront' : 'owner');
              }}
              className="inline-flex items-center px-3 py-2 text-xs font-semibold text-[#C85A32] border border-[#C85A32]/30 rounded-md"
            >
              {activeView === 'owner' ? 'Storefront View' : 'Owner View'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
