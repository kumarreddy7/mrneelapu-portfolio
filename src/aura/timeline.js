import { wrapAngle } from './protocol.js';
import { SNAPSHOT_EVERY, TICK_MS } from './rules.js';

const SAMPLES = 30; // Two seconds of snapshots
const MARGIN = 0.4; // Spare ticks, for uneven frame times
const CATCH_UP = 0.15; // The view may run this much faster or slower than real time
const JUMP_TICKS = 15;
const TELEPORT = 2; // Moving further than this between snapshots is a respawn

// Keeps recent snapshots and decides which moment of the game to show other
// players at. That moment is slightly in the past, so that there is a snapshot
// on both sides of it. How far back depends on how unevenly snapshots arrive.
export class Timeline {
  constructor() {
    this.snapshots = [];
    this.samples = []; // Tick number minus local time, for recent arrivals
    this.offset = null;
    this.shown = 0;
    this.last = 0;
  }

  get newest() {
    return this.snapshots[this.snapshots.length - 1];
  }

  add(snapshot, now) {
    if (this.newest && snapshot.tick <= this.newest.tick) return;
    const sample = snapshot.tick - now / TICK_MS;
    const previous = this.samples[this.samples.length - 1];
    if (previous !== undefined && Math.abs(sample - previous) > JUMP_TICKS * 2) {
      // The server or this page was paused. Old timings no longer apply.
      this.samples = [];
      this.snapshots = [];
      this.offset = null;
    }
    this.samples.push(sample);
    if (this.samples.length > SAMPLES) this.samples.shift();
    this.snapshots.push(snapshot);
    while (this.snapshots.length > 2 && this.snapshots[1].tick < this.shown - 1) this.snapshots.shift();
    if (this.snapshots.length > 90) this.snapshots.shift();
  }

  // The tick that would be arriving now on a good moment of this connection.
  arriving(now) {
    return Math.max(...this.samples) + now / TICK_MS;
  }

  // Moves the view to the given local time and returns the tick to show.
  advance(now) {
    if (!this.newest) return 0;
    const sorted = [...this.samples].sort((a, b) => a - b);
    const late = sorted[Math.floor(sorted.length * 0.05)];
    const target = late - SNAPSHOT_EVERY - MARGIN;
    if (this.offset === null || Math.abs(target - this.offset) > JUMP_TICKS) {
      this.offset = target;
      this.shown = 0;
    } else {
      const most = (CATCH_UP * (now - this.last)) / TICK_MS;
      this.offset += Math.max(-most, Math.min(most, target - this.offset));
    }
    this.last = now;
    // Never past the newest snapshot, because that would be a guess, and never backwards.
    this.shown = Math.max(this.shown, Math.min(this.offset + now / TICK_MS, this.newest.tick));
    this.shown = Math.max(this.shown, this.snapshots[0].tick);
    return this.shown;
  }

  delayMs(now) {
    return this.newest ? Math.max(0, this.arriving(now) - this.shown) * TICK_MS : 0;
  }

  // Every player as they were at the shown moment.
  players() {
    if (!this.newest) return [];
    let index = this.snapshots.length - 1;
    while (index > 0 && this.snapshots[index].tick > this.shown) index--;
    const before = this.snapshots[index];
    const after = this.snapshots[index + 1];
    if (!after) return before.players;
    const t = (this.shown - before.tick) / (after.tick - before.tick);
    return before.players.map((a) => {
      const b = after.players.find((player) => player.id === a.id);
      if (!b || !a.alive || !b.alive || Math.hypot(b.x - a.x, b.z - a.z) > TELEPORT) return a;
      return { ...a, x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, aim: a.aim + wrapAngle(b.aim - a.aim) * t };
    });
  }
}
