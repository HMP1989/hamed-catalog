// مدل سه‌بعدی دستگیره‌ها. یک موتور برای همه‌ی محصول‌ها کار می‌کند و تصویر را روی canvas هر کدام می‌کشد.
import * as T from './lib/three.module.min.js';

const MATS = {
  silver: { color: 0xb9b8b6, metalness: 1, roughness: .34, brushed: 1 },
  gold: { color: 0xd09a48, metalness: 1, roughness: .36, brushed: 1 },
  black: { color: 0x0b0c0e, metalness: 0, roughness: .5, specularIntensity: .55, clearcoat: .08, clearcoatRoughness: .3 },
  white: { color: 0xe9e8e4, metalness: 0, roughness: .3, clearcoat: .35, clearcoatRoughness: .3 }
};
const MID = .28, D = 6.6;               // MID: مرکز چرخش، وسط کل دستگیره (نه فقط سرش)
const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
const rot = (axis, deg) => new T.Quaternion().setFromAxisAngle(axis, deg * Math.PI / 180);

const gl = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.22;
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(2 * Math.atan(1.6 / (D - .51)) * 180 / Math.PI, 1, .1, 60); cam.position.z = D;

{ // نور استودیو: چند سافت‌باکس دور محصول. نور ثابت است و محصول زیر آن می‌چرخد
  const env = new T.Scene(); env.background = new T.Color(0x54585e);
  for (const [x, y, z, w, h, i] of [[-1, 9, 0, 6, 5, 2.6], [-9, 3, 3, 5, 9, 3.4], [9, 2, 1, 2.5, 9, 2.4], [-4, 3.5, 9, 7, 4, 2.6], [4, -3, 10, 4, 6, .9], [0, -8, 3, 12, 8, .7], [5, 6, 8, 3, 3, 2.2]]) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(0xffffff).multiplyScalar(i), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  }
  scene.environment = new T.PMREMGenerator(gl).fromScene(env, .03).texture;
  const k = new T.DirectionalLight(0xffffff, 1.1); k.position.set(-4, 7, 6); scene.add(k);
}

const brushed = (() => { // خط‌های ریز فلز برس‌خورده
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 1024, 1024);
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * .09})`; g.fillRect(r() * 1024 - 200, r() * 1024, 200 + r() * 700, 1 + r() * 1.5) }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
})();

const arc = (cx, cy, r, a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [cx + r * Math.cos(t), cy + r * Math.sin(t)] });
const lathe = (pts, n) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
const shapes = {};
function parts(shape) {
  if (shapes[shape]) return shapes[shape];
  const th = shape === 'round' ? .46 : .4, H = Math.PI / 2; let head;
  if (shape === 'round') {
    const q = .09, h = th / 2;
    head = lathe([[0, -h], ...arc(1 - q, -h + q, q, -H, 0), ...arc(1 - q, h - q, q, 0, H), [0, h]], 160);
    const P = head.attributes.position, U = head.attributes.uv;
    for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / 2 + .5, P.getZ(i) / 2 + .5 + P.getY(i));
  } else {
    const s = new T.Shape(), h = .94, c = .2;
    s.moveTo(-h + c, -h); s.lineTo(h - c, -h); s.absarc(h - c, -h + c, c, -H, 0); s.lineTo(h, h - c); s.absarc(h - c, h - c, c, 0, H);
    s.lineTo(-h + c, h); s.absarc(-h + c, h - c, c, H, 2 * H); s.lineTo(-h, -h + c); s.absarc(-h + c, -h + c, c, 2 * H, 3 * H);
    head = new T.ExtrudeGeometry(s, { depth: th - .12, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 8, curveSegments: 24 });
    head.translate(0, 0, -(th - .12) / 2); head.rotateX(-H);
  }
  const t = -th / 2, b = t - .8;
  const stem = lathe([[.15, b], [.38, b], [.43, b + .05], [.43, t + .02]], 96);
  const teeth = [[0, b + .5]]; for (let i = 0; i <= 16; i++) teeth.push([i % 2 ? .125 : .15, b + .5 - i * .5 / 16]);
  const hole = lathe(teeth, 48);                       // سوراخ پیچ پشت پایه
  return shapes[shape] = [head, stem, hole];
}
const mats = {}, dark = new T.MeshStandardMaterial({ color: 0x6d6f72, metalness: 1, roughness: .5, envMapIntensity: .45, side: T.DoubleSide });
const matOf = c => mats[c] ??= (({ brushed: b, ...o }) => new T.MeshPhysicalMaterial({ ...o, ...(b && { bumpMap: brushed, bumpScale: .25 }) }))(MATS[c]);

const body = new T.Group(), meshes = [0, 1, 2].map(() => new T.Mesh());
meshes.forEach(m => { m.position.y = MID; body.add(m) }); scene.add(body);

export const POSE = {
  rest: shape => rot(X, 34).multiply(rot(Y, shape === 'square' ? 34 : 14)),
  face: () => rot(X, 90),
  start: shape => rot(X, 74).multiply(rot(Y, shape === 'square' ? -56 : -90))
};
// چرخش حول محورهای صفحه، پس محصول همیشه دنبال انگشت می‌آید
export function spin(q, dx, dy, dz = 0) {
  const a = Math.hypot(dx, dy);
  if (a) q.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(dy / a, dx / a, 0), a));
  if (dz) q.premultiply(new T.Quaternion().setFromAxisAngle(Z, -dz));
  return q.normalize();
}
export function render(canvas, shape, color, q) {
  const n = canvas.width, s = gl.getSize(new T.Vector2());
  if (s.x !== n) gl.setSize(n, n, false);
  parts(shape).forEach((g, i) => { meshes[i].geometry = g; meshes[i].material = i === 2 ? dark : matOf(color) });
  body.quaternion.copy(q); gl.render(scene, cam);
  const c = canvas.getContext('2d'); c.clearRect(0, 0, n, n); c.drawImage(gl.domElement, 0, 0);
}
