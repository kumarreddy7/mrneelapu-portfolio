// What the sky looks like for an hour of the day and a kind of weather. Plain numbers, no 3D.

const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const mix = (a, b, t) => a + (b - a) * t;

/** Used until the real times are known. */
export const USUAL_SUN = { sunrise: 6.25, sunset: 18.25 };

export const KINDS = {
  clear: { label: 'Clear', cover: 0.12, rain: 0, snow: 0, fog: 0, thunder: 0, wind: 0.2 },
  cloudy: { label: 'Cloudy', cover: 0.85, rain: 0, snow: 0, fog: 0.1, thunder: 0, wind: 0.4 },
  rain: { label: 'Rain', cover: 0.9, rain: 0.7, snow: 0, fog: 0.25, thunder: 0, wind: 0.5 },
  storm: { label: 'Storm', cover: 1, rain: 1, snow: 0, fog: 0.3, thunder: 1, wind: 1 },
  snow: { label: 'Snow', cover: 0.8, rain: 0, snow: 0.8, fog: 0.3, thunder: 0, wind: 0.25 },
  fog: { label: 'Fog', cover: 0.55, rain: 0, snow: 0, fog: 1, thunder: 0, wind: 0.1 },
};

/** Shown while the real weather is not known: a few clouds, no claim about rain. */
export const UNKNOWN = { ...KINDS.clear, cover: 0.35 };

// World Meteorological Organization weather codes
const CODES = [
  [[0], 'clear sky', {}],
  [[1, 2], 'some clouds', {}],
  [[3], 'overcast', {}],
  [[45, 48], 'fog', { fog: 1 }],
  [[51, 53, 55, 56, 57], 'drizzle', { rain: 0.35, fog: 0.2 }],
  [[61, 66, 80], 'light rain', { rain: 0.5, fog: 0.2 }],
  [[63, 81], 'rain', { rain: 0.75, fog: 0.25 }],
  [[65, 67, 82], 'heavy rain', { rain: 1, fog: 0.3 }],
  [[71, 77, 85], 'light snow', { snow: 0.5, fog: 0.2 }],
  [[73], 'snow', { snow: 0.75, fog: 0.3 }],
  [[75, 86], 'heavy snow', { snow: 1, fog: 0.4 }],
  [[95, 96, 99], 'thunderstorm', { rain: 1, fog: 0.3, thunder: 1 }],
];

/** Turns the answer of /api/weather into the numbers above. */
export function fromReport({ code, clouds, wind }) {
  const [, label, extra] = CODES.find(([codes]) => codes.includes(code)) ?? [null, 'mixed weather', {}];
  const wet = (extra.rain ?? 0) + (extra.snow ?? 0) > 0;
  return {
    label,
    rain: 0,
    snow: 0,
    fog: 0,
    thunder: 0,
    ...extra,
    cover: clamp(Math.max(clouds / 100, wet ? 0.7 : 0.05)),
    wind: clamp(wind / 45, 0.08),
  };
}

export const hourNow = (date = new Date()) => date.getHours() + date.getMinutes() / 60;

export const isDay = (hour, { sunrise, sunset }) => hour >= sunrise && hour < sunset;

/**
 * The sun or the moon on its way: `height` is 0 at the horizon and 1 at the top, `along` runs from 0
 * in the east to 1 in the west. `light` is the same height, but below zero at night.
 */
export function orbit(hour, { sunrise, sunset }) {
  const day = isDay(hour, { sunrise, sunset });
  const length = day ? sunset - sunrise : 24 - (sunset - sunrise);
  const since = day ? hour - sunrise : (hour - sunset + 24) % 24;
  const along = clamp(since / length);
  const height = Math.sin(Math.PI * along);
  return { day, along, height, light: day ? height : -height };
}

