'use client';

import { Users } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '@/lib/store';

export function PresencePanel() {
  const users = useStore((s) => s.users);
  const myId = useStore((s) => s.myId);
  const entries = Object.entries(users);

  return (
    <div className="rounded-xl border border-edge bg-bg-panel p-4">
      <div className="mb-3 flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-mute-high">
        <Users className="h-3.5 w-3.5" />
        Online ({entries.length})
      </div>
      <ul className="flex flex-col gap-1.5">
        <AnimatePresence>
          {entries.map(([id, user]) => (
            <motion.li
              key={id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.18 }}
              className="flex items-center gap-2 rounded-md bg-bg-elevated px-2 py-1.5 text-sm"
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: user.color, boxShadow: `0 0 6px ${user.color}` }}
              />
              <span className="truncate text-white">{user.name}</span>
              {id === myId && (
                <span className="ml-auto text-[10px] font-mono uppercase text-mute">you</span>
              )}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
