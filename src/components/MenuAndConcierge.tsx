import { useMemo, useState, type FormEvent } from 'react';
import { Check, Coffee, Loader2, Plus, Send } from 'lucide-react';
import { MENU_ITEMS, formatInr, type FilterTab, type MenuItem } from '../data/menuData';

interface MenuAndConciergeProps {
  onAddItem: (item: { id: string; name: string; price: number; kind: 'item' | 'combo' }) => void;
}

interface ConciergeRecommendation {
  id: string;
  kind: 'item' | 'combo';
  name: string;
  category: string;
  price: number;
  isJainFriendly: boolean;
  reason: string;
}

interface ConciergeResponse {
  baristaNote: string;
  recommendations: ConciergeRecommendation[];
  totalPrice: number;
}

const FILTER_TABS: FilterTab[] = [
  'All',
  'Coffee & Brews',
  'Artisan Mains',
  'Desserts',
  'Jain Friendly',
];

const QUICK_PROMPTS = [
  {
    label: 'Work session coffee & snack',
    prompt: 'A comforting coffee and light snack while I work on my laptop',
    dietary: 'Vegetarian',
    budget: '800',
  },
  {
    label: 'Strictly Jain under ₹850',
    prompt: 'Filling lunch with zero onion or garlic',
    dietary: 'Strictly Jain (No Onion/Garlic)',
    budget: '850',
  },
  {
    label: 'Cold coffee & dessert',
    prompt: 'Refreshing cold coffee with a sweet cake or tiramisu',
    dietary: 'Any',
    budget: '800',
  },
];

