export const ROWS = 8;
export const COLS = 16;

export interface User {
  name: string;
  color: string;
  x: number;
  y: number;
}

export interface Room {
  grid: boolean[][];
  bpm: number;
  isPlaying: boolean;
  users: Record<string, User>;
  lastTouched: number;
}

export interface JoinPayload {
  roomId: string;
  userName?: string;
}

export interface TogglePayload {
  roomId: string;
  row: number;
  col: number;
  value: boolean;
}

export interface BpmPayload {
  roomId: string;
  bpm: number;
}

export interface TransportPayload {
  roomId: string;
  action: 'play' | 'stop';
  serverTargetTime: number;
}

export interface CursorPayload {
  roomId: string;
  x: number;
  y: number;
}

export interface ChatPayload {
  roomId: string;
  message: string;
}
