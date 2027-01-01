// Messages as bytes, little-endian. The server side, with the layout of each
// message, is projects/aura-protocol/protocol/protocol.go.
const INPUT = 1;
const PING = 2;
export const WELCOME = 1;
export const SNAPSHOT = 2;
export const PONG = 3;

const POSITION_UNIT = 500;
const AIM_UNIT = 10000;

export const wrapAngle = (angle) => angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI));

export function encodeInput({ seq, moveX, moveZ, aim, fire, viewTick }) {
  const bytes = new Uint8Array(14);
  const data = new DataView(bytes.buffer);
  data.setUint8(0, INPUT);
  data.setUint32(1, seq, true);
  data.setInt8(5, moveX);
  data.setInt8(6, moveZ);
  data.setInt16(7, Math.round(wrapAngle(aim) * AIM_UNIT), true);
  data.setUint8(9, fire ? 1 : 0);
  data.setFloat32(10, viewTick, true);
  return bytes;
}

export function encodePing(time) {
  const bytes = new Uint8Array(9);
  const data = new DataView(bytes.buffer);
  data.setUint8(0, PING);
  data.setFloat64(1, time, true);
  return bytes;
}

// Returns null for a message that is unknown or cut short.
export function decode(bytes) {
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  try {
    switch (data.getUint8(0)) {
      case WELCOME:
        return {
          kind: WELCOME,
          id: data.getUint8(1),
          tickRate: data.getUint8(2),
          token: String.fromCharCode(...bytes.subarray(3)),
        };
      case SNAPSHOT:
        return decodeSnapshot(data);
      case PONG:
        return { kind: PONG, time: data.getFloat64(1, true) };
      default:
        return null;
    }
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
}

function decodeSnapshot(data) {
  let at = 10;
  const position = () => {
    at += 2;
    return data.getInt16(at - 2, true) / POSITION_UNIT;
  };
  const snapshot = {
    kind: SNAPSHOT,
    tick: data.getUint32(1, true),
    lastSeq: data.getUint32(5, true),
    players: [],
    shots: [],
  };
  for (let left = data.getUint8(9); left > 0; left--) {
    const flags = data.getUint8(at + 1);
    const player = {
      id: data.getUint8(at),
      alive: (flags & 1) !== 0,
      bot: (flags & 2) !== 0,
      shield: (flags & 4) !== 0,
      away: (flags & 8) !== 0,
      health: data.getUint8(at + 2),
    };
    at += 3;
    player.x = position();
    player.z = position();
    player.aim = data.getInt16(at, true) / AIM_UNIT;
    player.score = data.getUint16(at + 2, true);
    at += 4;
    snapshot.players.push(player);
  }
  let shots = data.getUint8(at);
  at += 1;
  for (; shots > 0; shots--) {
    const shot = { shooter: data.getUint8(at), hit: data.getUint8(at + 1), killed: data.getUint8(at + 2) === 1 };
    at += 3;
    shot.from = { x: position(), z: position() };
    shot.to = { x: position(), z: position() };
    snapshot.shots.push(shot);
  }
  return snapshot;
}