/** 0 new moon, 0.5 full moon, 1 new again. */
export function moonPhase(date = new Date()) {
  const month = 29.530588853;
  const days = (date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000;
  return (((days % month) + month) % month) / month;
}

// Colours by height of the sun, from deep night to noon
const HOURS = [
  { at: -0.45, top: '#050b16', horizon: '#1b3147', bottom: '#08111d', cloud: '#5b7793', glow: '#3d5f86', tint: '#ffffff', stars: 1 },
  { at: -0.16, top: '#0d1a33', horizon: '#3b4a6b', bottom: '#121d30', cloud: '#7785a5', glow: '#8a5f6e', tint: '#fff4ec', stars: 0.7 },
  { at: 0, top: '#2c4673', horizon: '#e58f62', bottom: '#51577a', cloud: '#e3a890', glow: '#ff8a4c', tint: '#ffc9a0', stars: 0.1 },
  { at: 0.16, top: '#4d80b6', horizon: '#ffd3a1', bottom: '#a9b4c6', cloud: '#fff0dd', glow: '#ffc27a', tint: '#ffe3c2', stars: 0 },
  { at: 0.5, top: '#5389bf', horizon: '#c9dce8', bottom: '#a3bfd4', cloud: '#ffffff', glow: '#ffeccb', tint: '#ffffff', stars: 0 },
];

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const blend = (a, b, t) => a.map((value, i) => mix(value, b[i], t));
const grey = ([r, g, b]) => r * 0.3 + g * 0.59 + b * 0.11;

/** All colours are [red, green, blue] from 0 to 1, as they appear on the screen. */
export function lookOf(hour, sun, weather) {
  const way = orbit(hour, sun);
  const after = HOURS.findIndex(({ at }) => at >= way.light);
  const high = HOURS[after === -1 ? HOURS.length - 1 : after];
  const low = HOURS[Math.max(0, (after === -1 ? HOURS.length : after) - 1)];
  const t = high === low ? 0 : clamp((way.light - low.at) / (high.at - low.at));
  const colour = (name) => blend(channels(low[name]), channels(high[name]), t);

  // Thick cloud takes the colour out of the sky and some of the light.
  const dull = clamp((weather.cover - 0.4) / 0.6) * 0.8;
  // The night is dark already.
  const dark = 1 - dull * (0.16 + 0.2 * weather.rain + 0.12 * weather.thunder) * (way.day ? 1 : 0.45);
  const overcast = (c) => blend(c, [0.93, 0.98, 1.06].map((k) => grey(c) * k), dull).map((value) => clamp(value * dark));

  return {
    ...way,
    top: overcast(colour('top')),
    horizon: overcast(colour('horizon')),
    bottom: overcast(colour('bottom')),
    cloud: overcast(colour('cloud')),
    glow: colour('glow').map((value) => value * (1 - dull * 0.85)),
    tint: blend(colour('tint'), [1, 1, 1], dull).map((value) => value * mix(1, dark, 0.8)),
    stars: mix(low.stars, high.stars, t) * (1 - clamp(weather.cover * 1.15 - 0.15)),
    cover: weather.cover,
    rain: weather.rain,
    snow: weather.snow,
    fog: weather.fog,
    thunder: weather.thunder,
    wind: weather.wind,
    calm: 0,
  };
}

const CALM = {
  light: { top: '#5f93c4', horizon: '#dfe9ee', bottom: '#a9c3d6', cloud: '#ffffff' },
  dark: { top: '#050b16', horizon: '#1b3147', bottom: '#08111d', cloud: '#5b7793' },
};

/** The sky of the simple view: the same all day and all night, without sun, moon, stars or weather. */
export function calmLook(theme) {
  const day = theme === 'light';
  const colours = Object.fromEntries(Object.entries(CALM[theme]).map(([name, hex]) => [name, channels(hex)]));
  return {
    ...colours, day, along: 0.5, height: 1, light: day ? 1 : -1, glow: [0, 0, 0], tint: [1, 1, 1], stars: 0, cover: 0, rain: 0, snow: 0, fog: 0, thunder: 0, wind: 0, calm: 1,
  };
}

/** Moves every number of `now` a part of the way to `wanted`, and keeps the rest as it is. */
export function ease(now, wanted, part) {
  const next = { ...wanted };
  Object.entries(wanted).forEach(([key, value]) => {
    if (Array.isArray(value)) next[key] = blend(now[key], value, part);
    else if (typeof value === 'number') next[key] = mix(now[key], value, part);
  });
  // From west back to east in one step. Halfway would be a sun in the middle of the sky.
  if (now.day !== wanted.day) next.along = wanted.along;
  return next;
}
