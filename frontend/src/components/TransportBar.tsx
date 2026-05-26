'use client';

import { Play, Square, Volume2, Wifi, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Slider } from '@/components/ui/Slider';
import { useStore } from '@/lib/store';

interface Props {
  connected: boolean;
  audioReady: boolean;
  onTogglePlay: () => void;
  onBpmChange: (bpm: number) => void;
  onEnableAudio: () => void;
}

export function TransportBar({
  connected,
  audioReady,
  onTogglePlay,
  onBpmChange,
  onEnableAudio,
}: Props) {
  const bpm = useStore((s) => s.bpm);
  const playing = useStore((s) => s.isPlaying);
  const count = useStore((s) => Object.keys(s.users).length);

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-edge bg-bg-panel px-4 py-3">
      <div className="flex items-center gap-3">
        {audioReady ? (
          <Button
            size="lg"
            variant={playing ? 'danger' : 'default'}
            onClick={onTogglePlay}
            disabled={!connected}
            className="min-w-[112px]"
          >
            {playing ? (
              <>
                <Square className="h-4 w-4 fill-current" /> Stop
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" /> Play
              </>
            )}
          </Button>
        ) : (
          <Button size="lg" onClick={onEnableAudio}>
            <Volume2 className="h-4 w-4" />
            Enable audio
          </Button>
        )}

        <div className="hidden h-8 w-px bg-edge md:block" />

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs uppercase tracking-widest text-mute-high">BPM</span>
          <span className="w-12 font-mono text-2xl font-semibold text-white tabular-nums">{bpm}</span>
          <div className="w-40">
            <Slider
              min={40}
              max={240}
              step={1}
              value={[bpm]}
              onValueChange={(v) => onBpmChange(v[0] ?? bpm)}
              aria-label="BPM"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 text-xs font-mono">
        <span
          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 ${
            connected ? 'border-track-hat/40 text-track-hat' : 'border-track-kick/40 text-track-kick'
          }`}
        >
          {connected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
          {connected ? 'live' : 'offline'}
        </span>
        <span className="rounded-md border border-edge px-2 py-1 text-mute-high">
          {count} {count === 1 ? 'user' : 'users'}
        </span>
      </div>
    </div>
  );
}
