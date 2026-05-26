import * as Tone from 'tone';
import { COLS, Grid, ROWS, TRACKS, Track } from '@/types/loopline';

const SUBDIVISION = '16n';
const LOOK_AHEAD = 0.15;
const LEAD_TIME = 0.05;

type Voice = {
  trigger: (time: number, vel?: number) => void;
  dispose: () => void;
};

type Graph = {
  voices: Record<Track, Voice>;
  bus: Tone.Gain;
  reverb: Tone.Reverb;
  limiter: Tone.Limiter;
};

function makeVoices(out: Tone.InputNode): Record<Track, Voice> {
  const kick = new Tone.MembraneSynth({
    pitchDecay: 0.05,
    octaves: 6,
    envelope: { attack: 0.001, decay: 0.32, sustain: 0.01, release: 1.2 },
  }).connect(out);

  const snareNoise = new Tone.NoiseSynth({
    noise: { type: 'white' },
    envelope: { attack: 0.001, decay: 0.18, sustain: 0 },
  }).connect(out);
  const snareBody = new Tone.MembraneSynth({
    pitchDecay: 0.02,
    octaves: 2,
    envelope: { attack: 0.001, decay: 0.12, sustain: 0 },
  }).connect(out);

  const cHat = new Tone.MetalSynth({
    envelope: { attack: 0.001, decay: 0.08, release: 0.02 },
    harmonicity: 5.1,
    modulationIndex: 32,
    resonance: 4000,
    octaves: 1.5,
  }).connect(out);
  cHat.volume.value = -18;

  const oHat = new Tone.MetalSynth({
    envelope: { attack: 0.001, decay: 0.45, release: 0.3 },
    harmonicity: 5.1,
    modulationIndex: 32,
    resonance: 4000,
    octaves: 1.5,
  }).connect(out);
  oHat.volume.value = -22;

  const clap = new Tone.NoiseSynth({
    noise: { type: 'pink' },
    envelope: { attack: 0.005, decay: 0.2, sustain: 0 },
  }).connect(out);

  const tom = new Tone.MembraneSynth({
    pitchDecay: 0.04,
    octaves: 4,
    envelope: { attack: 0.001, decay: 0.4, sustain: 0.01, release: 1.0 },
  }).connect(out);

  const perc = new Tone.Synth({
    oscillator: { type: 'triangle' },
    envelope: { attack: 0.001, decay: 0.1, sustain: 0.0, release: 0.2 },
  }).connect(out);

  const cymbal = new Tone.MetalSynth({
    envelope: { attack: 0.001, decay: 1.2, release: 0.4 },
    harmonicity: 8,
    modulationIndex: 40,
    resonance: 7000,
    octaves: 1.2,
  }).connect(out);
  cymbal.volume.value = -24;

  return {
    Kick: {
      trigger: (t, v = 1) => kick.triggerAttackRelease('C1', '8n', t, v),
      dispose: () => kick.dispose(),
    },
    Snare: {
      trigger: (t, v = 1) => {
        snareNoise.triggerAttackRelease('16n', t, v * 0.9);
        snareBody.triggerAttackRelease('G2', '16n', t, v * 0.6);
      },
      dispose: () => {
        snareNoise.dispose();
        snareBody.dispose();
      },
    },
    CHat: {
      trigger: (t, v = 1) => cHat.triggerAttackRelease('C5', '32n', t, v * 0.7),
      dispose: () => cHat.dispose(),
    },
    OHat: {
      trigger: (t, v = 1) => oHat.triggerAttackRelease('C5', '8n', t, v * 0.65),
      dispose: () => oHat.dispose(),
    },
    Clap: {
      trigger: (t, v = 1) => clap.triggerAttackRelease('16n', t, v * 0.9),
      dispose: () => clap.dispose(),
    },
    Tom: {
      trigger: (t, v = 1) => tom.triggerAttackRelease('A1', '8n', t, v),
      dispose: () => tom.dispose(),
    },
    Perc: {
      trigger: (t, v = 1) => perc.triggerAttackRelease('D5', '16n', t, v * 0.7),
      dispose: () => perc.dispose(),
    },
    Cymbal: {
      trigger: (t, v = 1) => cymbal.triggerAttackRelease('C6', '4n', t, v * 0.6),
      dispose: () => cymbal.dispose(),
    },
  };
}

function makeGraph(): Graph {
  const limiter = new Tone.Limiter(-1).toDestination();
  const reverb = new Tone.Reverb({ decay: 1.6, wet: 0.18 }).connect(limiter);
  const bus = new Tone.Gain(0.85).connect(reverb);
  return { voices: makeVoices(bus), bus, reverb, limiter };
}

function emptyGrid(): Grid {
  return Array.from({ length: ROWS }, () => Array<boolean>(COLS).fill(false));
}

