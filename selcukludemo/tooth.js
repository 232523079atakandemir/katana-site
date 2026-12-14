import * as THREE from './three.module.min.js';
import { RoomEnvironment } from './RoomEnvironment.js';

const card = document.querySelector('.hc');
const host = document.getElementById('tooth');
const hero = document.querySelector('.hero');
const words = [...document.querySelectorAll('#words span')];
const wl = document.getElementById('wl');
const chipTx = document.getElementById('chipTx');
const chipIc = document.getElementById('chipIc');
const red = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) { document.documentElement.classList.add('nogl'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.outputColorSpace = THREE.SRGBColorSpace;
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.02).texture;
scene.environmentIntensity = 0.9;
const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);

const key = new THREE.DirectionalLight(0xfff6ec, 2.4); key.position.set(2.5, 4, 5); scene.add(key);
const fill = new THREE.DirectionalLight(0xdfe9ff, 0.9); fill.position.set(-5, 1, 2); scene.add(fill);
const rim = new THREE.DirectionalLight(0xffffff, 1.6); rim.position.set(-2, 3, -5); scene.add(rim);

// ---------- procedural noise textures ----------
function noiseCanvas(size, scale, contrast) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'); const img = x.createImageData(size, size);
  const grid = (n) => { const g = []; for (let i = 0; i < n * n; i++) g.push(Math.random()); return g; };
  const octs = [[8, 0.5], [24, 0.3], [64, 0.2]].map(([n, w]) => ({ n, w, g: grid(n) }));
  const sm = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < size; y++) for (let xx = 0; xx < size; xx++) {
    let v = 0;
    for (const o of octs) {
      const fx = xx / size * o.n, fy = y / size * o.n;
      const x0 = Math.floor(fx) % o.n, y0 = Math.floor(fy) % o.n, x1 = (x0 + 1) % o.n, y1 = (y0 + 1) % o.n;
      const tx = sm(fx - Math.floor(fx)), ty = sm(fy - Math.floor(fy));
      const a = o.g[y0 * o.n + x0], b = o.g[y0 * o.n + x1], cc = o.g[y1 * o.n + x0], d = o.g[y1 * o.n + x1];
      v += o.w * ((a * (1 - tx) + b * tx) * (1 - ty) + (cc * (1 - tx) + d * tx) * ty);
    }
    const k = Math.max(0, Math.min(255, 128 + (v - 0.5) * 255 * contrast));
    const i = (y * size + xx) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = k; img.data[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const bump = noiseCanvas(256, 1, 1.4); bump.repeat.set(3, 2);
const bumpR = noiseCanvas(256, 1, 2.0); bumpR.repeat.set(1, 3);

// ---------- crown: rounded-box molar ----------
const g2 = (x, y, s) => Math.exp(-(x * x + y * y) / (2 * s * s));
const crownGeo = new THREE.SphereGeometry(1, 180, 140);
{
  const p = crownGeo.attributes.position, v = new THREE.Vector3();
  const P = 3.2;
  const cusps = [[0.38, 0.32, 1.0], [-0.36, 0.34, 0.92], [0.36, -0.34, 0.95], [-0.34, -0.32, 0.85]];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const ax = Math.abs(v.x), ay = Math.abs(v.y), az = Math.abs(v.z);
    const r = 1 / Math.pow(Math.pow(ax, P) + Math.pow(ay, P) + Math.pow(az, P), 1 / P);
    let x = v.x * r * 0.98, y = v.y * r * 0.62, z = v.z * r * 0.88;
    // bulge of the crown (height of contour) slightly above middle
    const hc = 1 + 0.06 * Math.exp(-Math.pow((y - 0.08) / 0.22, 2));
    x *= hc; z *= hc;
    if (y > 0.25) {
      const t = (y - 0.25) / 0.37;
      let h = 0;
      for (const [cx, cz, w] of cusps) h += 0.13 * w * g2(x - cx, z - cz, 0.2);
      // central mesio-distal groove and buccolingual groove
      h -= 0.085 * g2(0, z, 0.045) * (1 - Math.min(1, Math.abs(x) / 0.85));
      h -= 0.06 * g2(x, 0, 0.04) * (1 - Math.min(1, Math.abs(z) / 0.8));
      // central pit
      h -= 0.05 * g2(x, z, 0.08);
      y += h * Math.pow(Math.min(1, t * 1.6), 1.2) - 0.04 * t;
    }
    if (y < 0) {
      const t = Math.min(1, -y / 0.62);
      const k = 1 - 0.42 * Math.pow(t, 1.0);
      x *= k; z *= k;
    }
    p.setXYZ(i, x, y, z);
  }
  crownGeo.computeVertexNormals();
}

// ---------- root trunk + roots ----------
function lathe(profile, seg = 96) { return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg); }
const trunkGeo = lathe([[0.0, -1.3], [0.2, -1.3], [0.42, -1.18], [0.56, -0.98], [0.61, -0.74], [0.6, -0.46], [0.56, -0.28], [0.0, -0.22]]);
trunkGeo.scale(1.1, 1, 0.98);

