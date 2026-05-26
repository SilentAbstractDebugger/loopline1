'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import * as Tone from 'tone';

import { engine } from '@/lib/audioEngine';
import { getSocket, closeSocket } from '@/lib/socket';
import { useStore } from '@/lib/store';
import {
  CellToggled,
  ChatMessage,
  CursorMoved,
  RoomState,
  TransportSynced,
  User,
} from '@/types/loopline';

const CURSOR_MIN_MS = 40;

export function useSequencer(roomId: string, userName: string) {
  const sock = useRef<Socket | null>(null);
  const lastCursor = useRef(0);
  const clockOffsetMs = useRef(0);
  const audioReadyRef = useRef(false);

  const [connected, setConnected] = useState(false);
  const [audioReady, setAudioReady] = useState(false);

  useEffect(() => {
    audioReadyRef.current = audioReady;
  }, [audioReady]);

  useEffect(() => {
    const unsub = useStore.subscribe((s) => {
      engine.setGrid(s.grid);
      engine.setBpm(s.bpm);
    });
    return unsub;
  }, []);

  useEffect(() => {
    engine.onStep((step) => useStore.getState().setStep(step));
  }, []);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:3001';
    const store = useStore.getState();
    store.setRoom(roomId);

    const s = getSocket();
    sock.current = s;

    let cancelled = false;
    const measureClock = async () => {
      try {
        const t0 = Date.now();
        const res = await fetch(`${url}/api/time`, { cache: 'no-store' });
        if (!res.ok) return;
        const { serverTime } = (await res.json()) as { serverTime: number };
        const rtt = Date.now() - t0;
        // serverTime was captured ~rtt/2 ago
        const serverNow = serverTime + rtt / 2;
        if (!cancelled) clockOffsetMs.current = serverNow - Date.now();
      } catch {
        // offline — assume zero offset
      }
    };

    const onConnect = () => {
      setConnected(true);
      s.emit('join-room', { roomId, userName });
      measureClock();
    };

    const onRoomState = (p: RoomState) => {
      store.setMyId(p.yourId);
      store.setGrid(p.grid);
      store.setBpm(p.bpm);
      store.setPlaying(p.isPlaying);
      store.setUsers(p.users);
      engine.setGrid(p.grid);
      engine.setBpm(p.bpm);
    };

    const onCellToggled = (p: CellToggled) => store.toggleCell(p.row, p.col, p.value, p.userId);
    const onBpm = ({ bpm }: { bpm: number }) => {
      store.setBpm(bpm);
      engine.setBpm(bpm);
    };
    const onUserJoined = ({ userId, user }: { userId: string; user: User }) =>
      store.addUser(userId, user);
    const onUserLeft = ({ userId }: { userId: string }) => store.removeUser(userId);
    const onCursor = (p: CursorMoved) => store.moveCursor(p.userId, p.x, p.y);

    const onTransport = (p: TransportSynced) => {
      if (!audioReadyRef.current) return;
      if (p.action === 'play') {
        const serverNow = Date.now() + clockOffsetMs.current;
        const at = engine.scheduleAt(p.serverTargetTime, serverNow);
        engine.play(at);
        store.setPlaying(true);
      } else {
        engine.stop();
        store.setPlaying(false);
      }
    };

    const onChat = (m: ChatMessage) => store.pushChat(m);
    const onDisconnect = () => setConnected(false);

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);
    s.on('room-state', onRoomState);
    s.on('cell-toggled', onCellToggled);
    s.on('bpm-changed', onBpm);
    s.on('user-joined', onUserJoined);
    s.on('user-left', onUserLeft);
    s.on('cursor-moved', onCursor);
    s.on('transport-synced', onTransport);
    s.on('chat-msged', onChat);

    if (s.connected) onConnect();

    return () => {
      cancelled = true;
      s.off('connect', onConnect);
      s.off('disconnect', onDisconnect);
      s.off('room-state', onRoomState);
      s.off('cell-toggled', onCellToggled);
      s.off('bpm-changed', onBpm);
      s.off('user-joined', onUserJoined);
      s.off('user-left', onUserLeft);
      s.off('cursor-moved', onCursor);
      s.off('transport-synced', onTransport);
      s.off('chat-msged', onChat);
      closeSocket();
      sock.current = null;
      useStore.getState().reset();
    };
  }, [roomId, userName]);

  const enableAudio = useCallback(async () => {
    await engine.start();
    setAudioReady(true);
  }, []);

  const toggleCell = useCallback(
    (row: number, col: number) => {
      const s = useStore.getState();
      const next = !(s.grid[row]?.[col] ?? false);
      s.toggleCell(row, col, next, s.myId ?? 'local');
      sock.current?.emit('cell-toggle', { roomId, row, col, value: next });
    },
    [roomId],
  );

  const changeBpm = useCallback(
    (bpm: number) => {
      const n = Math.min(240, Math.max(40, Math.round(bpm)));
      useStore.getState().setBpm(n);
      engine.setBpm(n);
      sock.current?.emit('bpm-change', { roomId, bpm: n });
    },
    [roomId],
  );

  const togglePlay = useCallback(async () => {
    await engine.start();
    setAudioReady(true);
    if (engine.isPlaying) {
      engine.stop();
      useStore.getState().setPlaying(false);
      sock.current?.emit('transport-sync', {
        roomId,
        action: 'stop',
        serverTargetTime: Date.now() + clockOffsetMs.current,
      });
    } else {
      const wallTarget = Date.now() + 200;
      engine.play(Tone.now() + 0.2);
      useStore.getState().setPlaying(true);
      sock.current?.emit('transport-sync', {
        roomId,
        action: 'play',
        serverTargetTime: wallTarget + clockOffsetMs.current,
      });
    }
  }, [roomId]);

  const sendCursor = useCallback(
    (x: number, y: number) => {
      const now = performance.now();
      if (now - lastCursor.current < CURSOR_MIN_MS) return;
      lastCursor.current = now;
      sock.current?.emit('cursor-move', { roomId, x, y });
    },
    [roomId],
  );

  const sendChat = useCallback(
    (text: string) => {
      const t = text.trim();
      if (!t) return;
      sock.current?.emit('chat-msg', { roomId, message: t });
    },
    [roomId],
  );

  return {
    connected,
    audioReady,
    enableAudio,
    toggleCell,
    changeBpm,
    togglePlay,
    sendCursor,
    sendChat,
  };
}
