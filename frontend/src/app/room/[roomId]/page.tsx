'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { RoomWorkspace } from '@/components/RoomWorkspace';

export default function RoomPage() {
  const params = useParams<{ roomId: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const [name, setName] = useState<string | null>(null);

  const roomId = decodeURIComponent(params.roomId ?? '');

  useEffect(() => {
    const q = search.get('name');
    if (q && q.trim()) {
      setName(q.trim().slice(0, 24));
      return;
    }
    let stored: string | null = null;
    try {
      stored = sessionStorage.getItem('loopline.userName');
    } catch {
      stored = null;
    }
    if (stored && stored.trim()) {
      setName(stored.trim().slice(0, 24));
    } else {
      router.replace(`/?room=${encodeURIComponent(roomId)}`);
    }
  }, [search, roomId, router]);

  if (!roomId) {
    return <main className="flex min-h-screen items-center justify-center text-mute-high">Invalid room.</main>;
  }
  if (!name) {
    return <main className="flex min-h-screen items-center justify-center text-mute-high">Loading</main>;
  }

  return <RoomWorkspace roomId={roomId} userName={name} />;
}
