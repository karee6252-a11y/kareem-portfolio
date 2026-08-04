import './style.css'
import * as THREE from 'three'

const canvas = document.getElementById('scene')
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
})
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setClearColor(0x000000, 0)
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.25

const scene = new THREE.Scene()
const fogColor = new THREE.Color(0x03050a)
scene.fog = new THREE.FogExp2(fogColor, 0.045)

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 100)
camera.position.set(0, 0.2, 6.2)

const root = new THREE.Group()
scene.add(root)

const CYAN = 0x3de7ff
const BLUE = 0x6d7cff
const DEEP = 0x0a1220

scene.add(new THREE.AmbientLight(0x6f87ff, 0.35))

const key = new THREE.DirectionalLight(0xbffcff, 1.35)
key.position.set(4, 5, 3)
scene.add(key)

const rim = new THREE.DirectionalLight(0x6d7cff, 0.85)
rim.position.set(-5, -1, -3)
scene.add(rim)

const neonA = new THREE.PointLight(CYAN, 2.4, 16)
neonA.position.set(2.2, 1.2, 2.5)
scene.add(neonA)

const neonB = new THREE.PointLight(BLUE, 1.8, 14)
neonB.position.set(-2.4, -0.8, 1.5)
scene.add(neonB)

// Giant core
const core = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1.55, 2),
  new THREE.MeshStandardMaterial({
    color: DEEP,
    metalness: 0.95,
    roughness: 0.18,
    flatShading: true,
    emissive: 0x102033,
    emissiveIntensity: 0.55,
  }),
)
root.add(core)

const coreWire = new THREE.LineSegments(
  new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.62, 1)),
  new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.55 }),
)
root.add(coreWire)

// Torus knot energy shell
const knot = new THREE.Mesh(
  new THREE.TorusKnotGeometry(1.05, 0.18, 220, 28, 2, 3),
  new THREE.MeshStandardMaterial({
    color: 0x10233a,
    metalness: 0.9,
    roughness: 0.22,
    emissive: CYAN,
    emissiveIntensity: 0.22,
  }),
)
knot.scale.setScalar(1.55)
root.add(knot)

const knotWire = new THREE.LineSegments(
  new THREE.WireframeGeometry(new THREE.TorusKnotGeometry(1.05, 0.18, 100, 12, 2, 3)),
  new THREE.LineBasicMaterial({ color: BLUE, transparent: true, opacity: 0.28 }),
)
knotWire.scale.setScalar(1.55)
root.add(knotWire)

// Orbital rings
function makeRing(inner, outer, color, opacity, rx, rz) {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(inner, outer, 180),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide }),
  )
  mesh.rotation.x = rx
  mesh.rotation.z = rz
  root.add(mesh)
  return mesh
}

const ring1 = makeRing(2.35, 2.39, CYAN, 0.55, Math.PI / 2.15, 0.15)
const ring2 = makeRing(2.85, 2.9, BLUE, 0.35, Math.PI / 1.65, -0.4)
const ring3 = makeRing(3.35, 3.38, CYAN, 0.22, Math.PI / 2.8, 0.7)

// Outer octahedrons
const satellites = []
for (let i = 0; i < 8; i++) {
  const geo = new THREE.OctahedronGeometry(0.16 + (i % 3) * 0.04, 0)
  const mat = new THREE.MeshStandardMaterial({
    color: DEEP,
    metalness: 0.95,
    roughness: 0.2,
    emissive: i % 2 ? CYAN : BLUE,
    emissiveIntensity: 0.55,
  })
  const mesh = new THREE.Mesh(geo, mat)
  const a = (i / 8) * Math.PI * 2
  const r = 2.55 + (i % 2) * 0.45
  mesh.userData = { a, r, speed: 0.22 + (i % 4) * 0.05, yAmp: 0.55 + (i % 3) * 0.12 }
  root.add(mesh)
  satellites.push(mesh)
}

// Particle field denser
const count = 420
const positions = new Float32Array(count * 3)
const colors = new Float32Array(count * 3)
const cCyan = new THREE.Color(CYAN)
const cBlue = new THREE.Color(BLUE)
for (let i = 0; i < count; i++) {
  const r = 2.2 + Math.random() * 7
  const theta = Math.random() * Math.PI * 2
  const phi = Math.acos(2 * Math.random() - 1)
  positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
  positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.65
  positions[i * 3 + 2] = r * Math.cos(phi)
  const col = Math.random() > 0.45 ? cCyan : cBlue
  colors[i * 3] = col.r
  colors[i * 3 + 1] = col.g
  colors[i * 3 + 2] = col.b
}
const pGeo = new THREE.BufferGeometry()
pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
const particles = new THREE.Points(
  pGeo,
  new THREE.PointsMaterial({
    size: 0.028,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  }),
)
scene.add(particles)