function rootGeo(len, r0, bend, twist) {
  const N = 40, pts = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    pts.push(new THREE.Vector3(bend[0] * t * t + twist * Math.sin(t * Math.PI) * 0.05, -t * len, bend[1] * t * t));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const segs = 80, radial = 48;
  const geo = new THREE.TubeGeometry(curve, segs, 1, radial, false);
  const p = geo.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let s = 0; s <= segs; s++) {
    const t = s / segs;
    curve.getPointAt(t, c);
    let r = r0 * Math.pow(Math.max(0, 1 - Math.pow(t, 1.7)), 0.62);
    r = Math.max(r, 0.0) + 0.012;
    if (t > 0.92) r *= Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.92) / 0.08, 2))) * 0.9 + 0.1;
    for (let j = 0; j <= radial; j++) {
      const idx = s * (radial + 1) + j;
      if (idx >= p.count) continue;
      v.fromBufferAttribute(p, idx).sub(c).normalize().multiplyScalar(r);
      v.x *= 1.22; v.z *= 0.88;
      p.setXYZ(idx, c.x + v.x, c.y + v.y, c.z + v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

const enamel = new THREE.MeshPhysicalMaterial({
  color: 0xf1ece2, roughness: 0.24, metalness: 0,
  clearcoat: 0.7, clearcoatRoughness: 0.14,
  transmission: 0.14, thickness: 0.8, ior: 1.62,
  attenuationColor: new THREE.Color(0xe9d7b4), attenuationDistance: 2.2,
  specularIntensity: 0.9, bumpMap: bump, bumpScale: 0.35,
});
const dentin = new THREE.MeshPhysicalMaterial({
  color: 0xe6d8bf, roughness: 0.58, metalness: 0,
  clearcoat: 0.25, clearcoatRoughness: 0.4,
  specularIntensity: 0.5, bumpMap: bumpR, bumpScale: 0.12,
});

const tooth = new THREE.Group();
const crown = new THREE.Mesh(crownGeo, enamel); tooth.add(crown);
const trunkMat = dentin.clone(); trunkMat.bumpMap = null;
const trunk = new THREE.Mesh(trunkGeo, trunkMat); tooth.add(trunk);
for (const [x, z, len, r, bx, bz, tw] of [
  [0.3, 0.2, 1.7, 0.3, 0.16, 0.06, 1],
  [-0.31, 0.2, 1.62, 0.28, -0.14, 0.08, -1],
  [0.0, -0.24, 1.8, 0.33, 0.02, -0.2, 0.5]]) {
  const m = new THREE.Mesh(rootGeo(len, r, [bx, bz], tw), dentin);
  m.position.set(x, -0.62, z); tooth.add(m);
}

// center the tooth around the origin
const box = new THREE.Box3().setFromObject(tooth);
const ctr = box.getCenter(new THREE.Vector3());
tooth.children.forEach(m => m.position.sub(ctr));
const pivot = new THREE.Group(); pivot.add(tooth); scene.add(pivot);
const toothH = box.getSize(new THREE.Vector3()).y;

// ---------- plaque overlay (subtle biofilm near the cervical third and grooves) ----------
function plaqueTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const x = c.getContext('2d');
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 380; i++) {
    const u = rnd() * 1024;
    const band = rnd() < 0.7 ? 0.56 + rnd() * 0.14 : 0.05 + rnd() * 0.22;
    const v = band * 512, r = 5 + rnd() * 26;
    const gr = x.createRadialGradient(u, v, 0, u, v, r);
    const col = rnd() < 0.5 ? '205,178,120' : '183,150,98';
    const a = 0.1 + rnd() * 0.25;
    gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
    x.fillStyle = gr; x.beginPath(); x.arc(u, v, r, 0, Math.PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  return t;
}
const plaqueMat = new THREE.MeshStandardMaterial({ map: plaqueTexture(), transparent: true, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
const plaque = new THREE.Mesh(crownGeo, plaqueMat); plaque.scale.setScalar(1.004); crown.add(plaque);

// ---------- sizing: keep the whole tooth centred in the card ----------
function size() {
  const r = host.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / r.height;
  const narrow = r.width < 700;
  // fit tooth height to a fraction of the canvas height
  const frac = narrow ? 0.74 : 0.5;
  const dist = (toothH / frac) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  camera.position.set(0, 0, dist);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
}
size(); addEventListener('resize', size);

// ---------- scroll progress ----------
let prog = red ? 1 : 0, target = prog;
function readScroll() {
  if (red) return;
  const r = hero.getBoundingClientRect();
  const span = hero.offsetHeight - innerHeight;
  target = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
}
addEventListener('scroll', readScroll, { passive: true }); readScroll();

let stage = -1;
function setStage(p) {
  const s = p < 0.3 ? 0 : p < 0.86 ? 1 : 2;
  if (s !== stage) {
    stage = s;
    words.forEach((w, i) => w.classList.toggle('on', i === s));
    wl.textContent = words[s].textContent;
    wl.classList.toggle('acc', s === 2);
    chipIc.className = s === 2 ? 'ok' : 'spin';
  }
  chipTx.textContent = s === 0 ? 'Plak tespit edildi' : s === 1 ? `Temizleniyor  ${Math.round((p - 0.3) / 0.56 * 100)}%` : 'Temiz ve parlak';
}

const clock = new THREE.Clock();
let visible = true;
new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(card);
function frame() {
  requestAnimationFrame(frame);
  if (!visible) return;
  const t = clock.getElapsedTime();
  if (!red && innerWidth < 1000) target = Math.min(1, Math.max(0, (t - 0.8) / 5));
  prog += (target - prog) * 0.07;
  const clean = Math.min(1, Math.max(0, (prog - 0.18) / 0.62));
  plaqueMat.opacity = 1 - clean;
  enamel.roughness = 0.34 - 0.14 * clean;
  enamel.clearcoatRoughness = 0.24 - 0.12 * clean;
  pivot.rotation.y = (red ? 0.5 : t * 0.16) + prog * Math.PI * 1.2;
  pivot.rotation.x = 0.16;
  pivot.rotation.z = -0.06;
  pivot.position.y = red ? 0 : Math.sin(t * 0.7) * 0.03;
  setStage(prog);
  renderer.render(scene, camera);
}
frame();
document.documentElement.classList.add('gl');
