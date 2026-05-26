# Loopline

Multiplayer step sequencer. Open a room, share the URL, click cells.

## Run

```bash
# backend
cd backend
cp .env.example .env
npm i
npx prisma generate
npm run dev

# frontend (in another terminal)
cd frontend
cp .env.local.example .env.local
npm i
npm run dev
```

Then open `http://localhost:3000`. Postgres is optional — without it the
server still works, you just lose persistence between restarts.

## Stack

- Next.js 14 + Tailwind for the UI
- Tone.js for the audio engine
- Socket.IO for state sync, with `volatile.emit` for cursors
- Express + Prisma on the server
- zustand for client state

## Notes on timing

Tone.js owns the audio clock. The sequencer uses `Tone.Sequence` at 16th notes
with a 150 ms look-ahead. Playhead updates go through `Tone.Draw` so they
land on the same callback the audio does.

For play sync across clients, we ship a wall-clock target time
(`Date.now() + 200ms`) over the socket. On connect each client measures its
clock offset against `/api/time`, so the receiving end can compute when
that wall-clock target arrives in its own audio context. Once started, every
client runs its own deterministic schedule.

## Keyboard

`Space` — play/stop
