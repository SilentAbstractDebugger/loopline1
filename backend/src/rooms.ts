import { prisma } from './db';
import { COLS, ROWS, Room, User } from './types';

const PALETTE = ['#8A2BE2', '#3FB950', '#D29922', '#F85149', '#00D2FF', '#FF007F'];
const EMPTY_TTL = 1000 * 60 * 10;

const rooms = new Map<string, Room>();
let gcTimer: NodeJS.Timeout | null = null;

function emptyGrid(): boolean[][] {
  return Array.from({ length: ROWS }, () => Array<boolean>(COLS).fill(false));
}

function isGrid(value: unknown): value is boolean[][] {
  if (!Array.isArray(value) || value.length !== ROWS) return false;
  for (const row of value) {
    if (!Array.isArray(row) || row.length !== COLS) return false;
    for (const cell of row) {
      if (typeof cell !== 'boolean') return false;
    }
  }
  return true;
}

export async function getRoom(id: string): Promise<Room> {
  const existing = rooms.get(id);
  if (existing) return existing;

  let bpm = 120;
  let grid = emptyGrid();

  try {
    const stored = await prisma.room.findUnique({ where: { slug: id } });
    if (stored) {
      bpm = stored.bpm;
      if (isGrid(stored.gridJson)) grid = stored.gridJson;
    }
  } catch {
    // DB not available — fall back to defaults.
  }

  const room: Room = {
    grid,
    bpm,
    isPlaying: false,
    users: {},
    lastTouched: Date.now(),
  };
  rooms.set(id, room);
  return room;
}

export function pickColor(room: Room): string {
  const taken = new Set(Object.values(room.users).map((u) => u.color));
  for (const c of PALETTE) {
    if (!taken.has(c)) return c;
  }
  return PALETTE[Object.keys(room.users).length % PALETTE.length];
}

export function addUser(roomId: string, socketId: string, name: string, color: string): User | null {
  const room = rooms.get(roomId);
  if (!room) return null;
  const user: User = { name, color, x: 0, y: 0 };
  room.users[socketId] = user;
  room.lastTouched = Date.now();
  return user;
}

export function dropUser(socketId: string): string[] {
  const affected: string[] = [];
  for (const [id, room] of rooms) {
    if (room.users[socketId]) {
      delete room.users[socketId];
      room.lastTouched = Date.now();
      affected.push(id);
    }
  }
  return affected;
}

export function toggleCell(roomId: string, row: number, col: number, value: boolean): boolean {
  const room = rooms.get(roomId);
  if (!room) return false;
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return false;
  room.grid[row][col] = value;
  room.lastTouched = Date.now();
  return true;
}

export function setBpm(roomId: string, bpm: number): number | null {
  const room = rooms.get(roomId);
  if (!room) return null;
  const next = Math.min(240, Math.max(40, Math.round(bpm)));
  room.bpm = next;
  room.lastTouched = Date.now();
  return next;
}

export function setCursor(roomId: string, socketId: string, x: number, y: number): boolean {
  const room = rooms.get(roomId);
  const user = room?.users[socketId];
  if (!room || !user) return false;
  user.x = x;
  user.y = y;
  return true;
}

export function setTransport(roomId: string, playing: boolean): void {
  const room = rooms.get(roomId);
  if (!room) return;
  room.isPlaying = playing;
  room.lastTouched = Date.now();
}

export function peek(roomId: string): Room | undefined {
  return rooms.get(roomId);
}

export function userCount(roomId: string): number {
  const room = rooms.get(roomId);
  return room ? Object.keys(room.users).length : 0;
}

export async function persist(roomId: string): Promise<void> {
  const room = rooms.get(roomId);
  if (!room) return;
  try {
    await prisma.room.upsert({
      where: { slug: roomId },
      update: { bpm: room.bpm, gridJson: room.grid as unknown as object, updatedAt: new Date() },
      create: { slug: roomId, name: roomId, bpm: room.bpm, gridJson: room.grid as unknown as object },
    });
  } catch {
    // ignore — see getRoom comment
  }
}

export function startGc(): void {
  if (gcTimer) return;
  gcTimer = setInterval(async () => {
    const now = Date.now();
    for (const [id, room] of rooms) {
      const empty = Object.keys(room.users).length === 0;
      if (empty && now - room.lastTouched > EMPTY_TTL) {
        await persist(id);
        rooms.delete(id);
      }
    }
  }, 30_000);
}

export function stopGc(): void {
  if (gcTimer) {
    clearInterval(gcTimer);
    gcTimer = null;
  }
}
