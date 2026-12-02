import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatPKR, useStore } from '../context/StoreContext';
import { SafeImage } from './SafeImage';
import { useDialogBehavior } from '../hooks/useDialogBehavior';

const POPULAR_GEMSTONES = [
  'Lapis Lazuli',
  'Nephrite Jade',
  'K2 Jasper',
  'Turkish Blue Chalcedony',
  'Red Jasper',
  'Green Jasper',
  'Kunzite',
];

export function SearchModal() {
  const { searchOpen, setSearchOpen, products } = useStore();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const closeSearch = useCallback(() => setSearchOpen(false), [setSearchOpen]);
  useDialogBehavior(searchOpen, closeSearch);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.gemstone.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q)
    );
  }, [query, products]);

  const go = (path: string) => {
    closeSearch();
    setQuery('');
    navigate(path);
  };

  return (
    <AnimatePresence>
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-6 sm:pt-16 px-3 sm:px-4 pb-4"
          role="dialog"
          aria-modal="true"
          aria-label="Search Ash & Treasures catalogue"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeSearch}
            className="fixed inset-0 bg-[#10251D]/50 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-2xl bg-white rounded-2xl border border-[#E8DDCC] overflow-hidden boutique-shadow flex flex-col max-h-[86dvh]"
          >
            <div className="flex items-center gap-2.5 sm:gap-3 px-4 sm:px-5 py-3 border-b border-[#E8DDCC] shrink-0">
              <Search className="w-5 h-5 text-[#263B32] shrink-0" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Lapis Lazuli, Jade, Gua Sha, Rings..."
                className="flex-1 min-w-0 text-base sm:text-sm text-[#252525] placeholder:text-[#57534E] focus:outline-none"
              />
              <button
                type="button"
                onClick={closeSearch}
                className="w-11 h-11 -mr-1.5 flex items-center justify-center text-[#57534E] hover:text-[#252525] rounded-lg shrink-0"
                aria-label="Close search"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-5 flex-1">
              <div>
                <p className="text-xs font-semibold text-[#57534E] mb-2.5">
                  Browse by Natural Gemstone
                </p>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_GEMSTONES.map((gem) => (
                    <button
                      key={gem}
                      type="button"
                      onClick={() => go(`/shop?gemstone=${encodeURIComponent(gem)}`)}
                      className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-xs font-medium text-[#263B32] hover:border-[#B69A65] transition-colors"
                    >
                      {gem}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#57534E] mb-2.5">
                  {query.trim() ? `Matching Pieces (${results.length})` : 'Featured Pieces'}
                </p>
                {results.length === 0 ? (
                  <p className="text-sm text-[#57534E] py-6 text-center">
                    No pieces matched &ldquo;{query}&rdquo;. Try searching by gemstone such as
                    Lapis, Jade, Jasper, or Chalcedony.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E8DDCC]/60">
                    {results.map((product) => (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => go(`/product/${product.slug}`)}
                        className="w-full py-3 flex items-center gap-3 sm:gap-4 text-left hover:bg-[#FCF9F3] px-2 rounded-lg transition-colors"
                      >
                        <div className="w-12 h-11 sm:w-14 sm:h-12 rounded-lg overflow-hidden bg-[#F6F3ED] shrink-0">
                          <SafeImage
                            src={product.images[0]}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-serif text-sm font-medium text-[#252525] truncate">
                            {product.name}
                          </div>
                          <div className="text-xs text-[#57534E] truncate">
                            {product.gemstone} · {product.category}
                          </div>
                        </div>
                        <div className="text-xs sm:text-sm font-semibold text-[#263B32] tabular-nums shrink-0">
                          {formatPKR(product.price)}
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#B69A65] shrink-0 hidden min-[375px]:block" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
