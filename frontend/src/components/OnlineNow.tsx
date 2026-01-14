'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useSocket } from '@/lib/useSocket';
import type { StatsPayload } from '@/lib/socketTypes';

function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function OnlineNow() {
  const { socket } = useSocket();
  const [count, setCount] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setCount(randInt(180, 980));
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onStats = (p: StatsPayload) => {
      const c = Number((p as any)?.onlineCount || 0);
      if (Number.isFinite(c) && c > 0) setCount(c);
    };
    socket.on('stats', onStats);
    return () => {
      socket.off('stats', onStats);
    };
  }, [socket]);

  useEffect(() => {
    if (!mounted) return;
    const id = window.setInterval(() => {
      setCount((c) => {
        const delta = randInt(-12, 18);
        const next = c + delta;
        return Math.max(40, Math.min(5000, next));
      });
    }, 2200);

    return () => window.clearInterval(id);
  }, [mounted]);

  return (
    <motion.div
      className="text-xs text-white/65"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <span className="text-white/70">👤</span> <span className="font-semibold text-white">{count}</span>{' '}
      pessoas online agora
    </motion.div>
  );
}
