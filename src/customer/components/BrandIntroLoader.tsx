import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BrandMark } from './BrandMark.tsx';

const SESSION_KEY = 'cacaobloom_intro_seen';

/**
 * Brief, skippable CacaoBloom logo reveal played once per session (~0.8s).
 * Respects prefers-reduced-motion so content is always accessible immediately.
 */
export function BrandIntroLoader() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const seen = sessionStorage.getItem(SESSION_KEY) === '1';
      if (reduced || seen) return;
      setVisible(true);
      sessionStorage.setItem(SESSION_KEY, '1');
      const timer = window.setTimeout(() => setVisible(false), 820);
      return () => window.clearTimeout(timer);
    } catch {
      setVisible(false);
    }
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="cacaobloom-intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.42, ease: [0.16, 1, 0.3, 1] } }}
          onClick={() => setVisible(false)}
          className="fixed inset-0 z-[80] flex cursor-pointer flex-col items-center justify-center bg-[#120906] text-[#FAF6EE]"
          aria-label="Loading CacaoBloom"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center"
          >
            <BrandMark tone="light" size="lg" />
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="mt-4 h-[1px] w-44 origin-center bg-gradient-to-r from-transparent via-[#C8A56B] to-transparent"
            />
            <p className="mt-3 text-[11px] tracking-[0.26em] text-[#DEC087] uppercase">
              Bites. Big Happiness!
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
