import { Color, MeshBasicMaterial, Vector2, Vector3 } from 'three';

/**
 * The islands carry their light in a picture. This material adds what changes with the weather on
 * top of it: moving cloud shadows, wet ground, settled snow, and a soft change from day to night.
 */
export function createWeatherLight() {
  const shared = {
    shade: { value: 0 }, wet: { value: 0 }, snow: { value: 0 }, drift: { value: new Vector2() }, sky: { value: new Vector3() }, snowLight: { value: new Color() },
  };

  function material() {
    const own = { fromMap: { value: null }, fromShare: { value: 0 } };
    const result = new MeshBasicMaterial({ transparent: true, opacity: 0 });
    result.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, shared, own);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 place;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nplace = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform sampler2D fromMap; uniform float fromShare, shade, wet, snow; uniform vec2 drift; uniform vec3 sky, snowLight;
          varying vec3 place;
          float dots(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
          float patches(vec2 p) {
            vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(dots(i), dots(i + vec2(1, 0)), f.x), mix(dots(i + vec2(0, 1)), dots(i + vec2(1, 1)), f.x), f.y);
          }`)
        .replace('#include <map_fragment>', `
          vec3 painted = texture2D(map, vMapUv).rgb;
          if (fromShare > 0.001) painted = mix(painted, texture2D(fromMap, vMapUv).rgb, fromShare);

          // Seen from close by, the picture runs out of detail. A fine grain in the surface takes over.
          float close = smoothstep(3.6, 0.5, distance(cameraPosition, place));
          if (close > 0.01) {
            vec3 side = abs(normalize(cross(dFdx(place), dFdy(place))));
            vec2 flat_ = side.y > 0.6 ? place.xz : side.x > side.z ? place.zy : place.xy;
            float fine = patches(flat_ * 46.0) * 0.5 + patches(flat_ * 131.0 + 3.7) * 0.5;
            painted *= 1.0 + close * (fine - 0.5) * 0.3;
          }

          float cloud = patches(place.xz * 0.16 + drift) * 0.65 + patches(place.xz * 0.37 + drift * 1.7) * 0.35;
          painted *= 1.0 - shade * smoothstep(0.42, 0.62, cloud);

          // Which way the surface faces. Rain and snow only reach what looks up.
          float up = normalize(cross(dFdx(place), dFdy(place))).y;
          if (wet > 0.01) {
            float top = smoothstep(0.5, 0.9, up);
            float pool = smoothstep(0.5, 0.75, patches(place.xz * 2.3 + 7.0)) * top;
            painted *= 1.0 - wet * (0.12 + 0.2 * top);
            painted = mix(painted, sky, wet * pool * 0.3);
          }
          if (snow > 0.01) {
            float grain = patches(place.xz * 5.0) * 0.6 + patches(place.xz * 17.0) * 0.4;
            float cover = smoothstep(0.35, 0.8, up + (grain - 0.5) * 0.5) * smoothstep(1.0 - snow * 1.15, 1.25 - snow * 1.15, grain + 0.25);
            painted = mix(painted, snowLight * (0.88 + 0.12 * grain), cover * 0.86);
          }
          diffuseColor.rgb *= painted;`);
    };
    result.customProgramCacheKey = () => 'baked-weather';
    return { material: result, from: own };
  }

  return {
    material,
    /** `look` comes from skyState.js. Wind moves the cloud shadows. */
    update(look, seconds, moving) {
      if (moving) {
        shared.drift.value.x += seconds * (0.015 + look.wind * 0.07);
        shared.drift.value.y += seconds * (0.006 + look.wind * 0.02);
      }
      // Single clouds throw shadows. Under a closed sky everything is equally dull.
      const broken = Math.max(0, 1 - Math.abs(look.cover - 0.4) / 0.42);
      shared.shade.value = look.day ? broken * 0.58 * Math.min(1, look.light * 3) : 0;
      shared.wet.value = look.rain;
      shared.snow.value = look.snow;
      shared.sky.value.fromArray(look.horizon).multiplyScalar(0.8);
      const white = look.day ? 0.45 + 0.42 * Math.min(1, look.light * 2) : 0.16;
      shared.snowLight.value.setRGB(white * 0.95, white * 0.98, white * (look.day ? 1.02 : 1.4));
    },
  };
}
