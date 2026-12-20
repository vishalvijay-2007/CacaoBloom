import { motion } from 'framer-motion';

/**
 * Subtle, compositor-only floating cocoa and botanical accent motifs.
 * Respects prefers-reduced-motion via CSS & motion preferences.
 */
export function FloatingCacao() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <motion.svg
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 0.22, y: 0 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        viewBox="0 0 64 64"
        className="animate-float-slow absolute top-14 left-[6%] hidden h-12 w-12 text-[#C8A56B] lg:block"
      >
        <ellipse cx="32" cy="32" rx="18" ry="26" transform="rotate(-24 32 32)" fill="currentColor" />
        <path
          d="M23 14 C31 27, 33 37, 41 50"
          stroke="#241610"
          strokeWidth="2.5"
          fill="none"
          strokeLinecap="round"
        />
      </motion.svg>

      <motion.svg
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 0.18, y: 0 }}
        transition={{ duration: 1.3, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
        viewBox="0 0 64 64"
        className="animate-float-alt absolute right-[7%] bottom-16 hidden h-14 w-14 text-[#B08A4E] lg:block"
      >
        <path
          d="M14 26 Q32 8 50 26 Q38 48 32 54 Q26 48 14 26 Z"
          fill="currentColor"
        />
        <circle cx="28" cy="27" r="2.2" fill="#241610" opacity="0.55" />
        <circle cx="36" cy="28" r="2.2" fill="#241610" opacity="0.55" />
        <circle cx="32" cy="37" r="2.2" fill="#241610" opacity="0.55" />
      </motion.svg>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.25 }}
        transition={{ duration: 1.5, delay: 0.25 }}
        className="animate-float-slow absolute top-[45%] right-[12%] hidden h-3 w-3 rounded-full bg-[#C8A56B] xl:block"
      />
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.2 }}
        transition={{ duration: 1.4, delay: 0.3 }}
        className="animate-float-alt absolute bottom-28 left-[14%] hidden h-2.5 w-2.5 rounded-full bg-[#F3EDE3] xl:block"
      />
    </div>
  );
}
