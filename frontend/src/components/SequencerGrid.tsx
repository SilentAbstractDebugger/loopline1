'use client';

import { memo, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useStore } from '@/lib/store';
import { COLS, ROWS, TRACKS, TRACK_COLOR, Track } from '@/types/loopline';
import { cn } from '@/lib/utils';

interface Props {
  onToggleCell: (row: number, col: number) => void;
}

interface CellProps {
  row: number;
  col: number;
  active: boolean;
  current: boolean;
  trackColor: string;
  authorColor?: string;
  onToggle: (row: number, col: number) => void;
}

const Cell = memo(function Cell({
  row,
  col,
  active,
  current,
  trackColor,
  authorColor,
  onToggle,
}: CellProps) {
  const beatStart = col % 4 === 0;
  const click = useCallback(() => onToggle(row, col), [row, col, onToggle]);

  const style: React.CSSProperties = {};
  if (active) {
    style.backgroundColor = trackColor;
    style.borderColor = trackColor;
    style.boxShadow = current
      ? `0 0 24px ${trackColor}, inset 0 0 6px rgba(255,255,255,0.35)`
      : `0 0 8px ${trackColor}55, inset 0 0 4px rgba(255,255,255,0.18)`;
  }

  return (
    <button
      type="button"
      aria-label={`${TRACKS[row]} ${col + 1}`}
      aria-pressed={active}
      onClick={click}
      className={cn(
        'relative aspect-square w-full rounded-md border border-edge bg-bg-panel transition-colors duration-100 hover:bg-bg-elevated',
        beatStart && 'border-l-2 border-l-edge',
      )}
      style={style}
    >
      {active && (
        <motion.span
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 380, damping: 22 }}
          className="absolute inset-1 rounded-sm"
          style={{
            background: `radial-gradient(circle at 50% 35%, rgba(255,255,255,0.55), ${trackColor} 70%)`,
          }}
        />
      )}
      {authorColor && (
        <span
          className="absolute -right-1 -top-1 h-2 w-2 rounded-full ring-2 ring-bg-base"
          style={{ backgroundColor: authorColor }}
        />
      )}
    </button>
  );
});

function Ruler({ step }: { step: number }) {
  return (
    <div
      className="mb-2 grid gap-1.5 pl-[88px]"
      style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: COLS }, (_, i) => (
        <div
          key={i}
          className={cn(
            'text-center text-[10px] font-mono',
            i === step ? 'text-accent-bright' : i % 4 === 0 ? 'text-mute-high' : 'text-mute/60',
          )}
        >
          {i + 1}
        </div>
      ))}
    </div>
  );
}

export function SequencerGrid({ onToggleCell }: Props) {
  const grid = useStore((s) => s.grid);
  const step = useStore((s) => s.activeStep);
  const users = useStore((s) => s.users);
  const authors = useStore((s) => s.cellAuthors);

  const authorColors = useMemo(() => {
    const m: Record<string, string> = {};
    for (const [key, uid] of Object.entries(authors)) {
      const u = users[uid];
      if (u) m[key] = u.color;
    }
    return m;
  }, [authors, users]);

  return (
    <div className="rounded-xl border border-edge bg-bg-base p-4 shadow-2xl">
      <Ruler step={step} />
      <div className="flex flex-col gap-1.5">
        {Array.from({ length: ROWS }, (_, row) => {
          const track = TRACKS[row] as Track;
          const color = TRACK_COLOR[track];
          return (
            <div key={row} className="flex items-center gap-3">
              <div
                className="w-20 shrink-0 truncate rounded-md border border-edge bg-bg-panel px-2 py-1.5 text-xs font-mono"
                style={{ color }}
              >
                {track}
              </div>
              <div
                className="grid w-full gap-1.5"
                style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: COLS }, (_, col) => {
                  const key = `${row}:${col}`;
                  return (
                    <Cell
                      key={key}
                      row={row}
                      col={col}
                      active={grid[row]?.[col] ?? false}
                      current={step === col}
                      trackColor={color}
                      authorColor={authorColors[key]}
                      onToggle={onToggleCell}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
