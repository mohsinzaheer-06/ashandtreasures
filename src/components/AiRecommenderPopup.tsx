import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ShoppingBag, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatPKR, useStore } from '../context/StoreContext';
import { SafeImage } from './SafeImage';
import { useDialogBehavior } from '../hooks/useDialogBehavior';
import { INITIAL_DISCOUNT_CODES } from '../data/catalog';
import { recommendProductsFromStore } from '../utils/assistantEngine';
import { safeFetchJson } from '../utils/api';
import type { Product } from '../types';

interface AiRecommendationItem {
  product: Product;
  matchReason: string;
  howToUseTip: string;
}

const RECIPIENTS = ['Myself', 'Gift for Her', 'Gift for Him', 'Home / Desk Stone Art'];
const INTENTIONS = [
  'Calm & Grounding',
  'Timeless Everyday Wear',
  'Statement Gift',
  'Facial Gua Sha & Wellness',
  'Study / Living Room Decor',
];
const BUDGETS = ['Under Rs. 4,500', 'Rs. 4,500 – Rs. 7,000', 'Any Budget'];

export function AiRecommenderPopup({ modalOnly = false }: { modalOnly?: boolean }) {
  const { addToCart, products, settings, cartOpen, searchOpen, quickViewProduct } = useStore();
  const { pathname } = useLocation();
  const [nudgeVisible, setNudgeVisible] = useState(false);
  const [nudgeDismissed, setNudgeDismissed] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [chatExpanded, setChatExpanded] = useState(false);

  const [recipient, setRecipient] = useState(RECIPIENTS[0]);
  const [intention, setIntention] = useState(INTENTIONS[0]);
  const [budget, setBudget] = useState(BUDGETS[2]);
  const [customQuery, setCustomQuery] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState('');
  const [results, setResults] = useState<AiRecommendationItem[]>([]);

  const closeModal = useCallback(() => setModalOpen(false), []);
  useDialogBehavior(modalOpen, closeModal);

  const isPdp = pathname.startsWith('/product/');
  const hasOverlayOpen = cartOpen || searchOpen || Boolean(quickViewProduct);

  useEffect(() => {
    const onChatState = (e: Event) => {
      const detail = (e as CustomEvent<{ expanded?: boolean }>).detail;
      setChatExpanded(Boolean(detail?.expanded));
      if (detail?.expanded) setNudgeVisible(false);
    };
    const onOpenRecommender = () => {
      setNudgeVisible(false);
      setModalOpen(true);
    };
    window.addEventListener('ash:ai-chat-state', onChatState);
    window.addEventListener('ash:open-ai-recommender', onOpenRecommender);
    return () => {
      window.removeEventListener('ash:ai-chat-state', onChatState);
      window.removeEventListener('ash:open-ai-recommender', onOpenRecommender);
    };
  }, []);

  useEffect(() => {
    if (modalOnly) return;
    const timer = window.setTimeout(() => {
      if (!nudgeDismissed && !chatExpanded) setNudgeVisible(true);
    }, 10000);
    return () => window.clearTimeout(timer);
  }, [modalOnly, nudgeDismissed, chatExpanded]);

  const handleRecommend = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setResults([]);
    setSummary('');

    try {
      const res = await safeFetchJson<{
        summary?: string;
        recommendations?: AiRecommendationItem[];
        error?: string;
      }>('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient,
          intention,
          budget,
          query: customQuery,
        }),
      });
      if (res.isStaticFallback) {
        const localRec = recommendProductsFromStore(
          {
            products,
            settings,
            discountCodes: INITIAL_DISCOUNT_CODES,
            orders: [],
            users: [],
          },
          { recipient, intention, budget, query: customQuery }
        );
        setSummary(localRec.summary);
        setResults(localRec.recommendations);
        return;
      }
      if (!res.ok || !res.data) {
        setError(res.error || 'Could not generate recommendations right now.');
        setLoading(false);
        return;
      }
      setSummary(res.data.summary || '');
      setResults(Array.isArray(res.data.recommendations) ? res.data.recommendations : []);
    } catch {
      const localRec = recommendProductsFromStore(
        {
          products,
          settings,
          discountCodes: INITIAL_DISCOUNT_CODES,
          orders: [],
          users: [],
        },
        { recipient, intention, budget, query: customQuery }
      );
      setSummary(localRec.summary);
      setResults(localRec.recommendations);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Bottom-Left Small Non-Blocking Prompt / Trigger */}
      {!modalOnly && !chatExpanded && !hasOverlayOpen && (
        <div
          className={`fixed left-3 sm:left-5 z-40 flex flex-col items-start gap-2.5 max-w-[calc(100vw-1.5rem)] sm:max-w-[290px] ${
            isPdp ? 'bottom-20 lg:bottom-5' : 'bottom-4 sm:bottom-5'
          }`}
        >
          <AnimatePresence>
            {nudgeVisible && !modalOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.96 }}
                transition={{ duration: 0.22 }}
                className="w-[calc(100vw-1.5rem)] max-w-[290px] bg-white border border-[#E8DDCC] rounded-2xl p-4 boutique-shadow space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#725B2C]">
                    <Sparkles className="w-3.5 h-3.5 text-[#B69A65]" />
                    <span>Gemstone Guide</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNudgeVisible(false);
                      setNudgeDismissed(true);
                    }}
                    aria-label="Dismiss AI recommendations popup"
                    className="w-8 h-8 -mr-1.5 -mt-1.5 flex items-center justify-center text-[#57534E] hover:text-[#263B32] rounded-lg"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="font-serif text-base font-medium text-[#263B32] leading-snug">
                  Don&apos;t know what you&apos;re looking for?
                </p>
                <p className="text-xs text-[#57534E] leading-relaxed">
                  Let our AI gemstone curator pair natural stones and stone art to your style or
                  gifting occasion.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setNudgeVisible(false);
                    setModalOpen(true);
                  }}
                  className="w-full h-10 rounded-lg bg-[#263B32] text-white text-xs font-semibold hover:bg-[#10251D] transition-colors flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#B69A65]" />
                  Get AI Recommendations
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNudgeVisible(false);
                    setNudgeDismissed(true);
                    window.dispatchEvent(new CustomEvent('ash:open-ai-chat'));
                  }}
                  className="w-full text-center text-[11px] font-semibold text-[#263B32] hover:underline pt-0.5"
                >
                  Or chat in English / اردو / Roman Urdu →
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {!modalOpen && (
            <button
              type="button"
              onClick={() => {
                setNudgeVisible(false);
                setModalOpen(true);
              }}
              aria-label="Get AI Gemstone Recommendations"
              className="h-11 px-3 sm:px-3.5 rounded-full bg-white text-[#263B32] border border-[#B69A65]/70 shadow-md hover:bg-[#FCF9F3] transition-all flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-[#B69A65] shrink-0" />
              <span className="hidden sm:inline">Get AI Recommendations</span>
              <span className="sm:hidden">AI Guide</span>
            </button>
          )}
        </div>
      )}

      {/* Interactive AI Recommender Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
              className="fixed inset-0 bg-[#10251D]/55 backdrop-blur-[2px]"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 12 }}
              transition={{ duration: 0.2 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="ai-recommender-title"
              className="relative z-10 w-full max-w-2xl bg-white rounded-2xl border border-[#E8DDCC] boutique-shadow overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="bg-[#263B32] text-white px-4 sm:px-6 py-4 flex items-center justify-between gap-4 shrink-0">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#B69A65] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    AI Gemstone Curator
                  </p>
                  <h2 id="ai-recommender-title" className="font-serif text-lg sm:text-2xl font-medium">
                    Don&apos;t know what you&apos;re looking for?
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close AI Recommendations"
                  className="w-10 h-10 -mr-1.5 flex items-center justify-center rounded-lg text-[#E8DDCC] hover:text-white hover:bg-white/10 shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 sm:p-6 overflow-y-auto space-y-6">
                <form onSubmit={handleRecommend} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#263B32] mb-1.5">
                        Who is it for?
                      </label>
                      <select
                        value={recipient}
                        onChange={(e) => setRecipient(e.target.value)}
                        className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-xs font-medium text-[#252525] focus:outline-none focus:border-[#B69A65]"
                      >
                        {RECIPIENTS.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#263B32] mb-1.5">
                        Purpose or Style
                      </label>
                      <select
                        value={intention}
                        onChange={(e) => setIntention(e.target.value)}
                        className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-xs font-medium text-[#252525] focus:outline-none focus:border-[#B69A65]"
                      >
                        {INTENTIONS.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#263B32] mb-1.5">
                        Budget Range
                      </label>
                      <select
                        value={budget}
                        onChange={(e) => setBudget(e.target.value)}
                        className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-xs font-medium text-[#252525] focus:outline-none focus:border-[#B69A65]"
                      >
                        {BUDGETS.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="ai-custom-query"
                      className="block text-xs font-semibold text-[#263B32] mb-1.5"
                    >
                      Tell us what feels right{' '}
                      <span className="font-normal text-[#57534E]">(optional)</span>
                    </label>
                    <input
                      id="ai-custom-query"
                      type="text"
                      value={customQuery}
                      onChange={(e) => setCustomQuery(e.target.value)}
                      placeholder="e.g. A calming blue gift for my sister, or desk stone art..."
                      className="w-full h-11 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-11 rounded-lg bg-[#263B32] text-white text-sm font-semibold hover:bg-[#10251D] disabled:opacity-55 transition-colors flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4 text-[#B69A65]" />
                    {loading ? 'Curating Natural Matches...' : 'Get AI Recommendations'}
                  </button>
                </form>

                {error && (
                  <div className="p-3.5 rounded-xl bg-[#ffdad6] text-[#93000a] text-xs font-medium">
                    {error}
                  </div>
                )}

                {results.length > 0 && (
                  <div className="space-y-4 pt-2 border-t border-[#E8DDCC]">
                    {summary && (
                      <p className="text-sm text-[#263B32] font-medium bg-[#FCF9F3] border border-[#E8DDCC] rounded-xl p-3.5">
                        {summary}
                      </p>
                    )}

                    <div className="space-y-3">
                      {results.map(({ product, matchReason, howToUseTip }) => (
                        <div
                          key={product.id}
                          className="p-3.5 sm:p-4 rounded-xl border border-[#E8DDCC] bg-white flex flex-col sm:flex-row gap-3.5 sm:gap-4 items-start"
                        >
                          <Link
                            to={`/product/${product.slug}`}
                            onClick={closeModal}
                            className="w-full sm:w-28 aspect-[4/3] sm:aspect-auto sm:h-24 rounded-lg overflow-hidden bg-[#F6F3ED] shrink-0"
                          >
                            <SafeImage
                              src={product.images[0]}
                              alt={product.name}
                              className="w-full h-full object-cover"
                            />
                          </Link>

                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <Link
                                to={`/product/${product.slug}`}
                                onClick={closeModal}
                                className="font-serif text-base sm:text-lg font-medium text-[#263B32] hover:underline"
                              >
                                {product.name}
                              </Link>
                              <span className="text-sm font-semibold text-[#263B32] tabular-nums">
                                {formatPKR(product.price)}
                              </span>
                            </div>
                            <p className="text-xs text-[#57534E] leading-relaxed">{matchReason}</p>
                            <p className="text-xs text-[#263B32] bg-[#FCF9F3] px-2.5 py-1.5 rounded-lg">
                              <strong>How to use / wear:</strong> {howToUseTip}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => {
                                  addToCart(product, 1);
                                  closeModal();
                                }}
                                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#263B32] text-white text-xs font-semibold hover:bg-[#10251D]"
                              >
                                <ShoppingBag className="w-3.5 h-3.5" />
                                Add to Bag
                              </button>
                              <Link
                                to={`/product/${product.slug}`}
                                onClick={closeModal}
                                className="min-h-[40px] inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-[#E8DDCC] text-xs font-semibold text-[#263B32] hover:border-[#B69A65]"
                              >
                                View Piece
                                <ArrowRight className="w-3 h-3 text-[#B69A65]" />
                              </Link>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
