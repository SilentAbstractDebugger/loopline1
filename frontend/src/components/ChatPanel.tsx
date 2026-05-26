'use client';

import { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useStore } from '@/lib/store';

interface Props {
  onSend: (msg: string) => void;
}

export function ChatPanel({ onSend }: Props) {
  const chat = useStore((s) => s.chat);
  const myId = useStore((s) => s.myId);
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [chat.length]);

  const submit = () => {
    if (!draft.trim()) return;
    onSend(draft);
    setDraft('');
  };

  return (
    <div className="flex h-full min-h-[260px] flex-col rounded-xl border border-edge bg-bg-panel">
      <div className="flex items-center gap-2 border-b border-edge px-4 py-3 text-xs font-mono uppercase tracking-widest text-mute-high">
        <MessageSquare className="h-3.5 w-3.5" />
        Chat
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-2" aria-live="polite">
        {chat.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-mute">No messages yet.</p>
        ) : (
          chat.map((m, i) => {
            const mine = m.userId === myId;
            return (
              <div
                key={`${m.userId}-${m.timestamp}-${i}`}
                className="mb-2 rounded-md bg-bg-elevated px-3 py-2 animate-fadeIn"
              >
                <div className="flex items-baseline gap-2 text-xs">
                  <span className="font-semibold" style={{ color: m.color }}>
                    {m.name}
                    {mine && <span className="ml-1 text-[10px] font-mono text-mute">(you)</span>}
                  </span>
                  <span className="text-[10px] text-mute">{m.timestamp}</span>
                </div>
                <p className="mt-0.5 break-words text-sm text-white">{m.message}</p>
              </div>
            );
          })
        )}
      </div>
      <div className="flex gap-2 border-t border-edge p-3">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              submit();
            }
          }}
          placeholder="Type a message"
          maxLength={280}
        />
        <Button size="icon" onClick={submit} aria-label="Send">
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
