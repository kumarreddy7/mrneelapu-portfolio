import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arrange, createPinch, createSmoother, distinct, gearTurns, keepInRoom, pinchGap, reach, ROOM, slow, stretch, TEETH } from './motion.js';

const FRAME = 1 / 60;
const near = (a, b, by = 1e-6) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

test('a still hand becomes calmer and a moving one is followed', () => {
  const filter = createSmoother();
  let worst = 0;
  for (let i = 0; i < 240; i += 1) {
    const [x] = filter.step([0.5 + (i % 2 ? 0.01 : -0.01)], FRAME);
    if (i > 120) worst = Math.max(worst, Math.abs(x - 0.5));
  }
  assert.ok(worst < 0.003, `trembles by ${worst}`);

  const moving = createSmoother();
  let last = 0;
  for (let i = 0; i < 60; i += 1) [last] = moving.step([i * FRAME * 2], FRAME);
  assert.ok(59 * FRAME * 2 - last < 0.14, 'lags behind');
});

test('the pinch does not depend on how far the hand is from the camera', () => {
  const hand = (size, gap) => {
    const points = Array.from({ length: 21 }, () => ({ x: 0, y: 0 }));
    points[9] = { x: 0, y: size };
    points[4] = { x: size, y: 0 };
    points[8] = { x: size + gap * size, y: 0 };
    return points;
  };
  near(pinchGap(hand(0.1, 0.3)), pinchGap(hand(0.4, 0.3)));
});

test('a hand that is reported twice counts once', () => {
  const hand = (x) => Array.from({ length: 21 }, (_, i) => ({ x, y: i === 0 ? 0.6 : 0.4 }));
  assert.equal(distinct([hand(0.3), hand(0.34)]).length, 1);
  assert.equal(distinct([hand(0.3), hand(0.7)]).length, 2);
});

test('a pinch on the edge does not flicker', () => {
  const pinch = createPinch();
  assert.equal(pinch.step(0.35, FRAME), false);
  assert.equal(pinch.step(0.2, FRAME), true);
  for (let i = 0; i < 60; i += 1) assert.equal(pinch.step(i % 2 ? 0.3 : 0.4, FRAME), true);
});

test('a lost frame does not drop a window, a lost hand does', () => {
  const pinch = createPinch();
  pinch.step(0.1, FRAME);
  assert.equal(pinch.step(null, FRAME), true);
  assert.equal(pinch.step(0.1, FRAME), true);
  let held = true;
  for (let i = 0; i < 12; i += 1) held = pinch.step(null, FRAME);
  assert.equal(held, false);
});

test('the middle of the camera picture reaches the edges of the view', () => {
  near(reach(0.5), 0.5);
  assert.ok(reach(0.18) < 0.01 && reach(0.82) > 0.99);
  assert.ok(reach(-3) >= -0.05 && reach(9) <= 1.05);
});

test('windows stay in reach', () => {
  const head = { x: 0, y: 1.6, z: 0 };
  [[0, 0, 0], [0.1, 9, -0.1], [20, -4, 3], [-1, 1.5, -1]].forEach(([x, y, z]) => {
    const place = keepInRoom({ x, y, z }, head);
    const away = Math.hypot(place.x, place.z);
    assert.ok(away >= ROOM.near - 1e-6 && away <= ROOM.far + 1e-6, `away ${away}`);
    assert.ok(place.y >= ROOM.low && place.y <= ROOM.high);
  });
});

test('a throw ends the same way at every frame rate', () => {
  const travel = (frame) => {
    let speed = 2;
    let way = 0;
    for (let t = 0; t < 3; t += frame) {
      way += speed * frame;
      speed = slow(speed, frame);
    }
    return way;
  };
  near(travel(1 / 30), travel(1 / 120), 0.03);
});

test('two hands stretch a window within limits', () => {
  near(stretch(1, 0.5, 0.75), 1.5);
  assert.equal(stretch(1, 0.5, 9), 2.2);
  assert.equal(stretch(1, 0, 1), 1);
});

test('arranged windows do not overlap', () => {
  const widths = [1, 0.8, 0.9, 0.6, 1];
  const places = arrange(widths);
  places.forEach((a, i) => places.slice(i + 1).forEach((b, k) => {
    const half = (width) => Math.atan(width / 2 / 1.75);
    const apart = Math.abs(a.angle - b.angle) >= half(widths[i]) + half(widths[i + 1 + k]) - 1e-6;
    assert.ok(apart || Math.abs(a.height - b.height) >= 0.69, `${i} and ${i + 1 + k}`);
  }));
  near(arrange([1])[0].angle, 0);
});

test('the gears mesh: teeth pass each other at the same speed', () => {
  assert.equal(TEETH.ring, TEETH.sun + 2 * TEETH.planet);
  assert.equal((TEETH.sun + TEETH.ring) % 3, 0, 'three planets fit evenly');
  const { sun, carrier, planet } = gearTurns(1);
  near((sun - carrier) * TEETH.sun, -(planet - carrier) * TEETH.planet);
  near((planet - carrier) * TEETH.planet, (0 - carrier) * TEETH.ring);
});
