export const ROWS = 8;
export const COLS = 16;

export type Grid = boolean[][];

export const TRACKS = ['Kick', 'Snare', 'CHat', 'OHat', 'Clap', 'Tom', 'Perc', 'Cymbal'] as const;
export type Track = (typeof TRACKS)[number];

export const TRACK_COLOR: Record<Track, string> = {
  Kick: '#F85149',
  Snare: '#D29922',
  CHat: '#3FB950',
  OHat: '#00D2FF',
  Clap: '#FF007F',
  Tom: '#8A2BE2',
  Perc: '#A78BFA',
  Cymbal: '#FBBF24',
};

export interface User {
  name: string;
  color: string;
  x: number;
  y: number;
}

export interface RoomState {
  grid: Grid;
  bpm: number;
  isPlaying: boolean;
  users: Record<string, User>;
  yourId: string;
}

export interface CellToggled {
  row: number;
  col: number;
  value: boolean;
  userId: string;
}

export interface CursorMoved {
  userId: string;
  x: number;
  y: number;
}

export interface ChatMessage {
  userId: string;
  name: string;
  color: string;
  message: string;
  timestamp: string;
}

export interface TransportSynced {
  action: 'play' | 'stop';
  serverTargetTime: number;
}