function MenuCardImage({ src, alt, category }: { src: string; alt: string; category: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="aspect-[4/3] w-full bg-gradient-to-br from-[#F3EDE3] to-[#E6DDD0] flex flex-col items-center justify-center p-6 text-center">
        <Coffee className="w-7 h-7 text-[#C85A32] mb-2" aria-hidden="true" />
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

export function MenuAndConcierge({ onAddItem }: MenuAndConciergeProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>('All');
  const [recentlyAdded, setRecentlyAdded] = useState<Record<string, boolean>>({});

  // AI Barista Concierge state
  const [prompt, setPrompt] = useState('');
  const [dietary, setDietary] = useState('Any');
  const [budgetInr, setBudgetInr] = useState('');
  const [loadingConcierge, setLoadingConcierge] = useState(false);
  const [conciergeError, setConciergeError] = useState<string | null>(null);
  const [conciergeResult, setConciergeResult] = useState<ConciergeResponse | null>(null);

  const filteredItems = useMemo(() => {
    if (activeTab === 'All') return MENU_ITEMS;
    if (activeTab === 'Jain Friendly') {
      return MENU_ITEMS.filter((item) => item.isJainFriendly);
    }
    return MENU_ITEMS.filter((item) => item.category === activeTab);
  }, [activeTab]);

  const tabCounts = useMemo(() => {
    return {
      All: MENU_ITEMS.length,
      'Coffee & Brews': MENU_ITEMS.filter((m) => m.category === 'Coffee & Brews').length,
      'Artisan Mains': MENU_ITEMS.filter((m) => m.category === 'Artisan Mains').length,
      Desserts: MENU_ITEMS.filter((m) => m.category === 'Desserts').length,
      'Jain Friendly': MENU_ITEMS.filter((m) => m.isJainFriendly).length,
    };
  }, []);

  const markAdded = (id: string) => {
    setRecentlyAdded((prev) => ({ ...prev, [id]: true }));
    setTimeout(() => {
      setRecentlyAdded((prev) => ({ ...prev, [id]: false }));
    }, 1100);
  };

  const handleAddMenuItem = (item: MenuItem) => {
    onAddItem({ id: item.id, name: item.name, price: item.price, kind: 'item' });
    markAdded(item.id);
  };

  const handleAddConciergeItem = (rec: ConciergeRecommendation) => {
    onAddItem({ id: rec.id, name: rec.name, price: rec.price, kind: rec.kind });
    markAdded(`rec-${rec.id}`);
  };

  const handleAddAllRecommendations = () => {
    if (!conciergeResult) return;
    for (const rec of conciergeResult.recommendations) {
      onAddItem({ id: rec.id, name: rec.name, price: rec.price, kind: rec.kind });
    }
    markAdded('rec-all');
  };

  const submitConcierge = async (
    customPrompt?: string,
    customDietary?: string,
    customBudget?: string
  ) => {
    const queryPrompt = customPrompt ?? prompt;
    const queryDietary = customDietary ?? dietary;
    const queryBudget = customBudget ?? budgetInr;

    if (!queryPrompt.trim() && queryDietary === 'Any' && !queryBudget.trim()) {
      setConciergeError('Enter your mood, dietary preference, or a budget in ₹.');
      return;
    }

    setLoadingConcierge(true);
    setConciergeError(null);

    try {
      const response = await fetch('/api/concierge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: queryPrompt,
          dietary: queryDietary === 'Any' ? '' : queryDietary,
          budgetInr: queryBudget ? Number(queryBudget) : undefined,
        }),
      });
      const data = (await response.json()) as ConciergeResponse & { error?: string };
      if (!response.ok) {
        throw new Error(data.error || 'Could not fetch barista recommendation.');
      }
      setConciergeResult(data);
    } catch (err: unknown) {
      setConciergeError(
        err instanceof Error ? err.message : 'Unable to reach AI Barista Concierge.'
      );
    } finally {
      setLoadingConcierge(false);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitConcierge();
  };

  return (
    <section id="menu" className="py-16 sm:py-20 bg-[#FAF7F2] border-b border-[#1E1B18]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold tracking-wider uppercase text-[#C85A32] mb-2">
              Full Menu With Photos
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1E1B18] tracking-tight text-balance">
              Explore Our Menu
            </h2>
          </div>
          <p className="text-sm text-[#5A524A] max-w-md">
            See every dish clearly before you order, or ask our AI Barista to pick items for your mood and budget.
          </p>
        </div>

        {/* AI Barista Concierge Box */}
        <div className="mb-12 bg-[#1E1B18] text-[#FAF7F2] rounded-lg p-6 sm:p-8 border border-[#1E1B18]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#C85A32] mb-2">
                <Coffee className="w-4 h-4" aria-hidden="true" />
                <span>AI Barista Concierge</span>
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#FAF7F2] mb-3">
                Not sure what to order?
              </h3>
              <p className="text-sm text-[#FAF7F2]/80 leading-relaxed mb-5">
                Tell us what you feel like eating or drinking, your dietary preference (including strict
                Jain), and your budget in ₹. We&apos;ll recommend the best match from our menu.
              </p>

              <div className="flex flex-wrap gap-2">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => {
                      setPrompt(q.prompt);
                      setDietary(q.dietary);
                      setBudgetInr(q.budget);
                      void submitConcierge(q.prompt, q.dietary, q.budget);
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-[#FAF7F2]/90 bg-[#FAF7F2]/10 hover:bg-[#C85A32] rounded-md transition-colors whitespace-nowrap"
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7">
              <form onSubmit={handleFormSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="concierge-mood"
                      className="block text-xs font-medium text-[#FAF7F2]/80 mb-1.5"
                    >
                      What are you in the mood for?
                    </label>
                    <input
                      id="concierge-mood"
                      type="text"
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="e.g., Light evening snack with iced coffee"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] text-[#1E1B18] placeholder:text-[#5A524A]/70 rounded-md focus:outline-2 focus:outline-[#C85A32]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="concierge-dietary"
                      className="block text-xs font-medium text-[#FAF7F2]/80 mb-1.5"
                    >
                      Dietary preference
                    </label>
                    <select
                      id="concierge-dietary"
                      value={dietary}
                      onChange={(e) => setDietary(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] text-[#1E1B18] rounded-md focus:outline-2 focus:outline-[#C85A32]"
                    >
                      <option value="Any">Any preference</option>
                      <option value="Strictly Jain (No Onion/Garlic)">
                        Strictly Jain (No Onion/Garlic)
                      </option>
                      <option value="Vegetarian">Vegetarian</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="concierge-budget"
                      className="block text-xs font-medium text-[#FAF7F2]/80 mb-1.5"
                    >
                      Budget limit (₹)
                    </label>
                    <input
                      id="concierge-budget"
                      type="number"
                      min={200}
                      max={10000}
                      step={50}
                      value={budgetInr}
                      onChange={(e) => setBudgetInr(e.target.value)}
                      placeholder="e.g., 900"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] text-[#1E1B18] placeholder:text-[#5A524A]/70 rounded-md tabular-nums focus:outline-2 focus:outline-[#C85A32]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="submit"
                    disabled={loadingConcierge}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#FAF7F2] bg-[#C85A32] hover:bg-[#A64623] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
                  >
                    {loadingConcierge ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>Finding Dishes...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ask AI Barista</span>
                      </>
                    )}
                  </button>
                  {conciergeError && (
                    <p className="text-xs text-[#F3B099]" role="alert">
                      {conciergeError}
                    </p>
                  )}
                </div>
              </form>

              {conciergeResult && (
                <div className="mt-6 pt-6 border-t border-[#FAF7F2]/15 space-y-4">
                  <p className="text-sm text-[#FAF7F2]/90 italic font-serif leading-relaxed">
                    &ldquo;{conciergeResult.baristaNote}&rdquo;
                  </p>

                  <div className="space-y-2.5">
                    {conciergeResult.recommendations.map((rec) => {
                      const added = Boolean(recentlyAdded[`rec-${rec.id}`]);
                      return (
                        <div
                          key={rec.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-[#FAF7F2]/8 border border-[#FAF7F2]/12 rounded-md"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#FAF7F2]/70 mb-0.5">
                              <span>{rec.category}</span>
                              {rec.isJainFriendly && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-[#F3B099]">Jain Friendly</span>
                                </>
                              )}
                            </div>
                            <p className="text-sm font-semibold text-[#FAF7F2]">{rec.name}</p>
                            <p className="text-xs text-[#FAF7F2]/75">{rec.reason}</p>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="text-sm font-semibold text-[#FAF7F2] tabular-nums">
                              {formatInr(rec.price)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAddConciergeItem(rec)}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                                added
                                  ? 'bg-[#C85A32] text-[#FAF7F2]'
                                  : 'bg-[#FAF7F2] text-[#1E1B18] hover:bg-[#C85A32] hover:text-[#FAF7F2]'
                              }`}
                            >
                              {added ? (
                                <>
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Added</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Add</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {conciergeResult.recommendations.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <span className="text-xs text-[#FAF7F2]/80 tabular-nums">
                        Combined total: <strong>{formatInr(conciergeResult.totalPrice)}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={handleAddAllRecommendations}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#C85A32] text-[#FAF7F2] hover:bg-[#A64623] rounded-md transition-colors whitespace-nowrap"
                      >
                        {recentlyAdded['rec-all'] ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>All Items Added</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Add All to Order</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Menu categories"
          className="flex flex-wrap items-center gap-2 mb-8 pb-4 border-b border-[#1E1B18]/10"
        >
          {FILTER_TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                role="tab"
                aria-selected={isActive}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  isActive
                    ? 'bg-[#1E1B18] text-[#FAF7F2]'
                    : 'bg-[#F3EDE3] text-[#5A524A] hover:text-[#1E1B18]'
                }`}
              >
                {tab} ({tabCounts[tab]})
              </button>
            );
          })}
        </div>

        {/* Filtered Menu Grid with Dish Pictures */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
          {filteredItems.map((item) => {
            const isAdded = Boolean(recentlyAdded[item.id]);
            return (
              <article
                key={item.id}
                className="group flex flex-col bg-[#FAF7F2] border border-[#1E1B18]/12 rounded-lg overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="relative">
                  <MenuCardImage src={item.image} alt={item.name} category={item.category} />
                  {item.isMostOrdered && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 text-[11px] font-semibold tracking-wide bg-[#FAF7F2]/95 text-[#C85A32] border border-[#C85A32]/25 rounded-sm">
                      Most Ordered
                    </span>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#5A524A] mb-1.5">
                      <div className="flex items-center gap-2">
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{item.prepTimeMins} min</span>
                      </div>
                      {item.isJainFriendly && (
                        <span className="text-[#C85A32] font-semibold">Jain Friendly</span>
                      )}
                    </div>

                    <h3 className="font-serif text-xl font-semibold text-[#1E1B18] mb-2">
                      {item.name}
                    </h3>
                    <p className="text-sm text-[#5A524A] leading-relaxed mb-2.5">
                      {item.description}
                    </p>
                    <p className="text-xs text-[#8A7F74]">{item.tastingNotes}</p>
                  </div>

                  <div className="pt-3.5 border-t border-[#1E1B18]/10 flex items-center justify-between gap-3">
                    <span className="text-base font-semibold text-[#1E1B18] tabular-nums">
                      {formatInr(item.price)}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleAddMenuItem(item)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        isAdded
                          ? 'bg-[#C85A32] text-[#FAF7F2]'
                          : 'border border-[#1E1B18]/25 text-[#1E1B18] hover:bg-[#1E1B18] hover:text-[#FAF7F2]'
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
