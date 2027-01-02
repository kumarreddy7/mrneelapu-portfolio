import {
  BoxGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, RepeatWrapping, RingGeometry, Shape, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';

/** Place of the seat of the spark plug on the bench, in metres from the middle of the bench top. */
export const SEAT = new Vector3(0.03, 0.335, 0);
export const TRAY = { old: new Vector3(-0.4, 0.07, 0.19), fresh: new Vector3(-0.3, 0.07, 0.19) };
export const TOOLS = {
  'elbow-wrench': new Vector3(0.21, 0.008, 0.27), socket: new Vector3(0.22, 0.02, 0.19), 'torque-wrench': new Vector3(0.24, 0.02, 0.07),
  gasket: new Vector3(-0.19, 0.006, 0.22), brush: new Vector3(-0.1, 0.05, 0.25), cloth: new Vector3(0.02, 0.012, 0.25),
};
export const CLIP = new Vector3(-0.2, 0.36, -0.17); // Where the lead leaves for the magneto
export const BARREL = 0.088; // From the seat to the top of the plug

const round = (radius, height, y, sides = 40, top = radius) => new CylinderGeometry(top, radius, height, sides).translate(0, y + height / 2, 0);

/** A fine grain, so that metal does not look like plastic. Same every time. */
function grain(strength, stretch = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  const image = context.createImageData(256, 256);
  let seed = 7;
  const next = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let y = 0; y < 256; y += 1) {
    let value = 0.5;
    for (let x = 0; x < 256; x += 1) {
      if (x % stretch === 0) value = next();
      const shade = 255 * (1 - strength + value * strength);
      image.data.set([shade, shade, shade, 255], (y * 256 + x) * 4);
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(3, 3);
  return texture;
}

export function createMaterials() {
  const cast = grain(0.55);
  const brushed = grain(0.35, 24);
  const metal = (color, roughness, map) => new MeshStandardMaterial({ color, metalness: 1, roughness, roughnessMap: map, bumpMap: map, bumpScale: 0.35 });
  return {
    cast: metal('#aeb2b3', 0.78, cast),
    steel: metal('#c3c9ce', 0.42, brushed),
    chrome: new MeshStandardMaterial({ color: '#dfe4e8', metalness: 1, roughness: 0.14 }),
    dark: metal('#3d4348', 0.62, cast),
    nickel: metal('#c9c3b4', 0.4, brushed),
    copper: new MeshStandardMaterial({ color: '#c9784a', metalness: 1, roughness: 0.34 }),
    used: metal('#6d5b4a', 0.85, cast),
    ceramic: new MeshStandardMaterial({ color: '#ebe3d2', roughness: 0.32 }),
    sooty: new MeshStandardMaterial({ color: '#b39b78', roughness: 0.75 }),
    crack: new MeshBasicMaterial({ color: '#1c0f08' }),
    rubber: new MeshStandardMaterial({ color: '#1d2023', roughness: 0.75 }),
    braid: new MeshStandardMaterial({ color: '#8f979c', metalness: 0.85, roughness: 0.5, roughnessMap: brushed, bumpMap: brushed, bumpScale: 0.8 }),
    paint: new MeshStandardMaterial({ color: '#2f4f6b', metalness: 0.25, roughness: 0.42 }),
    top: new MeshStandardMaterial({ color: '#73573c', roughness: 0.68, bumpMap: brushed, bumpScale: 0.5 }),
    red: new MeshStandardMaterial({ color: '#c2382c', roughness: 0.38 }),
    grease: new MeshStandardMaterial({ color: '#2a2b2e', metalness: 0.5, roughness: 0.35, transparent: true, opacity: 0 }),
    cloth: new MeshStandardMaterial({ color: '#dfe8ee', roughness: 0.95, side: DoubleSide }),
    mark: new MeshBasicMaterial({ color: '#ffb454', transparent: true, opacity: 0.95, depthTest: false }),
  };
}

const build = (group, materials) => (geometry, name, place = [0, 0, 0], turn = [0, 0, 0]) => {
  const mesh = new Mesh(geometry, materials[name]);
  mesh.position.set(...place);
  mesh.rotation.set(...turn);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
};

/** An air-cooled cylinder as on a flat aircraft engine, on a bench. */
export function createBench(materials) {
  const group = new Group();
  const add = build(group, materials);
  const sideways = [0, 0, -Math.PI / 2];
  const axis = 0.17;
  // Bench
  add(new BoxGeometry(1.24, 0.045, 0.64), 'top', [0, -0.0225, 0]);
  add(new BoxGeometry(1.16, 0.05, 0.56), 'paint', [0, -0.07, 0]);
  [[-0.54, -0.25], [0.54, -0.25], [-0.54, 0.25], [0.54, 0.25]].forEach(([x, z]) => add(new BoxGeometry(0.055, 0.77, 0.055), 'paint', [x, -0.475, z]));
  add(new BoxGeometry(1.1, 0.025, 0.5), 'paint', [0, -0.66, 0]);
  // Barrel with cooling fins
  const fins = (count, from, step, inner, outer, thin) => {
    const points = [new Vector2(0.001, from - step)];
    for (let i = 0; i < count; i += 1) {
      const y = from + i * step;
      points.push(new Vector2(inner, y - step * 0.5), new Vector2(inner, y - thin), new Vector2(outer, y - thin * 0.55), new Vector2(outer, y + thin * 0.55), new Vector2(inner, y + thin));
    }
    points.push(new Vector2(inner, from + count * step), new Vector2(0.001, from + count * step));
    return new LatheGeometry(points, 72);
  };
  const along = (geometry, name) => { const mesh = add(geometry, name, [0, axis, 0], sideways); return mesh; };
  along(fins(13, -0.235, 0.0125, 0.072, 0.104, 0.0019), 'dark');
  along(new CylinderGeometry(0.1, 0.1, 0.014, 64).translate(0, -0.256, 0), 'steel');
  along(new CylinderGeometry(0.073, 0.073, 0.05, 64).translate(0, -0.285, 0), 'steel');
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2 + 0.2;
    add(new CylinderGeometry(0.0085, 0.0085, 0.012, 6), 'steel', [-0.243, axis + Math.cos(angle) * 0.088, Math.sin(angle) * 0.088], sideways);
  }
  // Head, with larger fins
  along(fins(13, -0.064, 0.0145, 0.083, 0.133, 0.0024), 'cast');
  add(new BoxGeometry(0.05, 0.17, 0.2), 'cast', [0.15, axis, 0]);
  const cover = new Shape();
  cover.absarc(0, 0.045, 0.052, 0, Math.PI);
  cover.absarc(0, -0.045, 0.052, Math.PI, Math.PI * 2);
  [-0.05, 0.05].forEach((z) => {
    add(new ExtrudeGeometry(cover, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.008, bevelSegments: 4, curveSegments: 24 }), 'paint', [0.176, axis, z], [0, Math.PI / 2, 0]).scale.set(0.8, 0.86, 1);
    [-0.068, 0.068].forEach((y) => add(new CylinderGeometry(0.0055, 0.0055, 0.012, 6), 'chrome', [0.218, axis + y, z], sideways));
  });
  // Push rod tubes, and the pipes for mixture and exhaust
  [-0.035, 0.035].forEach((z) => add(new CylinderGeometry(0.0085, 0.0085, 0.41, 20), 'chrome', [-0.065, axis - 0.118, z], sideways));
  const pipe = (z, name) => add(new TubeGeometry(new CatmullRomCurve3([new Vector3(0.07, axis - 0.1, z), new Vector3(0.07, 0.035, z * 1.3), new Vector3(0.05, 0.026, z * 2.4)]), 24, 0.021, 20), name);
  pipe(-0.06, 'used');
  pipe(0.06, 'steel');
  // Stand
  [-0.2, 0.15].forEach((x) => {
    add(new BoxGeometry(0.03, 0.09, 0.19), 'paint', [x, 0.045, 0]);
    add(new BoxGeometry(0.075, 0.012, 0.25), 'paint', [x, 0.006, 0]);
  });
  // The hole for the plug
  add(round(0.027, 0.12, 0.215, 48, 0.024), 'cast', [SEAT.x, 0, SEAT.z]);
  add(new TorusGeometry(0.0185, 0.0032, 12, 48), 'steel', [SEAT.x, SEAT.y - 0.0025, SEAT.z], [Math.PI / 2, 0, 0]);
  add(new CircleGeometry(0.0165, 32), 'crack', [SEAT.x, SEAT.y + 0.0004, SEAT.z], [-Math.PI / 2, 0, 0]);
  // Clip of the lead
  add(new CylinderGeometry(0.006, 0.006, 0.37, 16), 'steel', [CLIP.x, CLIP.y - 0.185, CLIP.z]);
  add(new TorusGeometry(0.011, 0.0035, 10, 28), 'chrome', [CLIP.x, CLIP.y + 0.008, CLIP.z], [0, Math.PI / 2, 0]);
  add(new CylinderGeometry(0.03, 0.03, 0.008, 32), 'steel', [CLIP.x, 0.004, CLIP.z]);
  // Tray with drilled holes
  add(new BoxGeometry(0.25, 0.05, 0.1), 'red', [-0.35, 0.025, 0.19]);
  [-0.45, -0.4, -0.35, -0.3, -0.25].forEach((x) => add(new CircleGeometry(0.0145, 28), 'crack', [x, 0.0504, 0.19], [-Math.PI / 2, 0, 0]));
  return group;
}

