import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server } from 'socket.io';

import { attachHandlers } from './socket';
import * as rooms from './rooms';
import { prisma } from './db';

const PORT = Number(process.env.PORT ?? 3001);
const ORIGIN = process.env.CORS_ORIGIN ?? '*';

const app = express();
app.use(cors({ origin: ORIGIN }));
app.use(express.json({ limit: '512kb' }));

app.get('/health', (_req, res) => {
  res.json({ ok: true, uptime: process.uptime() });
});

app.get('/api/time', (_req, res) => {
  res.json({ serverTime: Date.now() });
});

app.get('/api/rooms/:roomId', async (req, res) => {
  try {
    const room = await rooms.getRoom(req.params.roomId);
    res.json({
      roomId: req.params.roomId,
      bpm: room.bpm,
      grid: room.grid,
      userCount: rooms.userCount(req.params.roomId),
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: ORIGIN, methods: ['GET', 'POST'] },
  pingInterval: 20_000,
  pingTimeout: 25_000,
});

io.on('connection', (socket) => {
  attachHandlers(io, socket);
});

rooms.startGc();

server.listen(PORT, () => {
  console.log(`listening on :${PORT}`);
});

async function shutdown() {
  rooms.stopGc();
  io.close();
  server.close();
  try {
    await prisma.$disconnect();
  } catch {
    // ignore
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
