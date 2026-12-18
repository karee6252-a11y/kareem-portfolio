import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pointer = new THREE.Vector2();
addEventListener('pointermove', (e) => pointer.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true });

// One renderer per canvas, with a studio environment for glossy reflections.
function makeView(canvas, fov, z) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  camera.position.z = z;
  // coloured rim lights for the holographic look
  const l1 = new THREE.PointLight('#f0389b', 60, 30); l1.position.set(-5, 3, 4);
  const l2 = new THREE.PointLight('#7b3cf5', 80, 30); l2.position.set(5, -3, 3);
  const l3 = new THREE.DirectionalLight('#ffffff', 1.2); l3.position.set(2, 5, 6);
  scene.add(l1, l2, l3);
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    view.onResize && view.onResize();
  };
  const view = { renderer, scene, camera, resize, visible: false };
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e]) => { view.visible = e.isIntersecting; }, { rootMargin: '100px' }).observe(canvas);
  resize();
  return view;
}

/* ---------------- hero: liquid chrome blob ---------------- */
function heroScene() {
  const v = makeView(document.getElementById('heroCanvas'), 30, 11);
  const geo = new THREE.SphereGeometry(2, reduced ? 96 : 160, reduced ? 96 : 160);
  const base = geo.attributes.position.array.slice();
  const mat = new THREE.MeshPhysicalMaterial({
    color: '#d9d9e6', metalness: 1, roughness: 0.07,
    iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [180, 720],
    clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.6,
  });
  const blob = new THREE.Mesh(geo, mat);
  v.scene.add(blob);

  // small satellite rings
  const ringMat = new THREE.MeshPhysicalMaterial({ color: '#b07cff', metalness: 0.6, roughness: 0.12, clearcoat: 1, iridescence: 1, envMapIntensity: 1.4 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.95, 0.05, 24, 200), ringMat);
  ring.rotation.set(1.2, 0.2, 0.3);
  v.scene.add(ring);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 48, 48), new THREE.MeshPhysicalMaterial({ color: '#f0389b', metalness: 0.3, roughness: 0.1, clearcoat: 1, envMapIntensity: 1.5 }));
  v.scene.add(ball);

  const pos = geo.attributes.position;
  const tmp = new THREE.Vector3();
  const sm = new THREE.Vector2();
  let t = 0;
  v.onResize = () => {
    // keep the blob a good size on narrow screens
    v.camera.position.z = v.camera.aspect < 0.8 ? 13.5 : 11;
    v.camera.position.y = -0.2;
  };
  v.onResize();

  return (dt) => {
    if (!v.visible) return;
    t += reduced ? 0 : dt;
    sm.lerp(pointer, 0.05);
    const sp = window.heroProgress || 0;
    // organic surface
    for (let i = 0; i < pos.count; i++) {
      tmp.set(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]).normalize();
      const n = Math.sin(tmp.x * 2.2 + t * 0.9) * Math.sin(tmp.y * 2.6 + t * 0.7) * Math.sin(tmp.z * 2.0 + t * 1.1);
      const n2 = Math.sin(tmp.x * 4.5 - t * 0.6 + tmp.y * 3.0) * 0.35;
      const r = 2 * (1 + (n + n2) * 0.11);
      pos.setXYZ(i, tmp.x * r, tmp.y * r, tmp.z * r);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    blob.rotation.y = t * 0.15 + sm.x * 0.5;
    blob.rotation.x = sm.y * 0.35;
    blob.position.y = -0.35 - sp * 1.2;
    blob.scale.setScalar(1 + sp * 0.25);
    ring.rotation.z = t * 0.25;
    ring.rotation.x = 1.2 + sm.y * 0.3;
    ring.position.copy(blob.position);
    ball.position.set(Math.cos(t * 0.8) * 3.1, blob.position.y + Math.sin(t * 0.8) * 1.1, Math.sin(t * 0.8) * 1.6);
    v.renderer.render(v.scene, v.camera);
  };
}

