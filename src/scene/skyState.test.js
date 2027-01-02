import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calmLook, ease, fromReport, isDay, KINDS, lookOf, moonPhase, orbit, USUAL_SUN } from './skyState.js';

const sun = { sunrise: 6, sunset: 18 };

test('the simple view has the same numbers as the live sky, so one can change into the other', () => {
  const live = lookOf(12, USUAL_SUN, KINDS.clear);
  ['light', 'dark'].forEach((theme) => {
    const calm = calmLook(theme);
    assert.deepEqual(Object.keys(calm).sort(), Object.keys(live).sort());
    assert.equal(calm.day, theme === 'light');
    assert.equal(ease(live, calm, 1).calm, 1);
  });
});

test('the sun rises in the east, is highest at noon and sets in the west', () => {
  assert.equal(orbit(6, sun).along, 0);
  assert.equal(orbit(12, sun).height, 1);
  assert.ok(orbit(17.9, sun).along > 0.98);
  assert.ok(orbit(12, sun).light > 0 && orbit(0, sun).light < 0);
});

test('the night goes on past midnight', () => {
  assert.ok(Math.abs(orbit(0, sun).along - 0.5) < 1e-9);
  assert.ok(orbit(23, sun).along < orbit(1, sun).along);
  assert.ok(!isDay(5.9, sun) && isDay(6, sun) && !isDay(18, sun));
});

test('the moon phase matches known dates', () => {
  assert.ok(Math.abs(moonPhase(new Date('2024-01-25T17:54Z')) - 0.5) < 0.03, 'full moon');
  const fresh = moonPhase(new Date('2024-04-08T18:21Z'));
  assert.ok(Math.min(fresh, 1 - fresh) < 0.03, 'new moon, a solar eclipse');
});

test('weather codes become rain, snow, fog and thunder', () => {
  assert.equal(fromReport({ code: 0, clouds: 0, wind: 0 }).rain, 0);
  assert.ok(fromReport({ code: 65, clouds: 20, wind: 9 }).cover >= 0.7, 'rain needs clouds');
  assert.equal(fromReport({ code: 95, clouds: 100, wind: 90 }).thunder, 1);
  assert.equal(fromReport({ code: 75, clouds: 100, wind: 5 }).snow, 1);
  assert.equal(fromReport({ code: 12345, clouds: 50, wind: 5 }).label, 'mixed weather');
});

test('every hour and weather gives usable colours', () => {
  Object.values(KINDS).forEach((weather) => {
    for (let hour = 0; hour < 24; hour += 0.25) {
      const look = lookOf(hour, USUAL_SUN, weather);
      ['top', 'horizon', 'bottom', 'cloud', 'glow', 'tint'].forEach((name) => {
        look[name].forEach((value) => assert.ok(value >= 0 && value <= 1, `${name} at ${hour}`));
      });
    }
  });
});

test('colours change gradually through the day', () => {
  let before = lookOf(0, sun, KINDS.clear);
  for (let hour = 1 / 60; hour < 24; hour += 1 / 60) {
    const look = lookOf(hour, sun, KINDS.clear);
    look.horizon.forEach((value, i) => assert.ok(Math.abs(value - before.horizon[i]) < 0.03, `jump at ${hour}`));
    before = look;
  }
});

test('easing reaches the wanted sky', () => {
  const night = lookOf(0, sun, KINDS.clear);
  const noon = lookOf(12, sun, KINDS.storm);
  const arrived = ease(night, noon, 1);
  assert.ok(Math.abs(arrived.top[0] - noon.top[0]) < 1e-9 && arrived.rain === 1);
  assert.ok(Math.abs(ease(night, noon, 0.5).rain - 0.5) < 1e-9);
});