export class Engine {
  private graph: Graph | null = null;
  private seq: Tone.Sequence<number> | null = null;
  private grid: Grid = emptyGrid();
  private onStepCb: ((step: number) => void) | null = null;
  private ready = false;
  private starting = false;

  async start(): Promise<void> {
    if (this.ready) return;
    if (this.starting) {
      while (!this.ready) await new Promise((r) => setTimeout(r, 16));
      return;
    }
    this.starting = true;
    try {
      await Tone.start();
      Tone.getContext().lookAhead = LOOK_AHEAD;
      this.graph = makeGraph();
      await this.graph.reverb.ready;

      const steps = Array.from({ length: COLS }, (_, i) => i);
      this.seq = new Tone.Sequence<number>(
        (time, step) => {
          const grid = this.grid;
          for (let row = 0; row < ROWS; row++) {
            if (grid[row]?.[step]) {
              this.graph?.voices[TRACKS[row]].trigger(time);
            }
          }
          Tone.getDraw().schedule(() => {
            this.onStepCb?.(step);
          }, time);
        },
        steps,
        SUBDIVISION,
      );
      this.ready = true;
    } finally {
      this.starting = false;
    }
  }

  setGrid(grid: Grid): void {
    this.grid = grid.map((r) => r.slice());
  }

  setBpm(bpm: number): void {
    const clamped = Math.min(240, Math.max(40, Math.round(bpm)));
    Tone.getTransport().bpm.rampTo(clamped, 0.05);
  }

  onStep(cb: (step: number) => void): void {
    this.onStepCb = cb;
  }

  play(at?: number): void {
    if (!this.ready || !this.seq) return;
    const t = Tone.getTransport();
    if (t.state === 'started') return;
    const when = at ?? Tone.now() + LEAD_TIME;
    t.position = '0:0:0';
    this.seq.start(0);
    t.start(when);
  }

  stop(): void {
    if (!this.ready || !this.seq) return;
    const t = Tone.getTransport();
    if (t.state !== 'started') return;
    t.stop();
    this.seq.stop();
    t.position = '0:0:0';
    this.onStepCb?.(-1);
  }

  get isPlaying(): boolean {
    return Tone.getTransport().state === 'started';
  }

  scheduleAt(serverTargetMs: number, serverNowMs: number): number {
    const wallDelta = (serverTargetMs - serverNowMs) / 1000;
    return Tone.now() + Math.max(LEAD_TIME, wallDelta);
  }
}

export const engine = new Engine();

export async function renderWav(grid: Grid, bpm: number): Promise<Blob> {
  const beats = COLS / 4;
  const duration = (60 / bpm) * beats + 1.5;

  const buffer = await Tone.Offline(
    async ({ transport }) => {
      transport.bpm.value = bpm;
      const limiter = new Tone.Limiter(-1).toDestination();
      const reverb = new Tone.Reverb({ decay: 1.6, wet: 0.18 }).connect(limiter);
      await reverb.ready;
      const bus = new Tone.Gain(0.85).connect(reverb);
      const voices = makeVoices(bus);
      const steps = Array.from({ length: COLS }, (_, i) => i);
      const seq = new Tone.Sequence<number>(
        (time, step) => {
          for (let row = 0; row < ROWS; row++) {
            if (grid[row]?.[step]) voices[TRACKS[row]].trigger(time);
          }
        },
        steps,
        SUBDIVISION,
      );
      seq.start(0);
      transport.start(0);
    },
    duration,
    2,
  );

  return encodeWav(buffer.get() as AudioBuffer);
}

function encodeWav(buffer: AudioBuffer): Blob {
  const channels = buffer.numberOfChannels;
  const rate = buffer.sampleRate;
  const bits = 16;
  const blockAlign = channels * (bits / 8);
  const frames = buffer.length;
  const dataLen = frames * blockAlign;
  const ab = new ArrayBuffer(44 + dataLen);
  const view = new DataView(ab);

  let off = 0;
  const str = (s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
    off += s.length;
  };
  const u32 = (n: number) => {
    view.setUint32(off, n, true);
    off += 4;
  };
  const u16 = (n: number) => {
    view.setUint16(off, n, true);
    off += 2;
  };

  str('RIFF');
  u32(36 + dataLen);
  str('WAVE');
  str('fmt ');
  u32(16);
  u16(1);
  u16(channels);
  u32(rate);
  u32(rate * blockAlign);
  u16(blockAlign);
  u16(bits);
  str('data');
  u32(dataLen);

  const data: Float32Array[] = [];
  for (let c = 0; c < channels; c++) data.push(buffer.getChannelData(c));

  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < channels; c++) {
      const s = Math.max(-1, Math.min(1, data[c][i]));
      view.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      off += 2;
    }
  }

  return new Blob([ab], { type: 'audio/wav' });
}