/* ---------------- about: glossy developer icons in the corners ---------------- */
function iconsScene() {
  const v = makeView(document.getElementById('iconsCanvas'), 35, 14);
  const ext = { depth: 0.35, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.09, bevelSegments: 8, curveSegments: 16 };
  const glossy = (color) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.15, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0.8, iridescenceIOR: 1.5, envMapIntensity: 1.5 });
  const shape = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };

  // </>
  const chevL = (dx) => shape([[-0.15 + dx, 0.85], [-1.0 + dx, 0], [-0.15 + dx, -0.85], [0.15 + dx, -0.58], [-0.45 + dx, 0], [0.15 + dx, 0.58]]);
  const chevR = (dx) => shape([[0.15 + dx, 0.85], [1.0 + dx, 0], [0.15 + dx, -0.85], [-0.15 + dx, -0.58], [0.45 + dx, 0], [-0.15 + dx, 0.58]]);
  const slash = shape([[0.2, 1.0], [0.52, 1.0], [-0.2, -1.0], [-0.52, -1.0]]);
  const code = new THREE.Mesh(new THREE.ExtrudeGeometry([chevL(-0.95), slash, chevR(0.95)], ext), glossy('#9b5cff'));

  // cursor arrow
  const cursor = new THREE.Mesh(new THREE.ExtrudeGeometry(shape([[0, 0], [0, -2.1], [0.55, -1.6], [0.95, -2.45], [1.35, -2.27], [0.96, -1.45], [1.65, -1.45]]), ext), glossy('#f0389b'));

  // lightning bolt
  const bolt = new THREE.Mesh(new THREE.ExtrudeGeometry(shape([[0.35, 1.3], [-0.75, -0.15], [-0.05, -0.15], [-0.4, -1.3], [0.8, 0.25], [0.08, 0.25]]), ext), glossy('#ff7ac6'));

  // database stack
  const db = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.48, 64), glossy('#7b3cf5'));
    c.position.y = (i - 1) * 0.6;
    db.add(c);
  }
  [code, cursor, bolt].forEach((m) => m.geometry.center());

  const items = [
    { o: code, cx: -1, cy: 1, s: 0.85 },
    { o: db, cx: 1, cy: 1, s: 1.0 },
    { o: bolt, cx: -1, cy: -1, s: 0.9 },
    { o: cursor, cx: 1, cy: -1, s: 0.85 },
  ];
  items.forEach((it, i) => { it.seed = i * 1.9; v.scene.add(it.o); });

  const place = () => {
    const halfH = Math.tan(THREE.MathUtils.degToRad(v.camera.fov / 2)) * v.camera.position.z;
    const halfW = halfH * v.camera.aspect;
    const narrow = v.camera.aspect < 0.8;
    for (const it of items) {
      it.x = it.cx * (halfW - (narrow ? 0.75 : 1.6));
      it.y = narrow ? it.cy * (halfH - 1.0) : it.cy * halfH * 0.5;
      it.o.scale.setScalar(it.s * (narrow ? 0.5 : 0.9));
    }
  };
  v.onResize = place;
  place();

  const sm = new THREE.Vector2();
  let t = 0;
  return (dt) => {
    if (!v.visible) return;
    t += reduced ? 0 : dt;
    sm.lerp(pointer, 0.05);
    for (const it of items) {
      it.o.position.set(it.x + sm.x * 0.3, it.y + Math.sin(t * 0.9 + it.seed) * 0.25 - sm.y * 0.3, 0);
      it.o.rotation.set(0.35 * Math.sin(t * 0.5 + it.seed) + sm.y * 0.4, t * 0.6 + it.seed + sm.x * 0.6, 0.15 * Math.sin(t * 0.7 + it.seed));
    }
    v.renderer.render(v.scene, v.camera);
  };
}

try {
  const views = [];
  const hv = heroScene(); views.push([document.getElementById('heroCanvas'), hv]);
  const iv = iconsScene(); views.push([document.getElementById('iconsCanvas'), iv]);
  window.sceneReady = true;
  // gather renderers to draw only what is on screen
  const all = views.map(([canvas, step]) => ({ canvas, step }));
  const clock = new THREE.Clock();
  const loop = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!document.hidden) for (const v of all) v.step(dt, v.canvas);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
} catch (e) {
  document.documentElement.classList.add('no-webgl');
}
