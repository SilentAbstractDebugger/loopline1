import { create } from 'zustand';
import { ChatMessage, COLS, Grid, ROWS, User } from '@/types/loopline';

interface State {
  roomId: string | null;
  myId: string | null;
  grid: Grid;
  bpm: number;
  isPlaying: boolean;
  activeStep: number;
  users: Record<string, User>;
  chat: ChatMessage[];
  cellAuthors: Record<string, string>;
}

interface Actions {
  setRoom: (id: string) => void;
  setMyId: (id: string) => void;
  setGrid: (g: Grid) => void;
  setBpm: (n: number) => void;
  setPlaying: (b: boolean) => void;
  setStep: (n: number) => void;
  setUsers: (u: Record<string, User>) => void;
  addUser: (id: string, u: User) => void;
  removeUser: (id: string) => void;
  moveCursor: (id: string, x: number, y: number) => void;
  toggleCell: (row: number, col: number, value: boolean, authorId: string) => void;
  pushChat: (m: ChatMessage) => void;
  reset: () => void;
}

const empty = (): Grid =>
  Array.from({ length: ROWS }, () => Array<boolean>(COLS).fill(false));

const initial: State = {
  roomId: null,
  myId: null,
  grid: empty(),
  bpm: 120,
  isPlaying: false,
  activeStep: -1,
  users: {},
  chat: [],
  cellAuthors: {},
};

export const useStore = create<State & Actions>((set) => ({
  ...initial,
  setRoom: (roomId) => set({ roomId }),
  setMyId: (myId) => set({ myId }),
  setGrid: (grid) => set({ grid: grid.map((r) => r.slice()) }),
  setBpm: (bpm) => set({ bpm }),
  setPlaying: (isPlaying) => set({ isPlaying }),
  setStep: (activeStep) => set({ activeStep }),
  setUsers: (users) => set({ users: { ...users } }),
  addUser: (id, u) => set((s) => ({ users: { ...s.users, [id]: u } })),
  removeUser: (id) =>
    set((s) => {
      const next = { ...s.users };
      delete next[id];
      return { users: next };
    }),
  moveCursor: (id, x, y) =>
    set((s) => {
      const u = s.users[id];
      if (!u) return s;
      return { users: { ...s.users, [id]: { ...u, x, y } } };
    }),
  toggleCell: (row, col, value, authorId) =>
    set((s) => {
      const grid = s.grid.map((r) => r.slice());
      grid[row][col] = value;
      const key = `${row}:${col}`;
      const authors = { ...s.cellAuthors };
      if (value) authors[key] = authorId;
      else delete authors[key];
      return { grid, cellAuthors: authors };
    }),
  pushChat: (m) => set((s) => ({ chat: [...s.chat.slice(-99), m] })),
  reset: () => set({ ...initial, grid: empty() }),
}));