const hex = (radius, height, y) => round(radius, height, y, 6);

/** A shielded aviation spark plug. Its origin is the seat; the firing end points down. */
export function createPlug(materials, old) {
  const group = new Group();
  const add = build(group, materials);
  const shell = old ? 'used' : 'nickel';
  const thread = (radius, from, to, step) => {
    const points = [];
    for (let y = from; y < to; y += step) points.push(new Vector2(radius, y), new Vector2(radius - 0.0013, y + step * 0.5));
    return new LatheGeometry(points, 40);
  };
  add(thread(0.0142, -0.042, -0.002, 0.0026), shell);
  add(round(0.0175, 0.006, -0.0005), old ? 'used' : 'nickel');
  add(hex(0.0212, 0.02, 0.005), old ? 'steel' : 'nickel');
  add(round(0.0135, 0.048, 0.025), old ? 'steel' : 'nickel');
  add(thread(0.0146, 0.064, BARREL, 0.0022), old ? 'steel' : 'nickel');
  add(round(0.009, 0.002, BARREL - 0.001), 'ceramic');
  // Firing end: nose, center electrode and two massive ground electrodes
  add(new CylinderGeometry(0.0118, 0.0118, 0.006, 32), 'crack', [0, -0.0345, 0]);
  add(new CylinderGeometry(0.0082, 0.0058, 0.0125, 40), old ? 'sooty' : 'ceramic', [0, -0.0437, 0]);
  add(new CylinderGeometry(0.0034, 0.0034, 0.01, 24), old ? 'used' : 'steel', [0, -0.0505, 0]);
  [0, Math.PI].forEach((angle) => {
    const side = new Group();
    side.rotation.y = angle;
    const put = build(side, materials);
    put(new BoxGeometry(0.0035, 0.014, 0.0075), shell, [0.0118, -0.048, 0]);
    put(new BoxGeometry(old ? 0.0045 : 0.006, 0.0042, 0.0075), shell, [old ? 0.0092 : 0.0082, -0.053, 0]);
    group.add(side);
  });
  if (old) {
    const line = (points) => add(new TubeGeometry(new CatmullRomCurve3(points.map((point) => new Vector3(...point)), false, 'catmullrom', 0), 28, 0.00042, 6), 'crack');
    const on = (angle, y) => { const r = 0.0059 + ((y + 0.05) / 0.0125) * 0.0024; return [Math.sin(angle) * r, y, Math.cos(angle) * r]; };
    line([on(0.1, -0.0499), on(0.4, -0.0476), on(0.1, -0.0453), on(0.55, -0.043), on(0.35, -0.0405), on(0.6, -0.038)]);
    line([on(0.1, -0.0453), on(-0.35, -0.0438), on(-0.5, -0.0412), on(-0.9, -0.0398)]);
  }
  const grease = add(thread(0.0149, -0.036, -0.006, 0.0026), 'grease');
  grease.castShadow = false;
  const gasket = add(new TorusGeometry(0.0165, 0.0022, 12, 40), 'copper', [0, -0.0022, 0], [Math.PI / 2, 0, 0]);
  return { group, gasket, grease };
}

