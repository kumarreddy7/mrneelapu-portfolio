// Helpers for the tests: a made-up clock, and the server's side of a snapshot.
export class Clock {
  constructor() {
    this.time = 1000;
    this.tasks = [];
    this.now = () => this.time;
    this.later = (run, wait) => this.tasks.push({ run, due: this.time + wait });
  }

  // Runs everything that is due up to the given time, in order.
  runTo(end) {
    for (;;) {
      const next = this.tasks.reduce((best, task) => (task.due <= end && (!best || task.due < best.due) ? task : best), null);
      if (!next) break;
      this.tasks.splice(this.tasks.indexOf(next), 1);
      this.time = Math.max(this.time, next.due);
      next.run();
    }
    this.time = end;
  }

  every(period, run) {
    const again = () => {
      this.later(again, period);
      run();
    };
    this.later(again, period);
  }
}

export function encodeSnapshot({ tick, lastSeq, players, shots }) {
  const bytes = [2];
  const add = (size, method, value) => {
    const data = new DataView(new ArrayBuffer(size));
    data[method](0, value, true);
    bytes.push(...new Uint8Array(data.buffer));
  };
  const place = ({ x, z }) => {
    add(2, 'setInt16', Math.round(x * 500));
    add(2, 'setInt16', Math.round(z * 500));
  };
  add(4, 'setUint32', tick);
  add(4, 'setUint32', lastSeq);
  bytes.push(players.length);
  for (const p of players) {
    bytes.push(p.id, (p.alive ? 1 : 0) | (p.bot ? 2 : 0) | (p.shield ? 4 : 0) | (p.away ? 8 : 0), p.health);
    place(p);
    add(2, 'setInt16', Math.round(p.aim * 10000));
    add(2, 'setUint16', p.score);
  }
  bytes.push(shots.length);
  for (const s of shots) {
    bytes.push(s.shooter, s.hit, s.killed ? 1 : 0);
    place(s.from);
    place(s.to);
  }
  return new Uint8Array(bytes);
}
