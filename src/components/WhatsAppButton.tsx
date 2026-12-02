import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MessageCircle, X, ExternalLink } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';

const QUICK_TOPICS = [
  {
    label: 'Get a Quote on WhatsApp',
    message: 'Hello Ash & Treasures, I would like to request a quote for a gemstone piece.',
  },
  {
    label: 'Product & Sizing Inquiry',
    message: 'Hello Ash & Treasures, I would like guidance on sizing and details for a piece.',
  },
  {
    label: 'Gemstone Availability',
    message: 'Hello Ash & Treasures, I would like to ask about natural gemstone availability.',
  },
  {
    label: 'Order Status & Tracking',
    message: 'Hello Ash & Treasures, I would like to check on my order status.',
  },
  {
    label: 'Delivery & 14-Day Returns',
    message: 'Hello Ash & Treasures, I have a question regarding nationwide delivery or returns.',
  },
];

export function WhatsAppButton() {
  const { settings, cartOpen, searchOpen, quickViewProduct } = useStore();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [chatExpanded, setChatExpanded] = useState(false);

  const isPdp = pathname.startsWith('/product/');
  const hasOverlayOpen = cartOpen || searchOpen || Boolean(quickViewProduct);

  useEffect(() => {
    const onChatState = (e: Event) => {
      const detail = (e as CustomEvent<{ expanded?: boolean }>).detail;
      setChatExpanded(Boolean(detail?.expanded));
      if (detail?.expanded) setOpen(false);
    };
    window.addEventListener('ash:ai-chat-state', onChatState);
    return () => window.removeEventListener('ash:ai-chat-state', onChatState);
  }, []);

  if (chatExpanded || hasOverlayOpen) {
    return null;
  }

  const buildWaUrl = (text: string) => {
    const cleanPhone = settings.whatsappBusinessNumber.replace(/[^0-9]/g, '') || '923001234567';
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div
      className={`fixed right-[108px] sm:right-[198px] z-40 flex flex-col items-end gap-2.5 ${
        isPdp ? 'bottom-20 lg:bottom-5' : 'bottom-4 sm:bottom-5'
      }`}
    >
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="w-[calc(100vw-1.5rem)] max-w-80 bg-white rounded-2xl border border-[#E8DDCC] boutique-shadow overflow-hidden"
          >
            <div className="bg-[#263B32] text-white px-4 sm:px-5 py-3.5 sm:py-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="font-serif text-base font-medium">
                  Get a Quote on WhatsApp
                </h3>
                <p className="text-xs text-[#E8DDCC] mt-0.5">
                  Chat directly with Ash &amp; Treasures
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-9 h-9 -mr-1.5 -mt-1 flex items-center justify-center text-[#E8DDCC] hover:text-white rounded-lg"
                aria-label="Close WhatsApp assistant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 sm:p-4 bg-[#FCF9F3] space-y-2 max-h-[55vh] overflow-y-auto">
              <p className="text-xs text-[#57534E] mb-2">
                Select a topic to open a direct WhatsApp chat or request a custom quote:
              </p>
              {QUICK_TOPICS.map((topic) => (
                <a
                  key={topic.label}
                  href={buildWaUrl(topic.message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-white border border-[#E8DDCC] hover:border-[#B69A65] text-xs font-medium text-[#263B32] transition-colors"
                >
                  <span>{topic.label}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#B69A65] shrink-0" />
                </a>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Get a Quote on WhatsApp"
        className="w-11 h-11 sm:w-auto sm:px-3.5 rounded-full bg-white text-[#263B32] border border-[#B69A65]/70 shadow-md hover:bg-[#FCF9F3] transition-all flex items-center justify-center gap-2 text-xs font-semibold whitespace-nowrap"
      >
        <MessageCircle className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-[#263B32] shrink-0" />
        <span className="hidden sm:inline">Get a Quote on WhatsApp</span>
      </button>
    </div>
  );
}
