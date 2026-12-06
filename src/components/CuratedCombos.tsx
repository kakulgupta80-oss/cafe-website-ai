import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { COMBO_DEALS, formatInr, type ComboDeal } from '../data/menuData';

interface CuratedCombosProps {
  onAddCombo: (combo: { id: string; name: string; price: number; kind: 'item' | 'combo' }) => void;
}

export function CuratedCombos({ onAddCombo }: CuratedCombosProps) {
  const [recentlyAdded, setRecentlyAdded] = useState<Record<string, boolean>>({});

  const handleAdd = (combo: ComboDeal) => {
    onAddCombo({
      id: combo.id,
      name: combo.name,
      price: combo.comboPrice,
      kind: 'combo',
    });
    setRecentlyAdded((prev) => ({ ...prev, [combo.id]: true }));
    setTimeout(() => {
      setRecentlyAdded((prev) => ({ ...prev, [combo.id]: false }));
    }, 1100);
  };

  return (
    <section className="py-12 sm:py-16 bg-[#F3EDE3] border-b border-[#1E1B18]/10">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-7 sm:mb-9">
          <div>
            <p className="text-xs font-semibold tracking-wider uppercase text-[#C85A32] mb-1.5">
              Table Pairings
            </p>
            <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-[#1E1B18] tracking-tight text-balance">
              Curated Food Combos
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#5A524A] max-w-md">
            Fresh coffee, pizza, pasta, and dessert combos made for sharing or saving on a full meal.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
          {COMBO_DEALS.map((combo) => {
            const savings = combo.regularPrice - combo.comboPrice;
            const isAdded = Boolean(recentlyAdded[combo.id]);
            return (
              <article
                key={combo.id}
                className="bg-[#FAF7F2] border border-[#1E1B18]/12 rounded-lg p-4 sm:p-6 flex flex-col justify-between gap-4 sm:gap-6 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2 text-xs text-[#5A524A]">
                      <span className="font-medium text-[#1E1B18]">{combo.tag}</span>
                      <span aria-hidden="true">·</span>
                      <span>{combo.serves}</span>
                      {combo.isJainFriendly && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#C85A32] font-medium">Jain Friendly</span>
                        </>
                      )}
                    </div>
                    <span className="px-2.5 py-1 text-xs font-semibold text-[#FAF7F2] bg-[#C85A32] rounded-sm tabular-nums whitespace-nowrap">
                      Save {formatInr(savings)}
                    </span>
                  </div>

                  <h3 className="font-serif text-2xl font-semibold text-[#1E1B18] mb-1.5">
                    {combo.name}
                  </h3>
                  <p className="text-sm text-[#5A524A] mb-4">{combo.subtitle}</p>

                  <ul className="space-y-1.5 text-sm text-[#1E1B18] border-t border-[#1E1B18]/10 pt-4">
                    {combo.itemsIncluded.map((entry) => (
                      <li key={entry} className="flex items-start gap-2">
                        <span className="text-[#C85A32] font-semibold" aria-hidden="true">
                          —
                        </span>
                        <span>{entry}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-[#1E1B18]/10 flex items-center justify-between gap-4">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-serif text-2xl font-bold text-[#1E1B18] tabular-nums">
                      {formatInr(combo.comboPrice)}
                    </span>
                    <span className="text-sm text-[#5A524A] line-through tabular-nums">
                      {formatInr(combo.regularPrice)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAdd(combo)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      isAdded
                        ? 'bg-[#C85A32] text-[#FAF7F2]'
                        : 'bg-[#1E1B18] text-[#FAF7F2] hover:bg-[#C85A32]'
                    }`}
                  >
                    {isAdded ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Combo Added</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add Combo</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
