'use client';

import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MousePointer2 } from 'lucide-react';
import { useStore } from '@/lib/store';

interface Props {
  containerRef: React.RefObject<HTMLElement>;
  onMove: (x: number, y: number) => void;
}

export function LiveCursors({ containerRef, onMove }: Props) {
  const users = useStore((s) => s.users);
  const myId = useStore((s) => s.myId);
  const rect = useRef<DOMRect | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      rect.current = el.getBoundingClientRect();
    };
    measure();

    const onMoveEvent = (e: PointerEvent) => {
      const r = rect.current;
      if (!r || r.width === 0 || r.height === 0) return;
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      if (x < 0 || x > 1 || y < 0 || y > 1) return;
      onMove(x, y);
    };

    el.addEventListener('pointermove', onMoveEvent);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    const ro = new ResizeObserver(measure);
    ro.observe(el);

    return () => {
      el.removeEventListener('pointermove', onMoveEvent);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      ro.disconnect();
    };
  }, [containerRef, onMove]);

  const remote = Object.entries(users).filter(([id]) => id !== myId);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <AnimatePresence>
        {remote.map(([id, user]) => {
          const r = rect.current;
          if (!r) return null;
          return (
            <motion.div
              key={id}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{
                opacity: 1,
                scale: 1,
                x: user.x * r.width,
                y: user.y * r.height,
              }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ type: 'spring', stiffness: 480, damping: 32, mass: 0.6 }}
              className="absolute left-0 top-0 z-50 flex flex-col items-start"
              style={{ color: user.color }}
            >
              <MousePointer2
                className="h-4 w-4 -translate-y-[1px] drop-shadow-[0_0_4px_currentColor]"
                fill={user.color}
              />
              <span
                className="ml-3 mt-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-white"
                style={{ backgroundColor: user.color }}
              >
                {user.name}
              </span>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
