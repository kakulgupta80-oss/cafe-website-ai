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
      <div className="aspect-[4/3] w-full bg-gradient-to-br from-[#F3EDE3] to-[#E6DDD0] flex flex-col items-center justify-center p-6 text-center">
        <Coffee className="w-8 h-8 text-[#C85A32] mb-2" aria-hidden="true" />
        <span className="text-xs font-medium text-[#5A524A]">{category}</span>
      </div>
    );
  }

  return (
    <div className="aspect-[4/3] w-full overflow-hidden bg-[#F3EDE3]">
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
    <section className="py-16 sm:py-20 border-b border-[#1E1B18]/10 bg-[#FAF7F2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold tracking-wider uppercase text-[#C85A32] mb-2">
              House Signatures
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1E1B18] tracking-tight text-balance">
              Most Ordered &amp; Famous Plates
            </h2>
          </div>
          <p className="text-sm text-[#5A524A] max-w-md">
            Our most popular coffees, freshly baked plates, and desserts loved by guests in Indore.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
          {famousDishes.map((dish) => {
            const isAdded = Boolean(recentlyAdded[dish.id]);
            return (
              <article
                key={dish.id}
                className="group flex flex-col bg-[#FAF7F2] border border-[#1E1B18]/12 rounded-lg overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="relative">
                  <DishImage src={dish.image} alt={dish.name} category={dish.category} />
                  <span className="absolute top-3 left-3 px-2.5 py-1 text-[11px] font-semibold tracking-wide bg-[#FAF7F2]/95 text-[#C85A32] border border-[#C85A32]/25 rounded-sm">
                    Most Ordered
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#5A524A] mb-1.5">
                      <span>{dish.category}</span>
                      {dish.isJainFriendly && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#C85A32] font-medium">Jain Friendly</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-[#1E1B18] leading-snug mb-2">
                      {dish.name}
                    </h3>
                    <p className="text-sm text-[#5A524A] leading-relaxed line-clamp-3">
                      {dish.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#1E1B18]/10 flex items-center justify-between gap-3">
                    <span className="text-base font-semibold text-[#1E1B18] tabular-nums">
                      {formatInr(dish.price)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAdd(dish)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        isAdded
                          ? 'bg-[#C85A32] text-[#FAF7F2]'
                          : 'bg-[#1E1B18] text-[#FAF7F2] hover:bg-[#C85A32]'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Added</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Add to Order</span>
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
