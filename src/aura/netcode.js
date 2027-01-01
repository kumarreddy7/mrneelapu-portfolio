import { decode, encodeInput, encodePing, PONG, SNAPSHOT, WELCOME } from './protocol.js';
import { BEAM_TICKS, beamLength, move, TICK_MS, toMove } from './rules.js';
import { Timeline } from './timeline.js';

const PING_EVERY_MS = 1000;
const MOST_STEPS = 8; // Inputs sent at once after a slow frame. The server allows a burst of this size.
const MOST_PENDING = 60;
const MOST_WAITING_SHOTS = 20;
const SNAP_DISTANCE = 1.5; // Larger corrections are shown at once
const SMOOTHING_MS = 90; // A correction shrinks to about a third in this time

// Everything between the connection and the picture. It has no DOM and no
// drawing: times are passed in, so tests can run it on a made-up clock.
export class Netcode {
  constructor(send) {
    this.send = send;
    this.settings = { prediction: true, smoothing: true };
    this.roundTrip = null;
    this.lastPing = -Infinity;
    this.reset(0);
  }

  // Called when the connection is lost. Nothing is sent until the next welcome,
  // because the server counts inputs from 1 again on a new connection.
  stop() {
    this.stopped = true;
  }

  reset(id) {
    this.id = id;
    this.stopped = false;
    this.timeline = new Timeline();
    this.seq = 0;
    this.pending = []; // Inputs the server has not confirmed yet
    this.server = null; // This player in the newest snapshot
    this.before = null; // Predicted places for the last two steps
    this.after = null;
    this.error = { x: 0, z: 0 }; // What is left of a correction that is being smoothed
    this.reload = 0;
    this.lastCorrection = null;
    this.leftover = 0;
    this.lastFrame = null;
    this.events = [];
    this.waitingShots = [];
  }

  receive(bytes, now) {
    const message = decode(bytes);
    if (message?.kind === WELCOME) this.reset(message.id);
    if (message?.kind === PONG) this.roundTrip = now - message.time;
    if (message?.kind === SNAPSHOT && !this.stopped) this.reconcile(message, now);
  }

  reconcile(snapshot, now) {
    if (this.timeline.newest && snapshot.tick <= this.timeline.newest.tick) return;
    this.timeline.add(snapshot, now);
    for (const shot of snapshot.shots) this.queueShot(shot, snapshot.tick);

    const me = snapshot.players.find((player) => player.id === this.id);
    if (!me) return;
    const wasAlive = this.server?.alive;
    if (this.server && me.health < this.server.health) this.events.push({ type: 'hurt', health: me.health });
    this.server = me;
    this.pending = this.pending.filter((input) => input.seq > snapshot.lastSeq);

    const shown = this.after;
    const shownBefore = this.before;
    this.replay();
    if (!shown) return;
    if (this.pending.length === 0 && this.settings.prediction && me.alive) {
      // Nothing was replayed, so keep the last step, moved by the same correction.
      this.before = { x: this.after.x + shownBefore.x - shown.x, z: this.after.z + shownBefore.z - shown.z };
    }
    const gap = { x: shown.x - this.after.x, z: shown.z - this.after.z };
    const size = Math.hypot(gap.x, gap.z);
    this.lastCorrection = size;
    const respawned = me.alive && !wasAlive;
    if (!this.settings.smoothing || respawned || size > SNAP_DISTANCE) {
      this.error = { x: 0, z: 0 };
    } else {
      this.error.x += gap.x;
      this.error.z += gap.z;
    }
  }

  // Starts from the server's answer and repeats the inputs it has not seen yet.
  replay() {
    this.before = { x: this.server.x, z: this.server.z };
    this.after = this.before;
    if (!this.settings.prediction || !this.server.alive) return;
    for (const input of this.pending) this.predict(input);
  }

  predict(input) {
    this.before = this.after;
    this.after = move(this.after.x, this.after.z, input.moveX, input.moveZ);
  }

  // The player's own beam is shown at once. Everyone else's waits for the
  // moment it belongs to, so that it starts where the shooter is drawn.
  queueShot(shot, tick) {
    if (shot.shooter !== this.id) {
      this.waitingShots.push({ tick, shot });
      if (this.waitingShots.length > MOST_WAITING_SHOTS) this.waitingShots.shift();
      return;
    }
    if (!this.settings.prediction) this.events.push({ type: 'beam', ...shot });
    if (shot.hit) this.events.push({ type: 'hit', ...shot });
  }

  step(controls) {
    const input = {
      seq: ++this.seq,
      moveX: toMove(controls.moveX),
      moveZ: toMove(controls.moveZ),
      aim: controls.aim,
      fire: controls.fire,
      viewTick: this.timeline.shown,
    };
    this.pending.push(input);
    this.send(encodeInput(input));
    if (this.reload > 0) this.reload--;
    if (!this.settings.prediction || !this.server.alive) return;
    this.predict(input);
    if (input.fire && this.reload === 0) {
      this.reload = BEAM_TICKS;
      const from = this.after;
      const length = beamLength(from.x, from.z, input.aim, this.others().filter((player) => player.alive && !player.shield));
      const to = { x: from.x + Math.cos(input.aim) * length, z: from.z + Math.sin(input.aim) * length };
      this.events.push({ type: 'beam', shooter: this.id, hit: 0, killed: false, from, to });
    }
  }

  ping(now) {
    if (now - this.lastPing < PING_EVERY_MS) return;
    this.lastPing = now;
    this.send(encodePing(now));
  }

  // Runs once per drawn frame. readControls is called once for each 30 Hz step.
  // Returns what to draw, or null before the first snapshot.
  frame(now, readControls) {
    this.ping(now);
    if (!this.server || this.stopped) return null;
    const passed = this.lastFrame === null ? 0 : now - this.lastFrame;
    this.lastFrame = now;
    this.leftover = Math.min(this.leftover + passed, MOST_STEPS * TICK_MS);
    while (this.leftover >= TICK_MS) {
      this.leftover -= TICK_MS;
      if (this.pending.length < MOST_PENDING) this.step(readControls());
    }
    const shrink = Math.exp(-passed / SMOOTHING_MS);
    this.error.x *= shrink;
    this.error.z *= shrink;
    return this.view(now);
  }

  others() {
    return this.timeline.players().filter((player) => player.id !== this.id);
  }

  view(now) {
    const shownTick = this.timeline.advance(now);
    const due = this.waitingShots.filter(({ tick }) => tick <= shownTick);
    this.waitingShots = this.waitingShots.filter(({ tick }) => tick > shownTick);
    for (const { shot } of due) this.events.push({ type: 'beam', ...shot });
    const events = this.events;
    this.events = [];

    // Draw between the last two steps, because the screen updates more often than 30 times a second.
    const t = this.leftover / TICK_MS;
    const me = {
      ...this.server,
      x: this.before.x + (this.after.x - this.before.x) * t + this.error.x,
      z: this.before.z + (this.after.z - this.before.z) * t + this.error.z,
    };
    return {
      id: this.id,
      me,
      others: this.others(),
      server: { x: this.server.x, z: this.server.z },
      shownTick,
      events,
    };
  }

  stats(now) {
    const newest = this.timeline.newest;
    return {
      roundTrip: this.roundTrip,
      correction: this.settings.prediction ? this.lastCorrection : null,
      delay: this.timeline.delayMs(now),
      // Where the server is now: the newest arrival plus the time it took to get here.
      serverTick: newest ? this.timeline.arriving(now) + (this.roundTrip ?? 0) / 2 / TICK_MS : null,
      waiting: this.pending.length,
      players: newest ? newest.players : [],
    };
  }
}