/** The elbow of the lead. Its origin is the seat of the plug too, so both share one place. */
export function createElbow(materials) {
  const group = new Group();
  const add = build(group, materials);
  const nut = add(hex(0.0195, 0.02, 0.066), 'steel');
  add(round(0.0148, 0.012, 0.086), 'chrome');
  add(new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 0.097, 0), new Vector3(0, 0.116, 0), new Vector3(-0.012, 0.131, -0.006), new Vector3(-0.034, 0.136, -0.018)]), 24, 0.0112, 20), 'chrome');
  add(new CylinderGeometry(0.0128, 0.0128, 0.012, 24), 'steel', [-0.034, 0.136, -0.018], [0, -0.5, Math.PI / 2]);
  const sleeve = add(round(0.0066, 0.034, 0.034), 'ceramic'); // Hidden in the plug until it is pulled off
  add(round(0.003, 0.006, 0.028), 'copper');
  return { group, nut, sleeve, exit: new Vector3(-0.038, 0.1365, -0.02) };
}

/** Braided lead from the elbow to its clip. */
export function createCable(materials) {
  const mesh = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(), new Vector3(0, 1, 0)]), 2, 0.0075, 6), materials.braid);
  mesh.castShadow = true;
  const old = new Vector3(NaN, 0, 0);
  return {
    mesh,
    update(from) {
      if (from.distanceTo(old) < 0.0004) return;
      old.copy(from);
      const end = CLIP.clone().add(new Vector3(0, 0.008, 0));
      const reach = from.distanceTo(end);
      const sag = Math.max(0.01, 0.13 - reach * 0.3);
      const middle = from.clone().lerp(end, 0.5).add(new Vector3(-0.02, sag, -0.02));
      const curve = new CatmullRomCurve3([from, from.clone().add(new Vector3(-0.03, 0.004, -0.018)), middle, end, end.clone().add(new Vector3(-0.1, -0.06, -0.02)), end.clone().add(new Vector3(-0.17, -0.3, -0.06))]);
      mesh.geometry.dispose();
      mesh.geometry = new TubeGeometry(curve, 48, 0.0075, 12);
    },
  };
}

