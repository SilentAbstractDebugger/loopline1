import { io, Socket } from 'socket.io-client';

let s: Socket | null = null;

export function getSocket(): Socket {
  if (s) return s;
  const url = process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:3001';
  s = io(url, {
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 600,
    reconnectionDelayMax: 4000,
    timeout: 8000,
  });
  return s;
}

export function closeSocket(): void {
  if (s) {
    s.removeAllListeners();
    s.disconnect();
    s = null;
  }
}
