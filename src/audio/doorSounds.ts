/**
 * Door sounds, synthesised (no recordings yet):
 * - chime: PLACEHOLDER(door-chime) a neutral two-partial bell, not the
 *   E235 chime, until the user's own recording replaces it (CLAUDE.md, Sound);
 * - open/close: PLACEHOLDER(door-sound) the leaves running in their tracks
 *   (filtered noise and a motor hum) for the door motion time;
 * - shut: PLACEHOLDER(door-sound) the leaves meeting the seal.
 */
import type { DoorCue } from '../sim/doorCues.ts';
import { DOOR_CLOSING_S, DOOR_OPENING_S } from '../sim/doorMotion.ts';

let noiseBuffer: AudioBuffer | null = null;

/** One second of white noise, shared by all noise sounds of a context. */
function noise(ctx: BaseAudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let seed = 1;
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 16807) % 2147483647; // fixed sequence: the same sound every time
    data[i] = (seed / 2147483647) * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

/** A gain node with a decaying strike envelope. */
function strike(ctx: BaseAudioContext, out: AudioNode, when: number, peak: number, decay: number): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(peak, when + 0.005);
  g.gain.setTargetAtTime(0, when + 0.005, decay);
  g.connect(out);
  return g;
}

function tone(ctx: BaseAudioContext, out: AudioNode, freq: number, when: number, length: number): void {
  const o = ctx.createOscillator();
  o.frequency.value = freq;
  o.connect(out);
  o.start(when);
  o.stop(when + length);
}

// Placeholder bell: fundamental and one inharmonic partial, decaying.
const CHIME_HZ = 784;
const CHIME_PARTIAL = 2.76;
const CHIME_DECAY_S = 0.35;

function chime(ctx: BaseAudioContext, out: AudioNode, when: number): void {
  const length = CHIME_DECAY_S * 6;
  tone(ctx, strike(ctx, out, when, 0.3, CHIME_DECAY_S), CHIME_HZ, when, length);
  tone(ctx, strike(ctx, out, when, 0.08, CHIME_DECAY_S / 3), CHIME_HZ * CHIME_PARTIAL, when, length);
}

const RUN_FILTER_HZ = 420;
const MOTOR_HZ = 110;

function run(ctx: BaseAudioContext, out: AudioNode, when: number, length: number, closing: boolean): void {
  const env = ctx.createGain();
  const ramp = Math.min(0.4, length / 3);
  env.gain.setValueAtTime(0, when);
  env.gain.linearRampToValueAtTime(1, when + ramp);
  env.gain.setValueAtTime(1, when + length - ramp);
  env.gain.linearRampToValueAtTime(0, when + length);
  env.connect(out);

  const src = ctx.createBufferSource();
  src.buffer = noise(ctx);
  src.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = closing ? RUN_FILTER_HZ * 1.15 : RUN_FILTER_HZ;
  band.Q.value = 0.9;
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0.22;
  src.connect(band).connect(noiseGain).connect(env);
  src.start(when);
  src.stop(when + length);

  // The motor speeds up and slows down with the leaves.
  const motor = ctx.createOscillator();
  motor.type = 'triangle';
  motor.frequency.setValueAtTime(MOTOR_HZ * 0.7, when);
  motor.frequency.linearRampToValueAtTime(MOTOR_HZ, when + length / 2);
  motor.frequency.linearRampToValueAtTime(MOTOR_HZ * 0.7, when + length);
  const motorGain = ctx.createGain();
  motorGain.gain.value = 0.05;
  motor.connect(motorGain).connect(env);
  motor.start(when);
  motor.stop(when + length);
}

function shut(ctx: BaseAudioContext, out: AudioNode, when: number): void {
  const thud = ctx.createOscillator();
  thud.frequency.setValueAtTime(90, when);
  thud.frequency.exponentialRampToValueAtTime(45, when + 0.2);
  thud.connect(strike(ctx, out, when, 0.5, 0.06));
  thud.start(when);
  thud.stop(when + 0.4);

  const click = ctx.createBufferSource();
  click.buffer = noise(ctx);
  const high = ctx.createBiquadFilter();
  high.type = 'highpass';
  high.frequency.value = 1500;
  click.connect(high).connect(strike(ctx, out, when, 0.25, 0.015));
  click.start(when);
  click.stop(when + 0.1);
}

/** Plays a door cue now (or at `when`), panned to the platform side: −1 left … 1 right. */
export function playDoorCue(ctx: BaseAudioContext, out: AudioNode, cue: DoorCue, pan: number, when = ctx.currentTime): void {
  const panner = ctx.createStereoPanner();
  panner.pan.value = pan;
  panner.connect(out);
  if (cue === 'chime') chime(ctx, panner, when);
  else if (cue === 'open') run(ctx, panner, when, DOOR_OPENING_S, false);
  else if (cue === 'close') run(ctx, panner, when, DOOR_CLOSING_S, true);
  else shut(ctx, panner, when);
}
