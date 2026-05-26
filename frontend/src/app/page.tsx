'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const WORDS = ['neon', 'pulse', 'midnight', 'glow', 'flux', 'static', 'echo', 'wave', 'orbit', 'bloom'];

function randomSlug() {
  const a = WORDS[Math.floor(Math.random() * WORDS.length)];
  const b = WORDS[Math.floor(Math.random() * WORDS.length)];
  const n = Math.floor(Math.random() * 900 + 100);
  return `${a}-${b}-${n}`;
}

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [room, setRoom] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const go = () => {
    const n = name.trim();
    if (!n) {
      setError('Enter a name first.');
      return;
    }
    const r = room.trim() || randomSlug();
    setError(null);
    try {
      sessionStorage.setItem('loopline.userName', n);
    } catch {
      // ignore
    }
    start(() => {
      router.push(`/room/${encodeURIComponent(r)}?name=${encodeURIComponent(n)}`);
    });
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-md">
        <div className="mb-8">
          <h1 className="text-5xl font-bold tracking-tight text-white">
            <span className="text-accent-bright">●</span> Loopline
          </h1>
          <p className="mt-2 text-mute-high">A collaborative step sequencer.</p>
        </div>

        <div className="rounded-2xl border border-edge bg-bg-panel/80 p-6 backdrop-blur">
          <label className="mb-1 block text-xs font-mono text-mute-high">Name</label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="dj.you"
            maxLength={24}
            className="mb-4"
            onKeyDown={(e) => {
              if (e.key === 'Enter') go();
            }}
          />

          <label className="mb-1 block text-xs font-mono text-mute-high">
            Room <span className="opacity-60">(optional)</span>
          </label>
          <div className="mb-4 flex gap-2">
            <Input
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="leave blank for random"
              maxLength={48}
              onKeyDown={(e) => {
                if (e.key === 'Enter') go();
              }}
            />
            <Button variant="outline" size="sm" onClick={() => setRoom(randomSlug())} type="button">
              Random
            </Button>
          </div>

          {error && (
            <p className="mb-3 text-xs text-track-kick" role="alert">
              {error}
            </p>
          )}

          <Button onClick={go} disabled={pending} className="w-full" size="lg">
            {pending ? 'Joining' : 'Join'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </main>
  );
}
