import * as THREE from './three.module.min.js';
import { RoomEnvironment } from './RoomEnvironment.js';

const card = document.querySelector('.hc');
const host = document.getElementById('tooth');
const hero = document.querySelector('.hero');
const words = [...document.querySelectorAll('#words span')];
const wl = document.getElementById('wl');
const chipTx = document.getElementById('chipTx');
const chipIc = document.getElementById('chipIc');
const sparks = document.getElementById('sparks');
const red = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) { document.documentElement.classList.add('nogl'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 0.25, 9.2);

const key = new THREE.DirectionalLight(0xfff4ee, 2.2); key.position.set(3, 5, 4); scene.add(key);
const rim = new THREE.DirectionalLight(0xd9c8ff, 1.4); rim.position.set(-4, 1, -3); scene.add(rim);
scene.add(new THREE.HemisphereLight(0xffffff, 0xe8d9dc, 0.6));

// ---------- geometry: crown ----------
const g = (x, y, s) => Math.exp(-(x * x + y * y) / (2 * s * s));
const crownGeo = new THREE.SphereGeometry(1, 160, 120);
{
  const p = crownGeo.attributes.position, v = new THREE.Vector3();
  const cusps = [[0.42, 0.38], [-0.42, 0.38], [0.42, -0.38], [-0.42, -0.38]];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let { x, y, z } = v;
    x *= 1.12; z *= 1.0; y *= 0.82;
    if (y > 0) {
      const top = y / 0.82;
      let h = 0;
      for (const [cx, cz] of cusps) h += 0.26 * g(x - cx, z - cz, 0.24);
      h -= 0.13 * g(x, 0, 0.08) * (1 - Math.min(1, Math.abs(z) / 0.9));
      h -= 0.10 * g(z, 0, 0.07) * (1 - Math.min(1, Math.abs(x) / 1.0));
      y = y * 0.78 + h * Math.pow(top, 1.4) + 0.06;
    } else {
      const t = Math.min(1, -y / 0.82);
      const k = 1 - 0.22 * Math.pow(t, 1.6);
      x *= k; z *= k; y *= 1.05;
    }
    x += 0.025 * Math.sin(z * 6 + y * 3); z += 0.02 * Math.sin(x * 5);
    p.setXYZ(i, x, y, z);
  }
  crownGeo.computeVertexNormals();
}

// ---------- geometry: roots ----------
function rootGeo(len, r0, bendX, bendZ) {
  const pts = [], N = 22;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    pts.push(new THREE.Vector3(bendX * t * t, -t * len, bendZ * t * t));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 64, 1, 40, false);
  const p = geo.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  const segs = 65, radial = 41;
  for (let s = 0; s < segs; s++) {
    const t = s / (segs - 1);
    curve.getPointAt(t, c);
    const r = r0 * (1 - 0.8 * Math.pow(t, 1.6)) + 0.02;
    for (let j = 0; j < radial; j++) {
      const idx = s * radial + j;
      v.fromBufferAttribute(p, idx).sub(c);
      v.normalize().multiplyScalar(r);
      v.x *= 1.15;
      p.setXYZ(idx, c.x + v.x, c.y + v.y, c.z + v.z);
    }
  }
  geo.computeVertexNormals();
  const cap = new THREE.SphereGeometry(1, 24, 16);
  return [geo, cap, curve];
}

const enamel = new THREE.MeshPhysicalMaterial({ color: 0xf6f1e8, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.18, sheen: 0.6, sheenColor: new THREE.Color(0xd8ccff), sheenRoughness: 0.5 });
const dentin = new THREE.MeshPhysicalMaterial({ color: 0xefe7da, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3, sheen: 0.4, sheenColor: new THREE.Color(0xd8ccff) });

const tooth = new THREE.Group();
const crown = new THREE.Mesh(crownGeo, enamel);
tooth.add(crown);
for (const [x, z, len, r, bx, bz] of [[0.46, 0.3, 1.55, 0.4, 0.26, 0.1], [-0.46, 0.3, 1.5, 0.38, -0.28, 0.08], [0.02, -0.38, 1.65, 0.44, 0.04, -0.24]]) {
  const [geo, cap, curve] = rootGeo(len, r, bx, bz);
  const m = new THREE.Mesh(geo, dentin); m.position.set(x, -0.2, z); tooth.add(m);
  const end = curve.getPointAt(1); const tip = new THREE.Mesh(cap, dentin);
  tip.scale.setScalar(0.085); tip.position.set(x + end.x, -0.2 + end.y, z + end.z); tooth.add(tip);
}
tooth.position.y = 0.55;
tooth.scale.setScalar(0.86);
scene.add(tooth);

// ---------- plaque overlay ----------
function plaqueTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const x = c.getContext('2d');
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 300; i++) {
    const u = rnd() * 1024;
    const band = rnd() < 0.75 ? 0.5 + rnd() * 0.2 : 0.18 + rnd() * 0.3;
    const v = band * 512;
    const r = 6 + rnd() * 34;
    const gr = x.createRadialGradient(u, v, 0, u, v, r);
    const hue = rnd() < 0.5 ? '196,160,90' : '168,128,72';
    const a = 0.12 + rnd() * 0.3;
    gr.addColorStop(0, `rgba(${hue},${a})`); gr.addColorStop(1, `rgba(${hue},0)`);
    x.fillStyle = gr; x.beginPath(); x.arc(u, v, r, 0, Math.PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  return t;
}
const plaqueMat = new THREE.MeshStandardMaterial({ map: plaqueTexture(), transparent: true, roughness: 0.95, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
const plaque = new THREE.Mesh(crownGeo, plaqueMat);
plaque.scale.setScalar(1.006);
crown.add(plaque);

// ---------- sizing ----------
function size() {
  const r = host.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / r.height;
  const narrow = r.width < 700;
  camera.position.z = narrow ? 8.2 : 9.2;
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
    sparks.classList.toggle('on', s === 2);
    chipIc.className = s === 2 ? 'ok' : 'spin';
  }
  chipTx.textContent = s === 0 ? 'Plak tespit edildi' : s === 1 ? `Temizleniyor  ${Math.round((p - 0.3) / 0.56 * 100)}%` : 'Pırıl pırıl';
}

const clock = new THREE.Clock();
let visible = true;
new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(card);
function frame() {
  requestAnimationFrame(frame);
  if (!visible) return;
  const t = clock.getElapsedTime();
  if (!red && innerWidth < 1000) target = Math.min(1, Math.max(0, (t - 0.8) / 5));
  prog += (target - prog) * 0.08;
  const clean = Math.min(1, Math.max(0, (prog - 0.18) / 0.62));
  plaqueMat.opacity = 1 - clean;
  enamel.roughness = 0.42 - 0.22 * clean;
  enamel.clearcoatRoughness = 0.28 - 0.18 * clean;
  tooth.rotation.y = (red ? 0.6 : t * 0.22) + prog * Math.PI * 1.4;
  tooth.rotation.x = 0.28 + Math.sin(t * 0.6) * 0.04;
  tooth.rotation.z = -0.12;
  tooth.position.y = 0.78 + (red ? 0 : Math.sin(t * 0.9) * 0.08);
  setStage(prog);
  renderer.render(scene, camera);
}
frame();
document.documentElement.classList.add('gl');
