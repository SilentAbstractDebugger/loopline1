'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { SequencerGrid } from '@/components/SequencerGrid';
import { LiveCursors } from '@/components/LiveCursors';
import { TransportBar } from '@/components/TransportBar';
import { PresencePanel } from '@/components/PresencePanel';
import { ChatPanel } from '@/components/ChatPanel';
import { ExportPanel } from '@/components/ExportPanel';
import { useSequencer } from '@/hooks/useSequencer';
import { useStore } from '@/lib/store';

interface Props {
  roomId: string;
  userName: string;
}

export function RoomWorkspace({ roomId, userName }: Props) {
  const gridRef = useRef<HTMLDivElement>(null);
  const seq = useSequencer(roomId, userName);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        seq.togglePlay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [seq]);

  return (
    <main className="min-h-screen bg-bg-base px-4 py-6 lg:px-8">
      <header className="mx-auto mb-6 flex max-w-7xl items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4" />
              Exit
            </Button>
          </Link>
          <div>
            <h1 className="font-mono text-lg font-semibold tracking-tight text-white">
              <span className="text-accent-bright">●</span> Loopline
            </h1>
            <p className="font-mono text-xs text-mute">
              room: <span className="text-mute-high">{roomId}</span>
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-mono text-xs uppercase tracking-widest text-mute-high">as</p>
          <p className="text-sm font-medium text-white">{userName}</p>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-4">
          <TransportBar
            connected={seq.connected}
            audioReady={seq.audioReady}
            onTogglePlay={seq.togglePlay}
            onBpmChange={seq.changeBpm}
            onEnableAudio={seq.enableAudio}
          />

          <div ref={gridRef} className="relative">
            <SequencerGrid onToggleCell={seq.toggleCell} />
            <LiveCursors containerRef={gridRef} onMove={seq.sendCursor} />
          </div>

          <KeyboardHint />
        </div>

        <aside className="flex flex-col gap-4">
          <PresencePanel />
          <ExportPanel roomId={roomId} />
          <ChatPanel onSend={seq.sendChat} />
        </aside>
      </div>
    </main>
  );
}

function KeyboardHint() {
  const playing = useStore((s) => s.isPlaying);
  return (
    <p className="text-center text-xs text-mute">
      <kbd className="rounded border border-edge bg-bg-panel px-1.5 py-0.5 font-mono text-[10px]">
        Space
      </kbd>{' '}
      to {playing ? 'stop' : 'play'} · click cells to sequence
    </p>
  );
}