/** Tools. Their origin is the axis they turn about, and the handle points along x. */
export function createTools(materials) {
  const tool = (make) => {
    const group = new Group();
    make(build(group, materials));
    return group;
  };
  return {
    'elbow-wrench': tool((add) => {
      const jaw = new Shape();
      jaw.absarc(0, 0, 0.033, 0.62, Math.PI * 2 - 0.62);
      jaw.lineTo(0.0195, -0.0172);
      jaw.lineTo(-0.0085, -0.0172);
      jaw.lineTo(-0.0195, 0);
      jaw.lineTo(-0.0085, 0.0172);
      jaw.lineTo(0.0195, 0.0172);
      add(new ExtrudeGeometry(jaw, { depth: 0.01, bevelEnabled: true, bevelSize: 0.001, bevelThickness: 0.001, bevelSegments: 2 }), 'chrome', [0, -0.005, 0], [-Math.PI / 2, 0, Math.PI]);
      add(new BoxGeometry(0.2, 0.009, 0.02), 'chrome', [0.13, 0, 0]);
      add(new CylinderGeometry(0.0165, 0.0165, 0.01, 32), 'chrome', [0.235, 0, 0]);
    }),
    socket: tool((add) => {
      add(new CylinderGeometry(0.0265, 0.0265, 0.098, 40, 1, true), 'chrome', [0, 0.054, 0]);
      add(round(0.0265, 0.014, 0.1, 40, 0.018), 'chrome');
      add(round(0.011, 0.02, 0.112), 'steel');
      add(new BoxGeometry(0.036, 0.018, 0.024), 'chrome', [0.008, 0.131, 0]);
      add(new CylinderGeometry(0.0075, 0.0075, 0.17, 20), 'chrome', [0.1, 0.131, 0], [0, 0, Math.PI / 2]);
      add(new CylinderGeometry(0.0125, 0.0125, 0.085, 24), 'rubber', [0.215, 0.131, 0], [0, 0, Math.PI / 2]);
    }),
    'torque-wrench': tool((add) => {
      add(new CylinderGeometry(0.0265, 0.0265, 0.098, 40, 1, true), 'chrome', [0, 0.054, 0]);
      add(round(0.0265, 0.014, 0.1, 40, 0.018), 'chrome');
      add(round(0.011, 0.02, 0.112), 'steel');
      add(round(0.021, 0.022, 0.12), 'chrome');
      add(new CylinderGeometry(0.0095, 0.0095, 0.2, 24), 'steel', [0.115, 0.131, 0], [0, 0, Math.PI / 2]);
      add(new CylinderGeometry(0.0115, 0.0115, 0.02, 24), 'red', [0.165, 0.131, 0], [0, 0, Math.PI / 2]);
      add(new CylinderGeometry(0.0135, 0.0135, 0.1, 24), 'rubber', [0.245, 0.131, 0], [0, 0, Math.PI / 2]);
    }),
    gasket: tool((add) => add(new TorusGeometry(0.0165, 0.0022, 12, 40), 'copper', [0, 0, 0], [Math.PI / 2, 0, 0])),
    brush: tool((add) => {
      add(new CylinderGeometry(0.0055, 0.0042, 0.15, 20), 'red', [0, 0.1, 0]);
      add(round(0.0062, 0.016, 0.012), 'chrome');
      add(round(0.0035, 0.016, -0.004, 20, 0.0058), 'rubber');
    }),
    cloth: tool((add) => {
      const sheet = new CircleGeometry(0.055, 48).rotateX(-Math.PI / 2);
      const at = sheet.attributes.position;
      for (let i = 0; i < at.count; i += 1) at.setY(i, 0.006 + Math.sin(at.getX(i) * 90) * 0.005 + Math.cos(at.getZ(i) * 110 + at.getX(i) * 40) * 0.005);
      sheet.computeVertexNormals();
      add(sheet, 'cloth');
    }),
  };
}

