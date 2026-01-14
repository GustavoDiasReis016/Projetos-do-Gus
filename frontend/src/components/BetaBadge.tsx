'use client';

import { motion } from 'framer-motion';

export function BetaBadge() {
  return (
    <motion.span
      className="inline-flex items-center rounded-full bg-white/5 px-2 py-1 text-[10px] font-semibold tracking-wide text-white/70 ring-1 ring-white/10"
      animate={{ opacity: [0.55, 1, 0.55] }}
      transition={{ duration: 1.6, repeat: Infinity }}
    >
      BETA
    </motion.span>
  );
}
