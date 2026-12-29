/* All 3D models for the portfolio, built in code with three.js.
   The page loads the bundled copy, ../scenes.js. After editing this file, rebuild it from version-2/ with:
     npm install --no-save three@0.180.0 esbuild@0.25.9
     npx esbuild src/scenes.js --bundle --minify --format=iife --global-name=Scenes --outfile=scenes.js */
import {
  AmbientLight, BufferGeometry, CanvasTexture, CapsuleGeometry, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry,
  DirectionalLight, ExtrudeGeometry, Float32BufferAttribute, Fog, Group, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Path, PlaneGeometry, PMREMGenerator, Scene, ShadowMaterial, Shape,
  SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const { damp, lerp, clamp, smoothstep } = MathUtils;
const BLUE = '#1f4bff';
const shell = new MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.18 });
const blue = new MeshPhysicalMaterial({ color: BLUE, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.2 });
const dark = new MeshPhysicalMaterial({ color: '#14161d', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
const joint = new MeshStandardMaterial({ color: '#3b414f', roughness: 0.5, metalness: 0.25 });
const glow = new MeshBasicMaterial({ color: '#8fd6ff', toneMapped: false });
const matte = color => new MeshPhysicalMaterial({ color, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 });

/* ───────── Shape helpers ───────── */
function mesh(geo, mat, parent, x = 0, y = 0, z = 0) {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
function group(parent, x = 0, y = 0, z = 0) { const g = new Group(); g.position.set(x, y, z); parent.add(g); return g; }
const ball = (r, mat, p, x, y, z) => mesh(new SphereGeometry(r, 40, 28), mat, p, x, y, z);
const pill = (r, len, mat, p, x, y, z) => mesh(new CapsuleGeometry(r, len, 12, 28), mat, p, x, y, z);
const box = (w, h, d, r, mat, p, x, y, z) => mesh(new RoundedBoxGeometry(w, h, d, 6, r), mat, p, x, y, z);
const disc = (r, h, mat, p, x, y, z) => mesh(new CylinderGeometry(r, r, h, 48), mat, p, x, y, z);

// A soft-cornered ellipsoid: rounder than a box, fuller than a ball
function pebble(a, b, c, n = 3) {
  const g = new SphereGeometry(1, 72, 48), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = (Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n) ** (-1 / n);
    p.setXYZ(i, x * k * a, y * k * b, z * k * c);
  }
  g.computeVertexNormals();
  return g;
}
const front = (x, y, a, b, c, n) => c * Math.max(0, 1 - Math.abs(x / a) ** n - Math.abs(y / b) ** n) ** (1 / n);

// A thin panel that lies on the front of a pebble, centred on (cx, cy)
function panel([a, b, c, n], cx, cy, w, h, lift, corner = 4) {
  const rings = 14, seg = 72, pos = [], uv = [], idx = [];
  const z0 = front(cx, cy, a, b, c, n);
  for (let r = 0; r <= rings; r++) for (let s = 0; s <= seg; s++) {
    const t = (s / seg) * Math.PI * 2, co = Math.cos(t), si = Math.sin(t);
    const k = (Math.abs(co) ** corner + Math.abs(si) ** corner) ** (-1 / corner) * (r / rings);
    const x = co * k * w, y = si * k * h;
    const edge = r === rings ? -0.02 : lift * Math.sqrt(1 - (r / rings) ** 10);
    pos.push(x, y, front(cx + x, cy + y, a, b, c, n) - z0 + edge);
    uv.push(x / w / 2 + 0.5, y / h / 2 + 0.5);
    if (r < rings && s < seg) { const i = r * (seg + 1) + s, j = i + seg + 1; idx.push(i, j, j + 1, i, j + 1, i + 1); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return { geometry: g, z: z0 };
}
function onFace(face, cx, cy, w, h, lift, mat, parent, corner) {
  const { geometry, z } = panel(face, cx, cy, w, h, lift, corner);
  const m = mesh(geometry, mat, parent, cx, cy, z);
  m.castShadow = false;
  return m;
}

/* ───────── The robot ───────── */
function buildRobot() {
  const root = new Group(), body = group(root, 0, 1.02, 0);

  // Torso
  const profile = [[0, -.62], [.3, -.61], [.47, -.54], [.56, -.38], [.61, -.12], [.6, .16], [.52, .4], [.37, .55], [.2, .61], [0, .62]].map(p => new Vector3(p[0], p[1], 0));
  const smooth = new CatmullRomCurve3(profile).getPoints(60).map(p => new Vector2(Math.max(0, p.x), p.y));
  mesh(new LatheGeometry(smooth, 72), shell, body).scale.z = 0.86;
  const badge = document.createElement('canvas'); badge.width = badge.height = 256;
  const c = badge.getContext('2d');
  c.fillStyle = BLUE; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = '#fff'; c.lineWidth = 30; c.lineCap = 'round'; c.beginPath();
  c.moveTo(90, 74); c.lineTo(90, 182); c.moveTo(166, 74); c.lineTo(166, 182); c.moveTo(90, 128); c.lineTo(166, 128); c.stroke();
  const map = new CanvasTexture(badge); map.colorSpace = SRGBColorSpace; map.anisotropy = 8;
  const chest = mesh(new CylinderGeometry(.15, .15, .05, 48), blue, body, 0, .16, .5); chest.rotation.x = Math.PI / 2 - .08;
  const face = mesh(new CircleGeometry(.15, 48), new MeshPhysicalMaterial({ map, roughness: .35, clearcoat: .5 }), body, 0, .163, .527); face.rotation.x = -.08; face.castShadow = false;
  const belt = mesh(new TorusGeometry(.5, .028, 16, 72), joint, body, 0, -.45, 0); belt.rotation.x = Math.PI / 2; belt.scale.y = .86;

  // Neck and head
  disc(.17, .22, joint, body, 0, .66, 0);
  const head = group(body, 0, .74, 0), H = [.82, .66, .64, 2.9], skull = group(head, 0, .6, 0);
  mesh(pebble(...H), shell, skull);
  onFace(H, 0, -.02, .63, .43, .022, dark, skull, 3.4);
  const eyes = [-1, 1].map(s => {
    const open = onFace(H, s * .27, .02, .1, .145, .034, glow, skull, 2.4);
    const happy = group(skull, s * .27, -.02, open.position.z + .045);
    const arc = mesh(new TorusGeometry(.105, .03, 14, 32, Math.PI), glow, happy); arc.castShadow = false; arc.rotation.y = s * .2;
    happy.visible = false;
    return { open, happy, x: s * .27 };
  });
  const mouth = onFace(H, 0, -.25, .11, .05, .03, glow, skull, 2.4); mouth.visible = false;
  for (const s of [-1, 1]) {
    const ear = group(skull, s * .8, 0, 0); ear.rotation.z = Math.PI / 2;
    disc(.23, .12, blue, ear); disc(.15, .2, shell, ear);
  }
  const stem = pill(.022, .2, joint, skull, .8, .3, 0); stem.rotation.z = -.12;
  ball(.055, blue, skull, .815, .46, 0);

  // Arms: shoulder > elbow > hand
  const arms = [-1, 1].map(s => {
    const shoulder = group(body, s * .6, .3, 0);
    ball(.17, blue, shoulder);
    pill(.115, .24, shell, shoulder, 0, -.24, 0);
    const elbow = group(shoulder, 0, -.45, 0);
    ball(.105, joint, elbow);
    mesh(new CylinderGeometry(.105, .135, .3, 40), shell, elbow, 0, -.2, 0); ball(.105, shell, elbow, 0, -.05, 0);
    const cuff = mesh(new TorusGeometry(.118, .03, 14, 40), blue, elbow, 0, -.35, 0); cuff.rotation.x = Math.PI / 2;
    const hand = group(elbow, 0, -.42, 0);
    mesh(pebble(.12, .115, .075, 2.6), joint, hand, 0, -.05, 0);
    [-.074, 0, .074].forEach((x, i) => { const f = pill(.034, .1, joint, hand, x, -.19 + Math.abs(i - 1) * .012, 0); f.rotation.z = x * 2.4; });
    const thumb = pill(.034, .075, joint, hand, -s * .135, -.06, .01); thumb.rotation.z = -s * .8;
    return { shoulder, elbow, hand };
  });

  // Legs
  for (const s of [-1, 1]) {
    ball(.15, joint, root, s * .25, .42, 0);
    pill(.13, .1, shell, root, s * .25, .28, 0);
    const foot = mesh(pebble(.2, .13, .29, 2.8), shell, root, s * .26, .13, .07);
    foot.rotation.y = s * .12;
    const sole = mesh(pebble(.208, .045, .3, 3), blue, root, s * .26, .045, .07); sole.rotation.y = s * .12;
  }

  const state = { yaw: 0, pitch: 0, ex: 0, ey: 0, wave: 0, happy: 0, blink: 2, hop: 0, lift: 0, talk: false };
  return {
    root,
    greet(seconds = 2.6) { state.wave = Math.max(state.wave, seconds); state.happy = Math.max(state.happy, seconds * .8); },
    talk(on) { state.talk = on; },
    jump() { if (state.hop <= 0) { state.hop = .62; this.greet(2); } },
    // look: {x, y} from -1 to 1
    update(dt, t, look) {
      state.yaw = damp(state.yaw, clamp(look.x, -1, 1) * .85, 5, dt);
      state.pitch = damp(state.pitch, clamp(look.y, -1, 1) * .42, 5, dt);
      state.ex = damp(state.ex, clamp(look.x, -1, 1), 11, dt); state.ey = damp(state.ey, clamp(look.y, -1, 1), 11, dt);
      state.wave -= dt; state.happy -= dt; state.blink -= dt; state.hop = Math.max(0, state.hop - dt);
      if (state.blink < -.14) state.blink = 1.8 + Math.random() * 3.6;
      mouth.visible = state.talk;
      if (state.talk) mouth.scale.y = .35 + Math.abs(Math.sin(t * 11) * Math.sin(t * 4.3 + 1)) * 1.1;
      head.rotation.set(state.pitch + (state.talk ? Math.sin(t * 6) * .025 : 0), state.yaw * .72, Math.sin(t * 1.1) * .018 - state.yaw * .05);
      body.rotation.y = state.yaw * .24; body.rotation.z = Math.sin(t * .9) * .012;
      body.position.y = 1.02 + Math.sin(t * 1.8) * .014;
      const h = state.hop > 0 ? Math.sin((1 - state.hop / .62) * Math.PI) : 0;
      root.position.y = h * .42;
      const happy = state.happy > 0, lid = state.blink < 0 ? .08 : 1;
      for (const e of eyes) {
        e.open.visible = !happy; e.happy.visible = happy;
        e.open.scale.y = damp(e.open.scale.y, lid, 40, dt);
        e.open.position.x = e.x + state.ex * .035; e.open.position.y = .02 - state.ey * .03;
      }
      state.lift = damp(state.lift, state.wave > 0 ? 1 : 0, 7, dt);
      const L = state.lift, swing = Math.sin(t * 9) * .3 * L;
      const [right, left] = arms;               // the robot's own right arm is on the viewer's left
      right.shoulder.rotation.set(Math.sin(t * 1.8) * .03, 0, lerp(-.2, -.34, L) - h * .6);
      left.shoulder.rotation.set(-Math.sin(t * 1.8) * .03, 0, lerp(.2, 1.72, L));
      right.elbow.rotation.set(-.28, 0, .1);
      left.elbow.rotation.set(lerp(-.28, 0, L), 0, lerp(-.1, 1.12, L) + swing);
      left.hand.rotation.z = swing * .5;
      left.hand.rotation.y = 0;
    },
  };
}

/* ───────── RoboDog ───────── */
function buildDog() {
  const root = new Group(), body = group(root, 0, .98, 0);
  mesh(pebble(.44, .3, .86, 3.2), shell, body);
  mesh(pebble(.3, .1, .56, 3.4), dark, body, 0, .27, -.02);
  box(.94, .1, .5, .05, blue, body, 0, -.02, -.02);
  const neck = pill(.14, .2, joint, body, 0, .2, .78); neck.rotation.x = .75;
  const head = group(body, 0, .42, .98), F = [.33, .27, .36, 3];
  mesh(pebble(...F), shell, head);
  onFace(F, 0, 0, .25, .16, .02, dark, head, 3.2);
  const eyes = [-1, 1].map(s => onFace(F, s * .105, .01, .042, .058, .03, glow, head, 2.4));
  for (const s of [-1, 1]) { const ear = mesh(pebble(.06, .16, .1, 2.6), blue, head, s * .29, .24, -.06); ear.rotation.z = -s * .22; }
  const tail = group(body, 0, .16, -.8);
  const rod = pill(.035, .34, joint, tail, 0, .16, -.1); rod.rotation.x = -.55; ball(.07, blue, tail, 0, .34, -.21);
  const legs = [[-1, 1, 0], [1, 1, .5], [-1, -1, .5], [1, -1, 0]].map(([s, f, phase]) => {
    const hip = group(body, s * .43, -.08, f * .52);
    const cap = disc(.17, .16, blue, hip); cap.rotation.z = Math.PI / 2;
    pill(.095, .28, shell, hip, s * .06, -.2, 0);
    const knee = group(hip, s * .06, -.42, 0);
    ball(.095, joint, knee); pill(.062, .28, shell, knee, 0, -.2, 0);
    ball(.085, joint, knee, 0, -.41, 0);
    return { hip, knee, phase };
  });
  return {
    root,
    update(dt, t, look) {
      for (const { hip, knee, phase } of legs) {
        const a = (t * 1.05 + phase) * Math.PI * 2;
        hip.rotation.x = .5 + Math.sin(a) * .3;
        // Lift each foot as it swings forward (hip angle falling), so the dog walks forward
        knee.rotation.x = -.98 - Math.max(0, -Math.cos(a)) * .55;
      }
      body.position.y = .87 + Math.sin(t * 1.05 * Math.PI * 4) * .018;
      body.rotation.z = Math.sin(t * 1.05 * Math.PI * 2) * .02;
      tail.rotation.z = Math.sin(t * 9) * .35;
      head.rotation.y = damp(head.rotation.y, look.x * .7, 5, dt); head.rotation.x = damp(head.rotation.x, look.y * .3, 5, dt);
      const shut = t % 3.7 < .13 ? .1 : 1; for (const e of eyes) e.scale.y = shut;
    },
  };
}

// A flat plate with round corners, facing +z
function slab(w, h, d, r, mat, parent, x, y, z) {
  const s = new Shape(), a = w / 2 - r, b = h / 2 - r;
  s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
  const e = Math.min(.03, d / 3);
  return mesh(new ExtrudeGeometry(s, { depth: d - e * 2, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, e - d / 2), mat, parent, x, y, z);
}
// The same plate showing a picture. draw(ctx, w, h) paints it, and calling the result's paint() again updates it.
function screen(w, h, r, draw, parent, x, y, z) {
  const c = document.createElement('canvas'), px = 340; c.width = Math.round(w * px); c.height = Math.round(h * px);
  const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.anisotropy = 8; map.repeat.set(1 / w, 1 / h); map.offset.set(.5, .5);
  const m = slab(w, h, .012, r, new MeshBasicMaterial({ map, toneMapped: false }), parent, x, y, z); m.castShadow = false;
  m.paint = (...a) => { draw(c.getContext('2d'), c.width, c.height, ...a); map.needsUpdate = true; };
  return m;
}
const type = (ctx, size, weight = 700) => { ctx.font = `${weight} ${size}px "Red Hat Display", system-ui, sans-serif`; };
const tick = (mat, parent, s, z) => mesh(new TubeGeometry(new CatmullRomCurve3([[-.5, .02], [-.14, -.34], [.5, .36]].map(p => new Vector3(p[0] * s, p[1] * s, z)), false, 'catmullrom', 0), 28, s * .13, 12), mat, parent);
// 0 to 1 with a small overshoot, for things that pop up
const pop = k => { k = clamp(k, 0, 1); return k <= 0 ? .001 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; };

/* ───────── Smart crossroads: the side with the longest queue gets the green ───────── */
function buildTraffic() {
  const root = new Group(), road = matte('#4a4f5e'), paint = matte('#ffffff'), leaf = matte('#2fae72'), lawn = matte('#dfe6f5'), bark = matte('#9b6a4a');
  const R = 2.6, STOP = -.84;
  disc(R, .26, lawn, root, 0, .13, 0);
  box(R * 1.96, .05, 1.24, .02, road, root, 0, .262, 0); box(1.24, .05, R * 1.96, .02, road, root, 0, .26, 0);
  // Corners: offices at the back, a park at the front
  const tower = (x, z, w, h, mat) => {
    box(w, h, w, .06, mat, root, x, .26 + h / 2, z);
    for (let y = .24; y < h - .1; y += .26) { const b = box(w * 1.02, .1, w * 1.02, .02, dark, root, x, .26 + y, z); b.castShadow = false; }
  };
  tower(1.32, -1.42, .72, 1.1, blue); tower(-1.5, -1.3, .62, .82, shell); tower(-1.02, -1.86, .42, .56, shell);
  const tree = (x, z, s) => { const t = group(root, x, .26, z); t.scale.setScalar(s); disc(.06, .4, bark, t, 0, .2, 0); ball(.32, leaf, t, 0, .62, 0); ball(.21, leaf, t, .15, .88, .02); };
  tree(1.25, 1.2, .95); tree(1.75, .95, .65); tree(1.05, 1.75, .6); tree(-1.3, 1.3, .8); tree(-1.75, 1, .55); tree(1.95, -.95, .55);

  const paints = [BLUE, '#ff6b4a', '#ffffff', '#ffc53d', '#8b5cf6', '#1fb6a6'].map(matte), green = matte('#1f9d57'), yellow = matte('#ffc53d');
  const wheels = (g, xs, w) => { for (const x of xs) { const a = disc(.062, w, joint, g, x, .062, 0); a.rotation.x = Math.PI / 2; } };
  const MAKE = {
    car: (g, n) => { box(.46, .13, .25, .05, paints[n % paints.length], g, 0, .13, 0); box(.26, .12, .21, .05, dark, g, -.02, .235, 0); box(.2, .03, .19, .014, paints[n % paints.length], g, -.02, .295, 0); wheels(g, [-.14, .14], .26); return .46; },
    auto: g => { box(.34, .13, .22, .05, green, g, 0, .13, 0); box(.24, .12, .2, .04, dark, g, -.02, .24, 0); box(.3, .06, .23, .028, yellow, g, -.02, .32, 0); wheels(g, [-.1, .11], .23); return .34; },
    bus: g => { box(.78, .32, .28, .06, paints[1], g, 0, .24, 0); box(.72, .11, .286, .02, dark, g, .01, .29, 0); wheels(g, [-.24, .24], .29); return .78; },
  };
  const MIX = [['car', 'auto', 'bus'], ['auto', 'car', 'car'], ['car', 'car', 'auto'], ['car', 'auto', 'car']], OPEN = [3, 1, 2, 1];
  // Four approaches. Each is built driving along +x, keeping left as in India, then turned into place.
  const sides = MIX.map((mix, n) => {
    const side = group(root, 0, .287, 0); side.rotation.y = -n * Math.PI / 2;
    for (let z = 0; z < 5; z++) { const d = box(.17, .012, .11, .005, paint, side, -.72 + .02, .002, -.48 + z * .24); d.castShadow = false; }
    for (let x = -2.35; x < -1; x += .34) { const d = box(.17, .012, .04, .005, paint, side, x, .002, 0); d.castShadow = false; }
    const lineMat = new MeshStandardMaterial({ color: '#ff3b3b', emissive: '#ff3b3b', emissiveIntensity: .6, roughness: .4 });
    const line = box(.07, .02, .54, .008, lineMat, side, STOP + .02, .006, -.31); line.castShadow = false;
    const post = group(side, STOP + .02, 0, -.78); disc(.035, .72, joint, post, 0, .36, 0); box(.2, .54, .2, .07, dark, post, 0, .88, 0);
    const lamps = ['#ff3b3b', '#ffb21f', '#1fd07a'].map((color, i) => {
      const mat = new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0, roughness: .3 });
      // On both faces, so the colour shows from every angle
      for (const s of [-1, 1]) { const m = ball(.062, mat, post, s * .085, 1.04 - i * .16, 0); m.castShadow = false; }
      for (const s of [-1, 1]) { const m = ball(.062, mat, post, 0, 1.04 - i * .16, s * .085); m.castShadow = false; }
      return { mat, color };
    });
    let edge = STOP - .06;
    const cars = mix.map((kind, i) => {
      const g = group(side, 0, 0, -.31), len = MAKE[kind](g, n * 3 + i), waiting = i < OPEN[n], c = { g, len, x: 9, v: 0, rest: waiting ? 0 : 1 + i * 1.7 + n * .6, out: !waiting };
      if (waiting) { c.x = edge - len / 2; edge -= len + .11; }
      return c;
    });
    return { side, lineMat, lamps, cars, waited: 0 };
  });
  // The AI: a small robot above the junction that looks at the side it has chosen
  const bot = group(root, 0, 1.75, 0), F = [.27, .22, .25, 3];
  mesh(pebble(...F), shell, bot); onFace(F, 0, -.01, .2, .125, .015, dark, bot, 3.2);
  const eyes = [-1, 1].map(s => onFace(F, s * .08, -.01, .032, .048, .024, glow, bot, 2.4));
  for (const s of [-1, 1]) { const e = disc(.075, .07, blue, bot, s * .28, 0, 0); e.rotation.z = Math.PI / 2; }
  disc(.014, .14, joint, bot, 0, .27, 0); ball(.042, blue, bot, 0, .36, 0);

  let on = 0, phase = 'go', since = 0;
  const waiting = s => s.cars.filter(c => !c.out && c.x < STOP).length;
  return {
    root,
    update(dt, t) {
      since += dt;
      const now = sides[on];
      if (phase === 'go' && since > 2 && (since > 5 || !waiting(now)) && sides.some(s => s !== now && waiting(s))) { phase = 'slow'; since = 0; }
      else if (phase === 'slow' && since > .7) { phase = 'clear'; since = 0; }
      else if (phase === 'clear' && since > .3 && !sides.some(s => s.cars.some(c => !c.out && c.x > STOP && c.x - c.len / 2 < .75))) {
        // Longest queue first, but a long wait counts too, so no side is forgotten
        const score = s => s === now ? -1 : waiting(s) + s.waited * .12;
        on = sides.indexOf(sides.reduce((a, b) => score(b) > score(a) ? b : a)); sides[on].waited = 0; phase = 'go'; since = 0;
      }
      sides.forEach((s, n) => {
        const lamp = n !== on || phase === 'clear' ? 0 : phase === 'go' ? 2 : 1;
        if (n !== on) s.waited += dt;
        s.lamps.forEach(({ mat, color }, i) => { mat.emissiveIntensity = i === lamp ? .9 : 0; mat.color.set(color).multiplyScalar(i === lamp ? 1 : .25); });
        s.lineMat.color.set(s.lamps[lamp].color); s.lineMat.emissive.set(s.lamps[lamp].color);
        const moving = s.cars.filter(c => !c.out).sort((a, b) => b.x - a.x);
        moving.forEach((c, i) => {
          let end = 9;
          if (lamp !== 2 && c.x + c.len / 2 < STOP) end = STOP - .06 - c.len / 2;
          if (i) end = Math.min(end, moving[i - 1].x - (moving[i - 1].len + c.len) / 2 - .11);
          c.v = damp(c.v, clamp((end - c.x) * 3.2, 0, 1.35), 5, dt); c.x = Math.min(Math.max(c.x, end), c.x + c.v * dt);
          if (c.x > R) { c.out = true; c.rest = .8 + Math.random() * 5; }
        });
        for (const c of s.cars) {
          if (c.out && (c.rest -= dt) < 0 && !s.cars.some(o => !o.out && o.x - o.len / 2 < -R + c.len + .2)) { c.out = false; c.x = -R; c.v = 1.2; }
          c.g.visible = !c.out; c.g.position.x = c.x;
          c.g.scale.setScalar(Math.max(.01, smoothstep(R - Math.abs(c.x), .02, .42)));
        }
      });
      const want = -on * Math.PI / 2 - Math.PI / 2, turn = ((want - bot.rotation.y + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      bot.rotation.y += turn * (1 - Math.exp(-6 * dt)); bot.position.y = 1.75 + Math.sin(t * 2) * .045;
      const shut = t % 3.7 < .13 ? .1 : 1; for (const e of eyes) e.scale.y = shut;
    },
  };
}

/* ───────── CareToken: a phone that counts up to your token ───────── */
function buildCalendar() {
  const root = new Group(), red = matte('#ff5a4f'), mint = matte('#1fb574'), MINE = 12;
  const plate = disc(1.75, .16, shell, root, 0, .08, 0); plate.scale.z = .62;
  const phone = group(root, -.1, 1.72, 0); phone.rotation.set(-.1, -.12, 0);
  slab(1.62, 3.02, .2, .26, dark, phone, 0, 0, 0); slab(1.68, 2.9, .13, .26, blue, phone, 0, 0, -.02);
  const face = screen(1.46, 2.86, .19, (c, w, h, now) => {
    const done = now >= MINE, mid = w / 2;
    c.fillStyle = '#f4f7ff'; c.fillRect(0, 0, w, h); c.fillStyle = done ? '#12935a' : BLUE; c.fillRect(0, 0, w, h * .56);
    c.fillStyle = '#0c0d11'; c.beginPath(); c.roundRect(mid - 62, 22, 124, 30, 15); c.fill();
    c.textAlign = 'center'; c.fillStyle = '#fff';
    type(c, 44); c.fillText('CareToken', mid, 126);
    type(c, 34, 500); c.fillText(done ? 'It\'s your turn' : 'Your token', mid, 208);
    type(c, 236, 800); c.fillText(MINE, mid, 430);
    c.fillStyle = '#14151b'; type(c, 32, 500); c.fillText('Now seeing', mid, h * .56 + 66);
    type(c, 92, 800); c.fillText(now, mid, h * .56 + 160);
    // One dot for each patient ahead, filled once they've been seen
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(mid + (i - 1.5) * 70, h * .56 + 222, 21, 0, 7); c.fillStyle = i <= now - (MINE - 3) ? (done ? '#12935a' : BLUE) : '#cfd7ea'; c.fill(); }
    c.fillStyle = done ? '#d5f3e4' : '#e2e9ff'; c.beginPath(); c.roundRect(46, h - 122, w - 92, 78, 39); c.fill();
    c.fillStyle = done ? '#0c6b40' : '#1a3bbf'; type(c, 34); c.fillText(done ? 'Please go in' : MINE - now + ' ahead of you', mid, h - 71);
  }, phone, 0, 0, .102);
  const badge = group(phone, .74, 1.3, .2), coin = disc(.34, .1, mint, badge, 0, 0, 0); coin.rotation.x = Math.PI / 2; tick(shell, badge, .34, .07);
  // Paper token
  const slip = group(root, -1.42, 1.05, .5), note = screen(.66, .84, .07, (c, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff5a4f'; c.fillRect(0, 0, w, 62); c.textAlign = 'center';
    c.fillStyle = '#fff'; type(c, 34); c.fillText('TOKEN', w / 2, 43); c.fillStyle = '#14151b'; type(c, 128, 800); c.fillText(MINE, w / 2, 190);
    c.fillStyle = '#c5cde0'; c.fillRect(38, 226, w - 76, 10); c.fillRect(66, 248, w - 132, 10);
  }, slip, 0, 0, .026); slab(.68, .86, .035, .08, shell, slip, 0, 0, 0);
  // Stethoscope
  const st = group(root, 1.32, .16, .3), tube = (pts, r, mat) => mesh(new TubeGeometry(new CatmullRomCurve3(pts.map(p => new Vector3(...p))), 60, r, 12), mat, st);
  tube([[.02, .1, .5], [.32, .1, .3], [.36, .5, .02], [.14, .95, -.1], [.1, 1.22, -.1]], .042, joint);
  for (const s of [-1, 1]) { tube([[.1, 1.2, -.1], [.1 + s * .2, 1.42, -.1], [.1 + s * .27, 1.8, -.1], [.1 + s * .12, 2.12, -.04]], .03, joint); ball(.055, dark, st, .1 + s * .1, 2.15, -.03); }
  disc(.2, .09, joint, st, -.1, .05, .52); disc(.17, .03, shell, st, -.1, .105, .52); ball(.07, red, st, .1, 1.21, -.1);

  let shown = 0, loaded = false;
  const paint = now => { shown = now; face.paint(now); };
  note.paint(); document.fonts?.load('800 40px "Red Hat Display"').then(() => { loaded = true; }).catch(() => {});
  return {
    root,
    update(dt, t) {
      // 9, 10, 11, then your turn for a little longer
      const k = (t + 2.2) % 9.4, now = MINE - 3 + Math.min(3, Math.floor(k / 1.9)), turn = k - 5.7;
      if (loaded) { loaded = false; shown = 0; note.paint(); }
      if (now !== shown) paint(now);
      badge.visible = turn > 0; badge.scale.setScalar(pop(Math.min(turn / .45, (9.4 - k) / .25)));
      const hop = turn > 0 && turn < 1 ? Math.abs(Math.sin(turn * Math.PI * 2)) * .09 * (1 - turn) : 0;
      phone.position.y = 1.72 + hop; phone.rotation.z = Math.sin(t * .9) * .015;
      slip.position.y = 1.05 + Math.sin(t * 1.5) * .06; slip.rotation.set(-.08, .3 + Math.sin(t * .8) * .12, .1);
    },
  };
}

/* ───────── Home Guardian: a webcam that checks each face ───────── */
function buildHome() {
  const root = new Group(), OK = '#1fb574', BAD = '#ff4338', IDLE = '#c3cde2';
  box(4.9, .2, 1.25, .1, shell, root, 0, .1, .35); const rail = box(4.6, .05, .3, .02, blue, root, 0, .215, .55); rail.castShadow = false;
  // Webcam
  disc(.075, 1.5, joint, root, 0, .95, -.42); disc(.36, .08, joint, root, 0, .24, -.42);
  const cam = group(root, 0, 2.28, -.3), F = [.66, .5, .42, 3.2]; mesh(pebble(...F), shell, cam);
  const ring = mesh(new TorusGeometry(.34, .055, 20, 56), blue, cam, 0, 0, .37); ring.castShadow = false;
  const barrel = disc(.33, .16, dark, cam, 0, 0, .34); barrel.rotation.x = Math.PI / 2;
  const iris = group(cam, 0, 0, .43), pupil = mesh(new CircleGeometry(.15, 40), glow, iris); pupil.castShadow = false;
  const glint = mesh(new CircleGeometry(.045, 24), new MeshBasicMaterial({ color: '#ffffff' }), iris, .07, .07, .004); glint.castShadow = false;
  const led = new MeshStandardMaterial({ color: OK, emissive: OK, emissiveIntensity: 1 }); ball(.045, led, cam, .5, .26, .27).castShadow = false;
  const light = new MeshBasicMaterial({ color: '#8fd6ff', transparent: true, opacity: .2, depthWrite: false, side: 2 });
  // Faces on cards
  const PEOPLE = [['#f2c29b', '#3a2a22', '#1f4bff'], ['#c98d62', '#17181d', '#ffb21f'], null, ['#e8b088', '#6b4630', '#1fb6a6'], ['#a86f49', '#17181d', '#ff6b4a']], N = PEOPLE.length, GAP = 1.5;
  const cards = PEOPLE.map(who => {
    const g = group(root, 0, .92, .55), rim = matte(IDLE);
    slab(1.16, 1.36, .1, .17, rim, g, 0, 0, 0); slab(1, 1.2, .13, .11, who ? matte('#eef3ff') : matte('#565d70'), g, 0, 0, 0);
    // Shown on both sides: one for the webcam, one for the visitor
    for (const s of [0, Math.PI]) {
      const p = group(g, 0, 0, 0); p.rotation.y = s;
      const flat = (geo, mat, y, z) => { const m = mesh(geo, mat, p, 0, y, z); m.scale.z = .3; return m; };
      flat(pebble(.38, .25, .2, 2.6), who ? matte(who[2]) : joint, -.36, .08);
      flat(pebble(.23, .28, .25, 2.3), who ? matte(who[0]) : dark, .1, .1);
      if (who) { flat(pebble(.26, .16, .26, 2.6), matte(who[1]), .29, .1); for (const e of [-1, 1]) { const d = ball(.028, dark, p, e * .085, .1, .172); d.castShadow = false; }
        const smile = mesh(new TorusGeometry(.07, .014, 10, 24, Math.PI), dark, p, 0, .03, .165); smile.rotation.z = Math.PI; smile.castShadow = false; }
      else { flat(pebble(.3, .33, .22, 2.6), joint, .14, .06); for (const e of [-1, 1]) ball(.03, glow, p, e * .085, .11, .18).castShadow = false; }
    }
    const mark = group(g, .5, .6, .12), coin = disc(.19, .07, matte(who ? OK : BAD), mark, 0, 0, 0); coin.rotation.x = Math.PI / 2;
    if (who) tick(shell, mark, .2, .05); else { box(.055, .16, .04, .018, shell, mark, 0, .035, .045); ball(.032, shell, mark, 0, -.09, .045); }
    return { g, rim, mark, who };
  });
  const beam = mesh(new CylinderGeometry(.12, .5, 1, 40, 1, true).translate(0, -.5, 0), light, root, 0, 2.2, .1); beam.castShadow = beam.receiveShadow = false;
  beam.scale.y = 1.05; beam.rotation.x = -.42;
  // The text message
  const sms = group(root, 1.5, 2.5, .15);
  slab(1.62, .74, .1, .2, shell, sms, 0, 0, 0); const tail = mesh(new CylinderGeometry(.001, .13, .24, 3), shell, sms, -.5, -.43, 0); tail.rotation.x = Math.PI; tail.scale.z = .4;
  const text = screen(1.5, .62, .15, (c, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = BAD; c.beginPath(); c.arc(82, h / 2, 48, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.textAlign = 'center'; type(c, 72, 800); c.fillText('!', 82, h / 2 + 26);
    c.textAlign = 'left'; c.fillStyle = '#14151b'; type(c, 46, 800); c.fillText('Unknown face', 152, h / 2 - 8); c.fillStyle = '#5a6072'; type(c, 34, 500); c.fillText('Text message sent', 152, h / 2 + 42);
  }, sms, 0, 0, .056);
  let loaded = false; text.paint(); document.fonts?.load('800 40px "Red Hat Display"').then(() => { loaded = true; }).catch(() => {});

  const HOLD = 2.2, TURN = 3.2;
  return {
    root,
    update(dt, t, look) {
      if (loaded) { loaded = false; text.paint(); }
      const time = t + 1.1, step = Math.floor(time / TURN), k = time % TURN, slide = smoothstep(k, HOLD, TURN), known = k > .55 && k < HOLD + .15;
      cards.forEach((c, i) => {
        const off = (((i - step - slide + N / 2) % N) + N) % N - N / 2, near = off * off < .02;
        c.g.position.x = off * GAP; c.g.scale.setScalar(Math.max(.01, 1 - smoothstep(Math.abs(off), 1.05, 1.6)) * (1 - Math.min(1, Math.abs(off)) * .14)); c.g.visible = Math.abs(off) < 1.6;
        c.g.position.y = .24 + .69 * c.g.scale.y; c.g.rotation.y = -off * .22;
        const judged = near && known; c.rim.color.set(judged ? (c.who ? OK : BAD) : IDLE);
        c.mark.visible = judged; c.mark.scale.setScalar(pop(Math.min((k - .55) / .35, (HOLD + .15 - k) / .15)));
        if (near && !c.who && judged) c.g.position.x += Math.sin(t * 38) * .018 * Math.max(0, 1 - (k - .55) * 1.6);
      });
      const alarm = known && !PEOPLE[((step % N) + N) % N], tone = !known ? '#8fd6ff' : alarm ? BAD : OK;
      led.color.set(tone); led.emissive.set(tone); light.color.set(tone); light.opacity = k < HOLD + .15 ? .24 : .07;
      beam.scale.x = beam.scale.z = known ? 1 : .88 + Math.sin(t * 9) * .1;
      cam.rotation.x = .34 + clamp(look.y, -1, 1) * .06; cam.rotation.y = damp(cam.rotation.y, Math.sin(slide * Math.PI) * -.35 + look.x * .12, 8, dt);
      iris.scale.y = t % 4.1 < .13 ? .1 : 1;
      sms.visible = alarm && k > .8; sms.scale.setScalar(pop(Math.min((k - .8) / .4, (HOLD + .15 - k) / .2))); sms.position.y = 2.5 + Math.sin(t * 2.4) * .03;
    },
  };
}

/* ───────── Humanoid, after the real one: printed plates, a mask and a pipe stand ───────── */
function buildHumanoid() {
  const root = new Group(), cream = matte('#eadfc6'), pipe = matte('#e3cf9f'), black = matte('#22252e'), hole = matte('#2b2d35'), wire = matte('#e2662c'), red = matte('#d8392f');
  const rod = (from, to, r, mat, parent) => {
    const a = new Vector3(...from), b = new Vector3(...to), m = mesh(new CapsuleGeometry(r, a.distanceTo(b), 10, 20), mat, parent);
    m.position.copy(a).lerp(b, .5); m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.sub(a).normalize()); return m;
  };
  const cable = (pts, mat, parent, r = .012) => mesh(new TubeGeometry(new CatmullRomCurve3(pts.map(p => new Vector3(...p))), 40, r, 8), mat, parent);
  // Stand
  const feet = [[-.72, .06, .55], [.72, .06, .55], [.72, .06, -.5], [-.72, .06, -.5]];
  feet.forEach((f, i) => { rod(f, feet[(i + 1) % 4], .05, pipe, root); ball(.075, pipe, root, ...f); rod(f, [Math.sign(f[0]) * .2, 1.06, Math.sign(f[2]) * .1], .043, pipe, root); });
  const body = group(root, 0, 1.12, 0);
  // Waist and torso
  mesh(pebble(.4, .17, .24, 3), black, body, 0, .02, 0);
  box(.6, .3, .32, .05, cream, body, 0, .24, 0);
  mesh(pebble(.56, .42, .29, 4), cream, body, 0, .74, 0);
  for (const s of [-1, 1]) {
    const plate = mesh(pebble(.235, .27, .1, 3.6), shell, body, s * .3, .79, .235); plate.rotation.y = s * .16;
    disc(.045, .1, joint, body, s * .19, .3, .16).rotation.x = Math.PI / 2;
  }
  box(.13, .72, .05, .02, cream, body, 0, .72, .285);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) box(.022, .036, .02, .004, hole, body, s * .036, .46 + i * .105, .308);
  box(.12, .16, .03, .01, hole, body, 0, .24, .16);
  cable([[-.18, 1.12, .1], [-.34, 1.24, .22], [-.08, 1.3, .27], [.16, 1.2, .24], [.34, 1.1, .1]], black, body);
  cable([[.02, 1.14, .14], [.2, 1.42, .16], [.3, 1.22, .18], [.22, 1.08, .16]], black, body);
  // Head
  disc(.055, .4, joint, body, 0, 1.26, 0);
  const head = group(body, 0, 1.44, .02), F = [.265, .37, .27, 2.35], skull = group(head, 0, .32, 0);
  mesh(pebble(...F), shell, skull);
  const eyes = [-1, 1].map(s => {
    onFace(F, s * .1, .03, .062, .032, .004, dark, skull, 2).rotation.z = s * .12;
    return onFace(F, s * .1, .03, .016, .016, .014, glow, skull, 2);
  });
  for (const [y, w] of [[.135, .2], [-.075, .19], [-.215, .15]]) onFace(F, 0, y, w, .0035, .003, hole, skull);
  onFace(F, 0, .23, .003, .09, .003, hole, skull);
  const nose = mesh(pebble(.034, .075, .05, 2.2), shell, skull, 0, -.02, .262); nose.rotation.x = -.16;
  onFace(F, 0, -.145, .062, .016, .012, matte('#d9d5cf'), skull, 2);
  for (const s of [-1, 1]) for (const y of [.18, -.05, -.12]) onFace(F, s * .175, y, .009, .009, .003, hole, skull, 2);
  // Arms: black motor housing above, white forearm and jointed hand below
  const arms = [-1, 1].map(s => {
    const shoulder = group(body, s * .62, .98, 0);
    mesh(pebble(.17, .16, .17, 2.6), black, shoulder); mesh(pebble(.13, .06, .14, 3), s < 0 ? black : cream, shoulder, s * .03, .12, 0);
    box(.2, .42, .22, .05, black, shoulder, s * .03, -.3, 0);
    disc(.062, .2, s < 0 ? blue : red, shoulder, s * .03, -.32, .07);
    cable([[s * .1, -.08, -.08], [s * .24, -.24, -.02], [s * .2, -.46, .02], [s * .05, -.56, .06]], wire, shoulder);
    cable([[s * -.1, -.05, -.06], [s * -.2, -.3, -.02], [s * -.12, -.5, .04]], wire, shoulder);
    const elbow = group(shoulder, s * .03, -.6, 0);
    disc(.07, .2, joint, elbow).rotation.z = Math.PI / 2; box(.3, .03, .04, .01, black, elbow, 0, -.06, .06);
    mesh(new LatheGeometry(new CatmullRomCurve3([[.07, 0], [.13, -.1], [.145, -.24], [.11, -.42], [.075, -.54]].map(p => new Vector3(p[0], p[1], 0))).getPoints(30).reverse().map(p => new Vector2(p.x, p.y)), 40), shell, elbow, 0, -.04, 0);
    const hand = group(elbow, 0, -.6, 0);
    disc(.07, .06, black, hand); box(.19, .2, .07, .03, shell, hand, 0, -.13, 0);
    const fingers = [-.075, -.025, .025, .075].map((x, i) => {
      const base = group(hand, x, -.23, 0), l = [.075, .095, .09, .07][i]; base.rotation.z = x * 1.8;
      ball(.024, joint, base); pill(.021, l, shell, base, 0, -.065, 0);
      const tip = group(base, 0, -.07 - l * .75, 0); ball(.021, joint, tip); pill(.018, l * .7, shell, tip, 0, -.05, 0);
      return { base, tip, i };
    });
    const thumb = group(hand, -s * .1, -.09, .01); thumb.rotation.z = -s * .9; ball(.026, joint, thumb); pill(.023, .1, shell, thumb, 0, -.08, 0);
    return { s, shoulder, elbow, hand, fingers };
  });
  return {
    root,
    update(dt, t, look) {
      head.rotation.y = damp(head.rotation.y, clamp(look.x, -1, 1) * .6 + Math.sin(t * .5) * .12, 4, dt);
      head.rotation.x = damp(head.rotation.x, clamp(look.y, -1, 1) * .25, 4, dt);
      body.rotation.y = Math.sin(t * .4) * .05;
      const shut = t % 4.3 < .13 ? .1 : 1; for (const e of eyes) e.scale.y = shut;
      for (const { s, shoulder, elbow, hand, fingers } of arms) {
        const k = .5 + .5 * Math.sin(t * .8 + (s > 0 ? 0 : 2.2)), e = k * k * (3 - 2 * k);
        shoulder.rotation.set(lerp(-.1, -.5, e), 0, s * lerp(.22, .62, e));
        elbow.rotation.set(lerp(-.25, -1, e), 0, s * lerp(.02, .3, e));
        hand.rotation.set(0, s * lerp(-.3, -1.1, e), 0);
        for (const { base, tip, i } of fingers) { const c = .12 + Math.max(0, Math.sin(t * 1.6 + i * .45 + s)) * .55; base.rotation.x = -c; tip.rotation.x = -c * 1.1; }
      }
    },
  };
}

/* ───────── Background: robot parts adrift behind the page ───────── */
const round = { bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 4, curveSegments: 28 };
function gearShape(teeth, r, tooth, bore) {
  const s = new Shape(), step = Math.PI * 2 / teeth;
  for (let i = 0; i < teeth; i++) [[0, r], [.28, r], [.38, r + tooth], [.72, r + tooth], [.82, r]].forEach(([k, d], j) => {
    const a = (i + k) * step; s[i || j ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d);
  });
  const hole = (x, y, q) => { const p = new Path(); p.absarc(x, y, q, 0, Math.PI * 2, true); s.holes.push(p); };
  hole(0, 0, bore); if (r > .8) for (let i = 0; i < 5; i++) hole(Math.cos(i * 1.2566) * r * .6, Math.sin(i * 1.2566) * r * .6, r * .15);
  return s;
}
const PARTS = {
  gear: (g, a, b) => { mesh(new ExtrudeGeometry(gearShape(14, .86, .2, .22), { ...round, depth: .22 }).center(), a, g); },
  cog: (g, a, b) => { mesh(new ExtrudeGeometry(gearShape(9, .56, .18, .2), { ...round, depth: .26 }).center(), b, g); },
  nut: (g, a, b) => {
    const s = new Shape(); for (let i = 0; i < 6; i++) s[i ? 'lineTo' : 'moveTo'](Math.cos(i * Math.PI / 3) * .56, Math.sin(i * Math.PI / 3) * .56);
    const p = new Path(); p.absarc(0, 0, .28, 0, Math.PI * 2, true); s.holes.push(p);
    mesh(new ExtrudeGeometry(s, { ...round, depth: .3 }).center(), a, g);
  },
  bolt: (g, a, b) => {
    const s = new Shape(); for (let i = 0; i < 6; i++) s[i ? 'lineTo' : 'moveTo'](Math.cos(i * Math.PI / 3) * .4, Math.sin(i * Math.PI / 3) * .4);
    mesh(new ExtrudeGeometry(s, { ...round, depth: .2 }).center(), a, g, 0, .62, 0).rotation.x = Math.PI / 2;
    disc(.2, 1.1, a, g, 0, 0, 0); for (let i = 0; i < 7; i++) mesh(new TorusGeometry(.2, .034, 10, 32), a, g, 0, -.5 + i * .11, 0).rotation.x = Math.PI / 2 + .07;
  },
  joint: (g, a, b) => { ball(.4, b, g); mesh(new TorusGeometry(.52, .09, 18, 56), a, g).rotation.x = 1.2; pill(.16, .6, a, g, 0, -.72, 0); },
  key: (g, a, b) => { box(1, .34, 1, .13, a, g); box(.8, .16, .8, .07, a, g, 0, .19, 0); mesh(new TorusGeometry(.15, .035, 12, 32), b, g, 0, .275, 0).rotation.x = Math.PI / 2; },
  spring: (g, a, b) => {
    const pts = []; for (let i = 0; i <= 120; i++) { const t = i / 120 * Math.PI * 11; pts.push(new Vector3(Math.cos(t) * .3, i / 120 * 1.4 - .7, Math.sin(t) * .3)); }
    mesh(new TubeGeometry(new CatmullRomCurve3(pts), 260, .055, 10), a, g);
  },
};
// kind, side of the page (-1 left to 1 right), place down the page (0 to 1), depth (0 near, 1 far), size
const DRIFT = [
  ['gear', -1.02, .06, .1, 1.25], ['bolt', 1, .02, .25, .95], ['joint', .3, .1, .9, .8], ['key', -.42, .2, .8, .8], ['cog', 1.05, .24, .05, 1.2],
  ['spring', -.98, .3, .35, 1], ['nut', .5, .33, .85, .85], ['key', 1, .43, .3, 1.05], ['gear', -.2, .46, 1, .9], ['nut', -1.05, .5, .12, 1.1],
  ['joint', .96, .6, .15, 1.05], ['bolt', -.55, .63, .85, .8], ['cog', -1, .7, .3, 1.1], ['spring', .42, .73, .95, .8], ['gear', 1.06, .8, .2, 1.3],
  ['key', -.98, .87, .2, 1.05], ['cog', .1, .9, .9, .8], ['nut', .94, .95, .4, .9],
];
function buildParts() {
  const root = new Group(), plain = new MeshStandardMaterial({ roughness: .42, metalness: .08 }), tint = new MeshStandardMaterial({ roughness: .38, metalness: .05 });
  const items = DRIFT.map(([kind, side, down, depth, size], i) => {
    const g = group(root); PARTS[kind](g, plain, tint); g.scale.setScalar(size);
    g.traverse(o => { o.castShadow = o.receiveShadow = false; });
    g.rotation.set(i * 1.7, i * 2.3, i * .9);
    return { g, size, side, down, depth, turn: .05 + (i % 5) * .022, dir: i % 2 ? 1 : -1 };
  });
  let last = scrollY, spin = 0, shown = scrollY;
  return {
    root, plain, tint, items, half: 8,
    update(dt, t, look) {
      spin = damp(spin, clamp((scrollY - last) / 60, -4, 4), 4, dt); last = scrollY;
      shown = dt > .01 ? damp(shown, scrollY, 9, dt) : scrollY;
      for (const { g, side, down, depth, turn, dir } of items) {
        const z = -depth * 9, reach = (16 - z) / 16, span = 15 * reach;      // farther parts travel less, so the page gains depth
        const y = ((down * span - shown * .0062 / reach) % span + span) % span;
        g.position.set(side * this.half * reach * 1.01 - look.x * (.5 - depth * .3), span / 2 - (span - y) + Math.sin(t * .35 + down * 20) * .16 + look.y * (.35 - depth * .2), z);
        g.position.y *= -1;
        g.rotation.x += dt * turn * dir * (1 + Math.abs(spin) * 3); g.rotation.y += dt * (turn * 1.3 + spin * .35) * dir;
      }
    },
  };
}
class Backdrop {
  constructor(name, canvas, env) {
    Object.assign(this, { name, canvas, back: true, ctx: canvas.getContext('2d'), look: { x: 0, y: 0 }, soft: { x: 0, y: 0 }, seen: false, time: 0 });
    this.scene = new Scene(); this.scene.environment = env; this.scene.fog = new Fog('#fff', 13, 30);
    this.model = buildParts(); this.scene.add(this.model.root);
    this.key = new DirectionalLight('#ffffff', 1.6); this.key.position.set(-4, 7, 6); this.scene.add(this.key);
    this.camera = new PerspectiveCamera(42, 1, .1, 60); this.camera.position.z = 16;
  }
  frame(aspect) { this.camera.aspect = aspect; this.camera.updateProjectionMatrix(); this.model.half = Math.tan(MathUtils.degToRad(21)) * 16 * aspect; for (const { g, size } of this.model.items) g.scale.setScalar(size * clamp(aspect / 1.4, .5, 1)); }
  night(on) {
    this.model.plain.color.set(on ? '#4a5268' : '#dbe3ef'); this.model.tint.color.set(on ? '#3f57b4' : '#9db0ea');
    this.scene.fog.color.set(on ? '#101116' : '#e8edf5'); this.scene.environmentIntensity = on ? .35 : .62; this.key.intensity = 1.5;
  }
  enter() {}
  step(dt) {
    this.time += dt;
    this.soft.x = damp(this.soft.x, clamp(this.look.x, -1, 1), 2.5, dt); this.soft.y = damp(this.soft.y, clamp(this.look.y, -1, 1), 2.5, dt);
    this.model.update(dt, this.time, this.soft);
  }
}

/* ───────── Stage: lights, floor and camera for one model ───────── */
const SETUPS = {
  hero: { build: buildRobot, eye: [0, 1.62, 7.2], aim: [.1, 1.56, 0], fit: [3.1, 3.75], turn: -.2 },
  peek: { build: buildRobot, eye: [0, 2.2, 6], aim: [0, 2.05, 0], fit: [2.4, 2.02], turn: 0 },
  dog: { build: buildDog, eye: [3.1, 1.75, 5], aim: [0, .72, .05], fit: [2.9, 2.1], turn: .1, spin: true },
  traffic: { build: buildTraffic, eye: [-3.4, 5.4, 6], aim: [0, .62, 0], fit: [5.6, 4.7], turn: 0, spin: true },
  calendar: { build: buildCalendar, eye: [-1.5, 2.6, 6.8], aim: [0, 1.52, 0], fit: [4.1, 3.9], turn: 0, spin: true },
  home: { build: buildHome, eye: [-1.3, 2.7, 6.8], aim: [0, 1.45, 0], fit: [5, 3.5], turn: 0, spin: true },
  humanoid: { build: buildHumanoid, eye: [1.1, 2.1, 7], aim: [0, 1.52, 0], fit: [3.5, 3.45], turn: 0, spin: true },
  welcome: { build: buildRobot, eye: [0, 2.14, 7], aim: [.12, 1.81, 0], fit: [2.9, 3.88], turn: 0 },
};

class Stage {
  constructor(name, canvas, env) {
    Object.assign(this, { name, canvas, setup: SETUPS[name], ctx: canvas.getContext('2d'), look: { x: 0, y: 0 }, drag: 0, spun: 0, seen: false, time: 0 });
    this.scene = new Scene(); this.scene.environment = env;
    this.model = this.setup.build(); this.pivot = group(this.scene); this.pivot.rotation.y = this.setup.turn; this.pivot.add(this.model.root);
    this.key = new DirectionalLight('#fff6ec', 2.1); this.key.position.set(-1.9, 7.4, 3.6); this.key.castShadow = true;
    const s = this.key.shadow; s.mapSize.set(1024, 1024); s.radius = 7; s.bias = -.0004; s.normalBias = .025;
    Object.assign(s.camera, { left: -3, right: 3, top: 3.6, bottom: -2.4, near: 1, far: 16 });
    this.rim = new DirectionalLight('#9db7ff', 1.1); this.rim.position.set(4, 3, -4);
    this.fill = new AmbientLight('#ffffff', .35);
    this.floor = new Mesh(new PlaneGeometry(30, 30), new ShadowMaterial({ opacity: .2, color: '#0b1440' })); this.floor.rotation.x = -Math.PI / 2; this.floor.receiveShadow = true;
    this.scene.add(this.key, this.rim, this.fill, this.floor);
    this.camera = new PerspectiveCamera(26, 1, .1, 60);
  }
  frame(aspect) {
    const { eye, aim, fit } = this.setup, dir = new Vector3(...eye).sub(new Vector3(...aim)).normalize();
    const half = Math.tan(MathUtils.degToRad(this.camera.fov / 2));
    const dist = Math.max(fit[1] / 2 / half, fit[0] / 2 / half / aspect) + .8;
    this.camera.aspect = aspect; this.camera.position.set(...aim).addScaledVector(dir, dist);
    this.camera.lookAt(...aim); this.camera.updateProjectionMatrix();
  }
  night(on) {
    this.scene.environmentIntensity = on ? .38 : .72; this.key.intensity = on ? 1.7 : 2.1; this.rim.intensity = on ? 3 : 1.1; this.fill.intensity = on ? .12 : .35;
    this.floor.material.opacity = on ? .5 : .2;
  }
  // Turns the model onto the stage when its project is picked
  enter() { this.drag = 0; this.spun = -3.6; this.size = .55; }
  step(dt) {
    this.time += dt;
    if (this.size < 1) this.pivot.scale.setScalar(this.size = Math.min(1, damp(this.size, 1.02, 7, dt)));
    if (this.setup.spin) this.pivot.rotation.y = this.setup.turn + Math.sin(this.time * .35) * .28 + (this.spun = damp(this.spun, this.drag, 8, dt));
    this.model.update(dt, this.time, this.look);
  }
}

/* One WebGL context draws every stage, then copies the picture into that stage's own canvas.
   Only canvases on screen are drawn. */
export function start({ canvases, still = false, night = false }) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(new Color(0), 0);
  const pm = new PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
  const stages = {};
  let bw = 0, bh = 0, last = 0, lost = false, slow = 0, quality = 1;

  function draw(stage) {
    const { canvas, ctx } = stage;
    // The background covers the whole window and sits out of focus, so it needs fewer pixels
    const dpr = Math.min(window.devicePixelRatio || 1, stage.back ? (innerWidth < 800 ? 1.5 : 1) : 2) * quality, w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; stage.frame(w / h); }
    if (w > bw || h > bh) { bw = Math.max(bw, w); bh = Math.max(bh, h); renderer.setSize(bw, bh, false); }
    renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true);
    renderer.render(stage.scene, stage.camera);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(renderer.domElement, 0, bh - h, w, h, 0, 0, w, h);
    canvas.classList.add('ready');
  }
  const seen = new IntersectionObserver(es => es.forEach(e => {
    const s = stages[e.target.dataset.scene]; s.seen = e.isIntersecting;
    if (still && s.seen) draw(s);
  }), { rootMargin: '80px' });
  for (const canvas of canvases) {
    const s = stages[canvas.dataset.scene] = new (canvas.dataset.scene === 'parts' ? Backdrop : Stage)(canvas.dataset.scene, canvas, env);
    s.night(night); s.step(.001);
    seen.observe(canvas);
  }
  const resize = new ResizeObserver(es => { if (still) es.forEach(e => draw(stages[e.target.dataset.scene])); });
  canvases.forEach(c => resize.observe(c));

  function tick(now) {
    const gap = (now - last) / 1000 || 0, dt = Math.min(.05, gap); last = now;
    // If the device keeps missing frames, draw fewer pixels (long gaps are a hidden tab, not a slow one)
    if (gap > .024 && gap < .2) { if (++slow > 45 && quality > .55) { quality *= .75; slow = 0; } } else if (gap < .02) slow = Math.max(0, slow - 1);
    if (!still && !lost) for (const k in stages) if (stages[k].seen) { stages[k].step(dt); draw(stages[k]); }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  renderer.domElement.addEventListener('webglcontextrestored', () => { lost = false; });

  return {
    stages,
    setNight(on) { for (const k in stages) { stages[k].night(on); if (still) draw(stages[k]); } },
    setStill(on) { still = on; },
    snapshot(name, dt = 0) { stages[name].step(dt); draw(stages[name]); return stages[name].canvas; },
  };
}
