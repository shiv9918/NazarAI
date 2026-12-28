import * as THREE from 'three';

/**
 * A stylised Indian city, built from primitives so nothing has to be downloaded.
 * `progress` runs 0 → 5: hero, report, detection, severity, routing, resolution.
 */

const GRID = 14; // distance between road centre lines
const REACH = 4; // roads each side of the origin
const ROAD = 4;

const POTHOLE = new THREE.Vector3(0.5, 0, 7);
const DEPARTMENT = new THREE.Vector3(21, 0, -6);
const ROUTE = [new THREE.Vector3(0.5, 0.35, 7), new THREE.Vector3(0, 0.35, 0), new THREE.Vector3(21, 0.35, 0), new THREE.Vector3(21, 0.35, -3)];

export const SPOTS = {
  pothole: new THREE.Vector3(0.5, 0.4, 7),
  garbage: new THREE.Vector3(9.4, 0.7, -4.4),
  streetlight: new THREE.Vector3(16.6, 4.4, 9),
  water: new THREE.Vector3(9, 0.4, 14),
  department: new THREE.Vector3(21, 7.2, -6),
} as const;
export type SpotName = keyof typeof SPOTS;

interface Shot { eye: THREE.Vector3; look: THREE.Vector3 }
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SHOTS: Shot[] = [
  { eye: v(34, 29, 44), look: v(2, 1, 2) },
  { eye: v(7, 8.5, 18), look: v(0.5, 0.2, 7) },
  { eye: v(0.6, 10, 11.5), look: v(0.5, 0, 6.9) },
  { eye: v(-8, 5.5, 15), look: v(0.5, 1.4, 7) },
  { eye: v(38, 31, 30), look: v(15.5, 0, -1) },
  { eye: v(-30, 23, 42), look: v(0, 1, 0) },
];

const clamp = THREE.MathUtils.clamp;
const ease = (t: number) => t * t * (3 - 2 * t);
const band = (p: number, a: number, b: number) => ease(clamp((p - a) / (b - a), 0, 1));

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.3, 'rgba(255,255,255,0.4)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export interface CityHandle {
  setSize(width: number, height: number): void;
  /** Caps the drawing resolution; call setSize afterwards. */
  setPixelRatio(ratio: number): void;
  render(progress: number, time: number): void;
  project(name: SpotName, out: { x: number; y: number; visible: boolean }): void;
  dispose(): void;
}