// Floor grid disc
const grid = new THREE.Mesh(
  new THREE.CircleGeometry(7.5, 64),
  new THREE.MeshBasicMaterial({
    color: CYAN,
    transparent: true,
    opacity: 0.045,
    side: THREE.DoubleSide,
  }),
)
grid.rotation.x = -Math.PI / 2
grid.position.y = -2.1
scene.add(grid)

const gridHelper = new THREE.GridHelper(14, 28, 0x3de7ff, 0x1a2a44)
gridHelper.position.y = -2.08
gridHelper.material.transparent = true
gridHelper.material.opacity = 0.22
scene.add(gridHelper)

function layoutScene() {
  const mobile = window.innerWidth < 960
  if (mobile) {
    root.position.set(0, 0.55, 0)
    root.scale.setScalar(0.92)
    camera.position.set(0, 0.35, 7.4)
    camera.fov = 52
  } else {
    root.position.set(1.85, 0.15, 0)
    root.scale.setScalar(1.28)
    camera.position.set(-0.35, 0.25, 6.0)
    camera.fov = 46
  }
  camera.updateProjectionMatrix()
}
layoutScene()

const mouse = { x: 0, y: 0, tx: 0, ty: 0 }
window.addEventListener('pointermove', (e) => {
  mouse.tx = (e.clientX / window.innerWidth) * 2 - 1
  mouse.ty = -(e.clientY / window.innerHeight) * 2 + 1
})

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight
  renderer.setSize(window.innerWidth, window.innerHeight)
  layoutScene()
}
window.addEventListener('resize', onResize)

const clock = new THREE.Clock()

function tick() {
  const t = clock.getElapsedTime()
  mouse.x += (mouse.tx - mouse.x) * 0.045
  mouse.y += (mouse.ty - mouse.y) * 0.045

  if (!reduceMotion) {
    core.rotation.y = t * 0.22
    core.rotation.x = Math.sin(t * 0.35) * 0.18
    coreWire.rotation.y = -t * 0.18
    coreWire.rotation.z = t * 0.12

    knot.rotation.x = t * 0.35
    knot.rotation.y = t * 0.28
    knotWire.rotation.x = t * 0.35
    knotWire.rotation.y = t * 0.28

    ring1.rotation.z = t * 0.25
    ring2.rotation.y = -t * 0.18
    ring3.rotation.z = t * 0.12

    satellites.forEach((s, i) => {
      const { a, r, speed, yAmp } = s.userData
      const ang = a + t * speed
      s.position.set(Math.cos(ang) * r, Math.sin(ang * 1.4 + i) * yAmp, Math.sin(ang) * r * 0.72)
      s.rotation.x = t * (0.8 + i * 0.05)
      s.rotation.y = t * (0.6 + i * 0.04)
    })

    particles.rotation.y = t * 0.035
    particles.rotation.x = Math.sin(t * 0.1) * 0.05

    neonA.intensity = 2.1 + Math.sin(t * 2.2) * 0.35
    neonB.intensity = 1.5 + Math.cos(t * 1.8) * 0.3

    root.rotation.y = mouse.x * 0.45
    root.rotation.x = mouse.y * 0.22
    camera.position.x = (window.innerWidth < 960 ? 0 : -0.35) + mouse.x * 0.35
    camera.position.y = (window.innerWidth < 960 ? 0.35 : 0.25) + mouse.y * 0.2
    camera.lookAt(window.innerWidth < 960 ? 0 : 1.1, 0.1, 0)
  }

  renderer.render(scene, camera)
  requestAnimationFrame(tick)
}
tick()

/* reveals */
const reveals = document.querySelectorAll('.reveal')
const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in')
        io.unobserve(entry.target)
      }
    })
  },
  { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
)
reveals.forEach((el, i) => {
  el.style.transitionDelay = `${Math.min(i % 6, 5) * 60}ms`
  io.observe(el)
})

requestAnimationFrame(() => {
  document.querySelectorAll('.hero .reveal').forEach((el) => el.classList.add('is-in'))
})
