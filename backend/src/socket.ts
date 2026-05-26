import type { Server, Socket } from 'socket.io';
import * as rooms from './rooms';
import {
  BpmPayload,
  ChatPayload,
  CursorPayload,
  JoinPayload,
  TogglePayload,
  TransportPayload,
} from './types';

const persistTimers = new Map<string, NodeJS.Timeout>();

function debouncePersist(roomId: string): void {
  const t = persistTimers.get(roomId);
  if (t) clearTimeout(t);
  persistTimers.set(
    roomId,
    setTimeout(() => {
      rooms.persist(roomId).catch(() => undefined);
      persistTimers.delete(roomId);
    }, 1500),
  );
}

function cleanName(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const t = raw.trim().slice(0, 24);
  return t.length > 0 ? t : fallback;
}

function cleanMessage(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const t = raw.trim().slice(0, 280);
  return t.length > 0 ? t : null;
}

export function attachHandlers(io: Server, socket: Socket): void {
  let currentRoom: string | null = null;

  socket.on('join-room', async (payload: JoinPayload) => {
    try {
      const id = typeof payload?.roomId === 'string' ? payload.roomId.trim() : '';
      if (!id) {
        socket.emit('error-msg', { message: 'Invalid room id.' });
        return;
      }

      const name = cleanName(payload.userName, `User-${socket.id.substring(0, 4)}`);
      const room = await rooms.getRoom(id);

      socket.join(id);
      currentRoom = id;

      const color = rooms.pickColor(room);
      const user = rooms.addUser(id, socket.id, name, color);
      if (!user) return;

      socket.emit('room-state', {
        grid: room.grid,
        bpm: room.bpm,
        isPlaying: room.isPlaying,
        users: room.users,
        yourId: socket.id,
      });
      socket.to(id).emit('user-joined', { userId: socket.id, user });
    } catch (err) {
      console.error('join-room error:', err);
      socket.emit('error-msg', { message: 'Unable to join room.' });
    }
  });

  socket.on('cell-toggle', (p: TogglePayload) => {
    if (!currentRoom || p.roomId !== currentRoom) return;
    if (!rooms.toggleCell(p.roomId, p.row, p.col, Boolean(p.value))) return;
    socket.to(p.roomId).emit('cell-toggled', {
      row: p.row,
      col: p.col,
      value: Boolean(p.value),
      userId: socket.id,
    });
    debouncePersist(p.roomId);
  });

  socket.on('bpm-change', (p: BpmPayload) => {
    if (!currentRoom || p.roomId !== currentRoom) return;
    const next = rooms.setBpm(p.roomId, p.bpm);
    if (next === null) return;
    socket.to(p.roomId).emit('bpm-changed', { bpm: next });
    debouncePersist(p.roomId);
  });

  socket.on('transport-sync', (p: TransportPayload) => {
    if (!currentRoom || p.roomId !== currentRoom) return;
    if (p.action !== 'play' && p.action !== 'stop') return;
    rooms.setTransport(p.roomId, p.action === 'play');
    socket.to(p.roomId).emit('transport-synced', {
      action: p.action,
      serverTargetTime: Number.isFinite(p.serverTargetTime) ? p.serverTargetTime : Date.now() + 120,
    });
  });

  socket.on('cursor-move', (p: CursorPayload) => {
    if (!currentRoom || p.roomId !== currentRoom) return;
    const x = Math.max(0, Math.min(1, Number(p.x)));
    const y = Math.max(0, Math.min(1, Number(p.y)));
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (!rooms.setCursor(p.roomId, socket.id, x, y)) return;
    socket.to(p.roomId).volatile.emit('cursor-moved', { userId: socket.id, x, y });
  });

  socket.on('chat-msg', (p: ChatPayload) => {
    if (!currentRoom || p.roomId !== currentRoom) return;
    const room = rooms.peek(p.roomId);
    const user = room?.users[socket.id];
    if (!room || !user) return;
    const message = cleanMessage(p.message);
    if (!message) return;
    io.to(p.roomId).emit('chat-msged', {
      userId: socket.id,
      name: user.name,
      color: user.color,
      message,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
  });

  socket.on('disconnect', () => {
    const affected = rooms.dropUser(socket.id);
    for (const id of affected) {
      io.to(id).emit('user-left', { userId: socket.id });
      debouncePersist(id);
    }
    currentRoom = null;
  });
}