export function createCity(canvas: HTMLCanvasElement, compact: boolean): CityHandle {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, compact ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const scene = new THREE.Scene();
  const nightSky = new THREE.Color('#0a2743');
  const daySky = new THREE.Color('#a9d8f0');
  const sky = nightSky.clone();
  scene.background = sky;
  const fog = new THREE.Fog(sky, 50, 115);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 200);

  const hemi = new THREE.HemisphereLight('#8fc4ee', '#1a3048', 1);
  const sun = new THREE.DirectionalLight('#ffffff', 1);
  sun.position.set(-26, 34, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(compact ? 1024 : 2048, compact ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 110 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  scene.add(hemi, sun);

  const rand = seeded(27);
  const night = { value: 1 };
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = v(0, 1, 0);
  const box = new THREE.BoxGeometry(1, 1, 1);

  const instanced = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    items: { p: THREE.Vector3; s: THREE.Vector3; r?: number; c?: string }[],
    shadow = true,
  ) => {
    const mesh = new THREE.InstancedMesh(geometry, material, items.length);
    const color = new THREE.Color();
    items.forEach((it, i) => {
      mesh.setMatrixAt(i, m4.compose(it.p, q.setFromAxisAngle(up, it.r ?? 0), it.s));
      if (it.c) mesh.setColorAt(i, color.set(it.c));
    });
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const flat = (color: string) => new THREE.MeshLambertMaterial({ color });

  /* Ground, roads, lane markings */
  const extent = GRID * REACH * 2 + ROAD + 80;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(extent, extent), flat('#b9c4c4'));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  scene.add(ground);

  const roads: Parameters<typeof instanced>[2] = [];
  const dashes: Parameters<typeof instanced>[2] = [];
  for (let k = -REACH; k <= REACH; k++) {
    roads.push({ p: v(k * GRID, 0, 0), s: v(ROAD, 0.03, extent) });
    roads.push({ p: v(0, 0.002, k * GRID), s: v(extent, 0.03, ROAD) });
    for (let d = -GRID * REACH; d < GRID * REACH; d += 2) {
      if (Math.abs((((d + 1) % GRID) + GRID) % GRID - GRID / 2) > GRID / 2 - 2.6) continue;
      dashes.push({ p: v(k * GRID, 0.024, d + 1), s: v(0.12, 0.01, 1) });
      dashes.push({ p: v(d + 1, 0.026, k * GRID), s: v(1, 0.01, 0.12) });
    }
  }
  instanced(box, flat('#3b4956'), roads);
  instanced(box, new THREE.MeshBasicMaterial({ color: '#dfe7ea' }), dashes, false);

  /* Buildings, with windows drawn in the shader so they stay crisp */
  const walls = ['#f3ead9', '#e8d3b4', '#d99a73', '#c9dbe4', '#f6f2ea', '#b9cfd9', '#e6b98d', '#dfe3da'];
  const buildings: Parameters<typeof instanced>[2] = [];
  const tanks: Parameters<typeof instanced>[2] = [];
  const parapets: Parameters<typeof instanced>[2] = [];
  const trees: Parameters<typeof instanced>[2] = [];
  const trunks: Parameters<typeof instanced>[2] = [];
  const addTree = (x: number, z: number, s = 1) => {
    trunks.push({ p: v(x, 0.4 * s, z), s: v(0.16, 0.8 * s, 0.16) });
    trees.push({ p: v(x, 1.25 * s, z), s: v(0.75 * s, 0.85 * s, 0.75 * s), r: rand() * 3, c: rand() > 0.5 ? '#4b9a2c' : '#3b8024' });
  };
  for (let i = -REACH; i < REACH; i++) {
    for (let j = -REACH; j < REACH; j++) {
      const cx = (i + 0.5) * GRID;
      const cz = (j + 0.5) * GRID;
      const park = i === -1 && j === -1;
      const dept = i === 1 && j === -1;
      if (park) {
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * Math.PI * 2;
          addTree(cx + Math.cos(a) * 4.1, cz + Math.sin(a) * 4.1, 0.8 + rand() * 0.4);
        }
        continue;
      }
      if (dept) {
        [-3.8, 3.8].forEach((dx) => { addTree(cx + dx, cz + 3.8); addTree(cx + dx, cz - 3.8); });
        continue;
      }
      const near = Math.hypot(cx - POTHOLE.x, cz - POTHOLE.z) < 12;
      const inFront = cz > 6 && cx > 0;
      for (const [dx, dz] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) {
        // Keep the pothole and the rubbish heap in clear view.
        if (i === 0 && j === 0 && dx < 0) { if (dz < 0) addTree(cx + dx - 1, cz + dz - 1.4, 0.7); continue; }
        if (i === 0 && j === -1 && dx > 0 && dz > 0) continue;
        if (rand() < 0.1 || (near && cx < 0 && dz > 0 && dx < 0)) { addTree(cx + dx, cz + dz, 1.1); addTree(cx + dx + 1.2, cz + dz - 0.9, 0.8); continue; }
        const w = 3.3 + rand() * 0.9;
        const d = 3.3 + rand() * 0.9;
        const far = clamp(Math.hypot(cx, cz) / 50, 0, 1);
        const h = near ? 1.6 + rand() * 1.4 : inFront ? 2 + rand() * 1.8 : 2.4 + rand() * 3.4 + far * rand() * 6;
        const c = walls[Math.floor(rand() * walls.length)];
        buildings.push({ p: v(cx + dx, h / 2, cz + dz), s: v(w, h, d), c });
        parapets.push({ p: v(cx + dx, h + 0.06, cz + dz), s: v(w + 0.16, 0.14, d + 0.16), c });
        if (rand() > 0.35) tanks.push({ p: v(cx + dx + (rand() - 0.5) * 1.8, h + 0.45, cz + dz + (rand() - 0.5) * 1.8), s: v(0.42, 0.68, 0.42) });
      }
      if (rand() > 0.3) addTree(cx + 4.6, cz, 0.8);
    }
  }
  const wallMaterial = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  wallMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = night;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFacade; flat varying vec3 vFace; flat varying float vSeed; flat varying float vTall;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 bScale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vFacade = (position + vec3(0.5)) * bScale; vFace = normal; vTall = bScale.y;
        vSeed = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 3.1;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight; varying vec3 vFacade; flat varying vec3 vFace; flat varying float vSeed; flat varying float vTall;\nfloat hash1(vec2 p){ return fract(sin(dot(p, vec2(12.98,78.23))) * 43758.54); }')
      .replace('#include <opaque_fragment>', `
        if (abs(vFace.y) < 0.5) {
          vec2 uvw = vec2(abs(vFace.x) > 0.5 ? vFacade.z : vFacade.x, vFacade.y);
          vec2 cell = floor(uvw / vec2(0.72, 0.86));
          vec2 f = fract(uvw / vec2(0.72, 0.86));
          vec2 aa = fwidth(uvw / vec2(0.72, 0.86)) + 0.001;
          vec2 e = smoothstep(vec2(0.24, 0.3), vec2(0.24, 0.3) + aa, f) * (1.0 - smoothstep(vec2(0.76, 0.76) - aa, vec2(0.76, 0.76), f));
          float win = e.x * e.y * step(vFacade.y, vTall - 0.3);
          float lit = step(0.52, hash1(cell + vSeed + vFace.xz * 7.0));
          vec3 glass = mix(vec3(0.16, 0.30, 0.40), mix(vec3(0.03, 0.08, 0.14), vec3(2.6, 1.35, 0.38), lit), uNight);
          outgoingLight = mix(outgoingLight, glass, win * 0.92);
        }
        #include <opaque_fragment>`);
  };
  instanced(box, wallMaterial, buildings);
  instanced(box, flat('#ffffff'), parapets);
  instanced(new THREE.CylinderGeometry(1, 1, 1, 10), flat('#1c2a36'), tanks);
  instanced(new THREE.IcosahedronGeometry(1, 1), flat('#ffffff'), trees);
  instanced(box, flat('#6b4a34'), trunks);

  /* War memorial arch in the park */
  const arch = new THREE.Shape();
  arch.moveTo(-1.9, 0); arch.lineTo(-1.9, 4.6); arch.lineTo(1.9, 4.6); arch.lineTo(1.9, 0);
  arch.lineTo(0.85, 0); arch.lineTo(0.85, 2.5); arch.absarc(0, 2.5, 0.85, 0, Math.PI, false); arch.lineTo(-0.85, 0);
  const archMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(arch, { depth: 1.5, bevelEnabled: false }), flat('#dfae7a'));
  archMesh.position.set(-7, 0, -7.75);
  const lawn = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 4.9, 0.06, 40), flat('#6cab4c'));
  lawn.position.set(-7, 0.02, -7);
  lawn.receiveShadow = true;
  archMesh.castShadow = true;
  scene.add(archMesh, lawn);
  instanced(box, flat('#cf9a66'), [
    { p: v(-7, 4.75, -7), s: v(4.3, 0.3, 1.9) }, { p: v(-7, 5.2, -7), s: v(3, 0.6, 1.4) }, { p: v(-7, 5.62, -7), s: v(1.6, 0.26, 1) },
  ]);

  /* Department building */
  const deptMaterial = new THREE.MeshLambertMaterial({ color: '#1f74b0', emissive: '#5fb8f0', emissiveIntensity: 0 });
  const dept = new THREE.Group();
  const block = (w: number, h: number, d: number, y: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(box, mat);
    m.scale.set(w, h, d); m.position.y = y; m.castShadow = m.receiveShadow = true;
    dept.add(m);
    return m;
  };
  block(6.4, 0.4, 5, 0.2, flat('#e9eff3'));
  block(5.6, 3.4, 4.2, 2.1, deptMaterial);
  block(6, 0.3, 4.6, 3.95, flat('#ffffff'));
  block(2.4, 1.3, 2.4, 4.75, deptMaterial);
  block(2.7, 0.2, 2.7, 5.5, flat('#ffffff'));
  for (let i = -2; i <= 2; i++) { const c = block(0.34, 3.3, 0.34, 2, flat('#ffffff')); c.position.x = i * 1.15; c.position.z = 2.45; }
  dept.position.copy(DEPARTMENT).setZ(-6.4);
  scene.add(dept);

  /* Metro viaduct and train */
  const track: Parameters<typeof instanced>[2] = [{ p: v(0, 4.3, -GRID * 2), s: v(extent, 0.35, 2) }];
  for (let x = -54; x <= 54; x += 9) track.push({ p: v(x, 2.1, -GRID * 2), s: v(0.7, 4.3, 0.7) });
  instanced(box, flat('#c3cdd3'), track);
  const train = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const car = new THREE.Mesh(box, flat('#e9eff3')); car.scale.set(4.6, 1.3, 1.4); car.position.set(i * 4.8, 5.15, -GRID * 2);
    const stripe = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: '#1f74b0' })); stripe.scale.set(4.62, 0.4, 1.44); stripe.position.copy(car.position).setY(5.3);
    train.add(car, stripe);
  }
  scene.add(train);

  /* Street lamps: one of them is out until the city is fixed */
  const glow = glowTexture();
  const lampPosts: Parameters<typeof instanced>[2] = [];
  const lampPoints: number[] = [];
  for (let i = -REACH; i <= REACH; i++) {
    for (let j = -REACH; j < REACH; j++) {
      const x = i * GRID + 2.4;
      // The lamp beside the pothole stands further up the road, out of the close-up.
      const z = (j + 0.5) * GRID + (i === 0 && j === 0 ? -5 : 2);
      lampPosts.push({ p: v(x, 2, z), s: v(0.1, 4, 0.1) }, { p: v(x - 0.5, 4, z), s: v(1.1, 0.1, 0.14) });
      if (!(i === 1 && j === 0)) lampPoints.push(x - 0.9, 3.9, z);
    }
  }
  instanced(box, flat('#1c2d3c'), lampPosts);
  const points = (coords: number[], color: string, size: number) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
    const m = new THREE.PointsMaterial({ map: glow, color, size, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    const p = new THREE.Points(g, m);
    p.frustumCulled = false;
    scene.add(p);
    return m;
  };
  const lampGlow = points(lampPoints, '#ffb03d', 4.6);
  const brokenGlow = points([GRID + 1.5, 3.9, 9], '#ffbe55', 3.4);
  const pools = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: glow, color: '#ff9326', transparent: true, opacity: 0.5, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }),
    lampPoints.length / 3,
  );
  const lie = new THREE.Quaternion().setFromAxisAngle(v(1, 0, 0), -Math.PI / 2);
  for (let i = 0; i < lampPoints.length / 3; i++) pools.setMatrixAt(i, m4.compose(v(lampPoints[i * 3], 0.06, lampPoints[i * 3 + 2]), lie, v(10, 10, 10)));
  pools.frustumCulled = false;
  scene.add(pools);

  /* Traffic: cars and green-and-yellow autos */
  const palette = ['#f4f7f9', '#d94f3a', '#1f74b0', '#c3cdd3', '#2f4050'];
  const fleet = Array.from({ length: compact ? 34 : 60 }, () => {
    const auto = rand() > 0.6;
    const dir = rand() > 0.5 ? 1 : -1;
    // The damaged stretch of road is left clear.
    let line = Math.floor(rand() * (REACH * 2 + 1)) - REACH;
    const alongX = rand() > 0.5;
    if (!alongX && line === 0) line = 2;
    return { auto, dir, line, alongX, at: rand() * 112, speed: 2.4 + rand() * 2.6, color: auto ? '#3f9a35' : palette[Math.floor(rand() * palette.length)] };
  });
  const bodies = instanced(box, flat('#ffffff'), fleet.map((f) => ({ p: v(0, 0, 0), s: v(1, 1, 1), c: f.color })), false);
  const roofs = instanced(box, flat('#ffffff'), fleet.map((f) => ({ p: v(0, 0, 0), s: v(1, 1, 1), c: f.auto ? '#f7c52c' : '#22303c' })), false);
  const headGeometry = new THREE.BufferGeometry();
  const heads = new Float32Array(fleet.length * 3);
  headGeometry.setAttribute('position', new THREE.BufferAttribute(heads, 3));
  const headGlow = new THREE.PointsMaterial({ map: glow, color: '#fff0c8', size: 2.2, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const headPoints = new THREE.Points(headGeometry, headGlow);
  headPoints.frustumCulled = false;
  scene.add(headPoints);
  const moveFleet = (time: number) => {
    const p = v(0, 0, 0);
    const s = v(0, 0, 0);
    fleet.forEach((f, i) => {
      const a = (((f.at + time * f.speed) % 112) - 56) * f.dir;
      const lane = f.line * GRID + 0.95 * (f.alongX ? f.dir : -f.dir);
      const yaw = f.alongX ? 0 : Math.PI / 2;
      q.setFromAxisAngle(up, yaw);
      const len = f.auto ? 1.05 : 1.7;
      p.set(f.alongX ? a : lane, 0.36, f.alongX ? lane : a);
      bodies.setMatrixAt(i, m4.compose(p, q, s.set(len, 0.42, 0.78)));
      p.y = f.auto ? 0.8 : 0.72;
      roofs.setMatrixAt(i, m4.compose(p, q, s.set(len * (f.auto ? 0.9 : 0.55), f.auto ? 0.5 : 0.34, 0.72)));
      heads[i * 3] = p.x + (f.alongX ? f.dir * len * 0.62 : 0);
      heads[i * 3 + 1] = 0.42;
      heads[i * 3 + 2] = p.z + (f.alongX ? 0 : f.dir * len * 0.62);
    });
    bodies.instanceMatrix.needsUpdate = true;
    roofs.instanceMatrix.needsUpdate = true;
    headGeometry.attributes.position.needsUpdate = true;
  };

  /* The problems */
  const blob = (r: number, wobble: number, seed: number) => {
    const rr = seeded(seed);
    const shape = new THREE.Shape();
    const pts = Array.from({ length: 13 }, (_, i) => {
      const a = (i / 13) * Math.PI * 2;
      const l = r * (1 - wobble + rr() * wobble * 2);
      return new THREE.Vector2(Math.cos(a) * l, Math.sin(a) * l * 0.8);
    });
    shape.moveTo(pts[0].x, pts[0].y);
    shape.splineThru([...pts.slice(1), pts[0]]);
    const g = new THREE.ShapeGeometry(shape, 6);
    g.rotateX(-Math.PI / 2);
    return g;
  };
  const layer = (g: THREE.BufferGeometry, color: string, y: number) => {
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true }));
    m.position.set(POTHOLE.x, y, POTHOLE.z);
    scene.add(m);
    return m;
  };
  const hole = [layer(blob(1.25, 0.16, 5), '#1d2832', 0.03), layer(blob(0.98, 0.18, 8), '#111b24', 0.035), layer(blob(0.6, 0.2, 13), '#060d13', 0.04)];
  const patch = layer(new THREE.PlaneGeometry(3, 2.8).rotateX(-Math.PI / 2), '#55646f', 0.045);
  const rubble = instanced(new THREE.IcosahedronGeometry(1, 0), flat('#62717c'), Array.from({ length: 16 }, () => {
    const a = rand() * 6.28; const r = 1.15 + rand() * 0.5; const s = 0.05 + rand() * 0.1;
    return { p: v(POTHOLE.x + Math.cos(a) * r, 0.06, POTHOLE.z + Math.sin(a) * r * 0.8), s: v(s, s, s), r: a };
  }));
  const garbage = new THREE.Group();
  ['#26323c', '#3b4a56', '#1f74b0', '#26323c', '#c9dbe4', '#4a3a2e', '#26323c'].forEach((c, i) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 + (i % 3) * 0.1, 1), flat(c));
    const a = i * 0.9; m.position.set(Math.cos(a) * 0.75, 0.32 + (i % 2) * 0.3, Math.sin(a) * 0.7); m.castShadow = true; garbage.add(m);
  });
  garbage.position.set(9.4, 0, -4.4);
  scene.add(garbage);
  const leak = new THREE.Mesh(blob(1.7, 0.2, 21), new THREE.MeshPhongMaterial({ color: '#4fb4ea', shininess: 120, transparent: true, opacity: 0.85 }));
  leak.position.set(9, 0.05, 14);
  scene.add(leak);

  /* Detection effects */
  const effect = (g: THREE.BufferGeometry, color: string) => {
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    scene.add(m);
    return m;
  };
  const scan = effect(new THREE.PlaneGeometry(4, 1.7), '#5fd0ff');
  const beam = effect(new THREE.CylinderGeometry(1.35, 1.35, 8, 40, 1, true), '#ff4b3a');
  beam.position.set(POTHOLE.x, 4, POTHOLE.z);
  // Fade the beam towards its top.
  beam.material.alphaMap = (() => {
    const c = document.createElement('canvas'); c.width = 2; c.height = 64;
    const g = c.getContext('2d')!; const l = g.createLinearGradient(0, 0, 0, 64);
    l.addColorStop(0, '#000'); l.addColorStop(1, '#fff'); g.fillStyle = l; g.fillRect(0, 0, 2, 64);
    return new THREE.CanvasTexture(c);
  })();
  const rings = [0, 1, 2].map(() => {
    const r = effect(new THREE.RingGeometry(0.93, 1, 64).rotateX(-Math.PI / 2), '#ff5a45');
    r.position.set(POTHOLE.x, 0.09, POTHOLE.z);
    return r;
  });
  const wave = effect(new THREE.RingGeometry(0.9, 1, 96).rotateX(-Math.PI / 2), '#8be05c');
  wave.position.set(POTHOLE.x, 0.12, POTHOLE.z);

  const path = new THREE.CurvePath<THREE.Vector3>();
  for (let i = 0; i < ROUTE.length - 1; i++) path.add(new THREE.LineCurve3(ROUTE[i], ROUTE[i + 1]));
  const tube = new THREE.TubeGeometry(path, 160, 0.16, 6, false);
  const route = effect(tube, '#5fd0ff');
  const routeCount = tube.index!.count;
  const pulse = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#a9e4ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pulse.scale.setScalar(4);
  scene.add(pulse);

  const eye = SHOTS[0].eye.clone();
  const look = SHOTS[0].look.clone();
  const tmp = v(0, 0, 0);
  const smooth = { eye: eye.clone(), look: look.clone(), ready: false };
  let width = 1;
  let height = 1;
  let last = 0;

  return {
    setPixelRatio(ratio) {
      renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), ratio));
    },
    setSize(w, h) {
      width = Math.max(1, w);
      height = Math.max(1, h);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      smooth.ready = false;
    },

    render(progress, time) {
      const p = clamp(progress, 0, SHOTS.length - 1);
      const i = Math.min(Math.floor(p), SHOTS.length - 2);
      // Hold on each shot, then travel.
      const t = band(p - i, 0.2, 0.85);
      eye.lerpVectors(SHOTS[i].eye, SHOTS[i + 1].eye, t);
      look.lerpVectors(SHOTS[i].look, SHOTS[i + 1].look, t);
      const wide = Math.max(1 - band(p, 0, 0.8), band(p, 4.3, 5));
      const drift = Math.sin(time * 0.11) * 0.2 * wide + Math.sin(time * 0.35) * 0.02;
      eye.sub(look).applyAxisAngle(up, drift);
      const portrait = width < height;
      // Phones are narrow: step back, most of all when the whole route must fit.
      const routeShot = band(p, 3.2, 3.85) * (1 - band(p, 4.2, 4.85));
      if (portrait) eye.multiplyScalar(1.22 + 0.24 * wide + 0.42 * routeShot);
      eye.add(look);

      // A frozen clock means reduced motion: cut straight to the shot.
      const k = smooth.ready && time !== last ? 1 - Math.exp(-Math.min(0.1, Math.max(0, time - last)) * 6) : 1;
      last = time;
      smooth.ready = true;
      smooth.eye.lerp(eye, k);
      smooth.look.lerp(look, k);
      camera.position.copy(smooth.eye);
      camera.lookAt(smooth.look);

      // Slide the subject out from behind the text: right on laptops, up on phones.
      const story = band(p, 0.25, 0.85);
      const ox = portrait ? 0 : -width * 0.2;
      const oy = portrait ? height * THREE.MathUtils.lerp(-0.2, 0.17, story) : 0;
      camera.setViewOffset(width, height, ox, oy, width, height);

      const n = 1 - band(p, 4.15, 4.95);
      night.value = n;
      sky.copy(daySky).lerp(nightSky, n);
      fog.color.copy(sky);
      hemi.intensity = THREE.MathUtils.lerp(2.5, 0.95, n);
      hemi.groundColor.set('#8c98a0').lerp(tmpColor.set('#1a3048'), n);
      sun.intensity = THREE.MathUtils.lerp(2.9, 0.75, n);
      sun.color.set('#fff0d2').lerp(tmpColor.set('#8db9ff'), n);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(1, 1.12, n);
      lampGlow.opacity = 0.95 * n;
      headGlow.opacity = 0.9 * n;
      (pools.material as THREE.MeshBasicMaterial).opacity = 0.62 * n;
      const flicker = Math.sin(time * 23) * Math.sin(time * 7.3) > 0.55 ? 0.7 : 0.04;
      brokenGlow.opacity = flicker * n;

      moveFleet(time);
      train.position.x = ((time * 7) % 170) - 95;

      const fixed = band(p, 4.2, 4.6);
      hole.forEach((m) => { m.material.opacity = 1 - fixed; });
      patch.material.opacity = fixed;
      rubble.visible = fixed < 0.5;
      garbage.scale.setScalar(Math.max(0.001, 1 - fixed));
      leak.scale.setScalar(Math.max(0.001, 1 - fixed));

      const scanning = band(p, 1.35, 1.7) * (1 - band(p, 2.3, 2.6));
      scan.material.opacity = 0.5 * scanning;
      scan.position.set(POTHOLE.x, 0.85, POTHOLE.z + Math.sin(time * 1.9) * 1.7);

      const alarm = band(p, 2.45, 2.85) * (1 - band(p, 3.4, 3.8));
      beam.material.opacity = 0.2 * alarm;
      rings.forEach((r, idx) => {
        const c = (time * 0.42 + idx / 3) % 1;
        const s = 1.3 + c * (3.2 + wide * 3);
        r.scale.set(s, 1, s);
        r.material.opacity = (1 - c) * Math.max(alarm, wide * n * 0.8);
      });

      const sent = band(p, 3.3, 4);
      const routing = 1 - band(p, 4.25, 4.6);
      tube.setDrawRange(0, Math.floor((routeCount * sent) / 3) * 3);
      route.material.opacity = 0.95 * routing;
      path.getPointAt(sent < 1 ? Math.max(sent, 0.001) : (time * 0.28) % 1, tmp);
      pulse.position.copy(tmp);
      pulse.material.opacity = sent > 0.01 ? routing : 0;
      deptMaterial.emissiveIntensity = 0.55 * band(p, 3.75, 4) * routing * (0.8 + Math.sin(time * 3) * 0.2);

      const spread = band(p, 4.15, 5);
      const radius = 1 + spread * 64;
      wave.scale.set(radius, 1, radius);
      wave.material.opacity = spread > 0 ? (1 - spread) * 0.8 : 0;

      renderer.render(scene, camera);
    },

    project(name, out) {
      tmp.copy(SPOTS[name]).project(camera);
      out.x = (tmp.x * 0.5 + 0.5) * width;
      out.y = (-tmp.y * 0.5 + 0.5) * height;
      out.visible = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1;
    },

    dispose() {
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => m?.dispose());
      });
      glow.dispose();
      renderer.dispose();
    },
  };
}

const tmpColor = new THREE.Color();