/** Box with the magneto switch. Returns the key, which turns about z. */
export function createSwitch(materials) {
  const group = new Group();
  const add = build(group, materials);
  add(new BoxGeometry(0.13, 0.15, 0.06), 'dark', [0, 0.075, 0]);
  const canvas = document.createElement('canvas');
  canvas.width = 520;
  canvas.height = 600;
  const c = canvas.getContext('2d');
  c.fillStyle = '#15191c';
  c.fillRect(0, 0, 520, 600);
  c.fillStyle = '#eef4f8';
  c.textAlign = 'center';
  c.font = '700 46px "Archivo Variable", Arial, sans-serif';
  c.fillText('MAGNETOS', 260, 74);
  [['OFF', -1.05], ['R', -0.35], ['L', 0.35], ['BOTH', 1.05]].forEach(([word, angle]) => {
    c.fillStyle = word === 'OFF' ? '#ff7d6b' : '#eef4f8';
    c.font = '700 44px "Archivo Variable", Arial, sans-serif';
    c.fillText(word, 260 + Math.sin(angle) * 196, 355 - Math.cos(angle) * 190 + 14);
  });
  const face = new CanvasTexture(canvas);
  face.colorSpace = 'srgb';
  const plate = new Mesh(new BoxGeometry(0.122, 0.141, 0.002), new MeshStandardMaterial({ map: face, roughness: 0.5 }));
  plate.position.set(0, 0.075, 0.031);
  plate.receiveShadow = true;
  group.add(plate);
  const key = new Group();
  key.position.set(0, 0.062, 0.032);
  const put = build(key, materials);
  put(new CylinderGeometry(0.024, 0.026, 0.01, 40), 'chrome', [0, 0, 0.005], [Math.PI / 2, 0, 0]);
  put(new BoxGeometry(0.011, 0.044, 0.018), 'red', [0, 0.004, 0.016]);
  group.add(key);
  return { group, key, dispose() { face.dispose(); plate.geometry.dispose(); plate.material.dispose(); } };
}

/** A round arrow above the plug that shows which way to turn. `left` is counterclockwise from above. */
export function createArrow(materials) {
  const group = new Group();
  const arc = new Mesh(new TorusGeometry(0.075, 0.0028, 8, 48, 1.9).rotateX(-Math.PI / 2), materials.mark);
  const tip = new Mesh(new CylinderGeometry(0, 0.0105, 0.026, 20), materials.mark);
  [arc, tip].forEach((mesh) => { mesh.renderOrder = 8; mesh.raycast = () => {}; });
  group.add(arc, tip);
  return {
    group,
    point(left) {
      // On the near side: to the right for loosening, to the left for tightening
      arc.rotation.y = -Math.PI / 2 - 0.95;
      const angle = left ? -Math.PI / 2 + 0.95 + 0.08 : -Math.PI / 2 - 0.95 - 0.08;
      tip.position.set(Math.cos(angle) * 0.075, 0, -Math.sin(angle) * 0.075);
      const way = new Vector3(-Math.sin(angle), 0, -Math.cos(angle)).multiplyScalar(left ? 1 : -1);
      tip.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), way);
    },
  };
}

/** Floor of the workshop. It fades into the background. Hidden in the visitor's own room. */
export function createHall() {
  const group = new Group();
  // Many small faces. A few very large ones covered the whole bench in the simulated headset.
  const floor = new Mesh(new RingGeometry(0.001, 9, 48, 24), new MeshStandardMaterial({ color: '#6c747a', roughness: 0.72, bumpMap: grain(0.5), bumpScale: 0.4 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);
  return { group, floor };
}
