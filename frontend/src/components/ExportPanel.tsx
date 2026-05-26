'use client';

import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useStore } from '@/lib/store';
import { renderWav } from '@/lib/audioEngine';

interface Props {
  roomId: string;
}

export function ExportPanel({ roomId }: Props) {
  const grid = useStore((s) => s.grid);
  const bpm = useStore((s) => s.bpm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastKb, setLastKb] = useState<number | null>(null);

  const hasContent = grid.some((r) => r.some(Boolean));

  const onExport = async () => {
    setError(null);
    setBusy(true);
    try {
      const blob = await renderWav(grid, bpm);
      setLastKb(blob.size / 1024);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      a.download = `loopline-${roomId}-${bpm}bpm-${stamp}.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 100);
    } catch (err) {
      setError((err as Error).message ?? 'Render failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-edge bg-bg-panel p-4">
      <div className="mb-3 flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-mute-high">
        <Download className="h-3.5 w-3.5" />
        Export
      </div>
      <p className="mb-3 text-xs text-mute-high">
        Renders one loop offline and downloads it as a WAV.
      </p>
      <Button onClick={onExport} disabled={busy || !hasContent} className="w-full">
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Rendering
          </>
        ) : (
          <>
            <Download className="h-4 w-4" /> {hasContent ? 'Download WAV' : 'Grid is empty'}
          </>
        )}
      </Button>
      {error && (
        <p className="mt-2 text-xs text-track-kick" role="alert">
          {error}
        </p>
      )}
      {lastKb !== null && !error && (
        <p className="mt-2 text-xs text-mute">Last: {lastKb.toFixed(1)} KB</p>
      )}
    </div>
  );
}
