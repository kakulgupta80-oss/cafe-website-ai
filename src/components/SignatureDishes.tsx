import { useState } from 'react';
import { Check, Coffee, Plus } from 'lucide-react';
import { MENU_ITEMS, formatInr, type MenuItem } from '../data/menuData';

interface SignatureDishesProps {
  onAddItem: (item: { id: string; name: string; price: number; kind: 'item' | 'combo' }) => void;
}

function DishImage({ src, alt, category }: { src?: string; alt: string; category: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="h-28 sm:h-36 md:h-40 w-full bg-gradient-to-br from-[#F3EDE3] to-[#E6DDD0] flex flex-col items-center justify-center p-4 text-center">
        <Coffee className="w-6 h-6 text-[#C85A32] mb-1.5" aria-hidden="true" />
        <span className="text-[11px] font-medium text-[#5A524A]">{category}</span>
      </div>
    );
  }

  return (
    <div className="h-28 sm:h-36 md:h-40 w-full overflow-hidden bg-[#F3EDE3]">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}

export function SignatureDishes({ onAddItem }: SignatureDishesProps) {
  const [recentlyAdded, setRecentlyAdded] = useState<Record<string, boolean>>({});
  const famousDishes = MENU_ITEMS.filter((item) => item.isMostOrdered).slice(0, 4);

  const handleAdd = (item: MenuItem) => {
    onAddItem({ id: item.id, name: item.name, price: item.price, kind: 'item' });
    setRecentlyAdded((prev) => ({ ...prev, [item.id]: true }));
    setTimeout(() => {
      setRecentlyAdded((prev) => ({ ...prev, [item.id]: false }));
    }, 1100);
  };

  return (
    <section className="py-12 sm:py-16 border-b border-[#1E1B18]/10 bg-[#FAF7F2]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-7 sm:mb-9">
          <div>
            <p className="text-xs font-semibold tracking-wider uppercase text-[#C85A32] mb-1.5">
              Customer Favorites
            </p>
            <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-[#1E1B18] tracking-tight text-balance">
              Most Ordered &amp; Famous Dishes
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#5A524A] max-w-md">
            Our bestselling coffee, pizza, pasta, and warm dessert ordered every day in Indore.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
          {famousDishes.map((dish) => {
            const isAdded = Boolean(recentlyAdded[dish.id]);
            return (
              <article
                key={dish.id}
                className="group flex flex-col bg-[#FAF7F2] border border-[#1E1B18]/12 rounded-lg overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="relative">
                  <DishImage src={dish.image} alt={dish.name} category={dish.category} />
                  <span className="absolute top-2 left-2 px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[11px] font-semibold tracking-wide bg-[#FAF7F2]/95 text-[#C85A32] border border-[#C85A32]/25 rounded-sm">
                    Most Ordered
                  </span>
                </div>

                <div className="p-2.5 sm:p-4 flex-1 flex flex-col justify-between gap-2.5 sm:gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] sm:text-xs text-[#5A524A] mb-1">
                      <span className="truncate max-w-[110px] sm:max-w-none">{dish.category}</span>
                      {dish.isJainFriendly && (
                        <span className="text-[#C85A32] font-semibold">· Jain</span>
                      )}
                    </div>
                    <h3 className="font-serif text-sm sm:text-lg font-semibold text-[#1E1B18] leading-snug mb-1 line-clamp-2">
                      {dish.name}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-[#5A524A] leading-relaxed line-clamp-2">
                      {dish.description}
                    </p>
                  </div>

                  <div className="pt-2 sm:pt-2.5 border-t border-[#1E1B18]/10 flex items-center justify-between gap-1.5 sm:gap-2">
                    <span className="text-xs sm:text-sm lg:text-base font-semibold text-[#1E1B18] tabular-nums">
                      {formatInr(dish.price)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAdd(dish)}
                      className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        isAdded
                          ? 'bg-[#C85A32] text-[#FAF7F2]'
                          : 'bg-[#1E1B18] text-[#FAF7F2] hover:bg-[#C85A32]'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                          <span>Added</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                          <span className="sm:hidden">Add</span>
                          <span className="hidden sm:inline">Add to Order</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
