import './style.css'
import * as THREE from 'three'

const canvas = document.getElementById('scene')
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* ---------------- 3D scene ---------------- */
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
})
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setClearColor(0x000000, 0)

const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100)
camera.position.set(0, 0.15, 5.2)

const group = new THREE.Group()
scene.add(group)

const accent = 0xc9a86a
const steel = 0x7f93a8
const ink = 0x1a1d24

const ambient = new THREE.AmbientLight(0xffffff, 0.35)
scene.add(ambient)

const key = new THREE.DirectionalLight(0xfff2d8, 1.15)
key.position.set(3.5, 4, 2.5)
scene.add(key)

const rim = new THREE.DirectionalLight(0x8aa4bc, 0.55)
rim.position.set(-4, -1, -2)
scene.add(rim)

const point = new THREE.PointLight(accent, 1.4, 12)
point.position.set(1.2, 0.8, 2.2)
scene.add(point)

// Core icosahedron
const icoGeo = new THREE.IcosahedronGeometry(1.15, 1)
const icoMat = new THREE.MeshStandardMaterial({
  color: ink,
  metalness: 0.78,
  roughness: 0.28,
  flatShading: true,
})
const ico = new THREE.Mesh(icoGeo, icoMat)
group.add(ico)

const wire = new THREE.LineSegments(
  new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.18, 1)),
  new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.42 }),
)
group.add(wire)

// Orbit rings
const ringMat = new THREE.MeshBasicMaterial({
  color: steel,
  transparent: true,
  opacity: 0.28,
  side: THREE.DoubleSide,
})
const ringA = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.735, 128), ringMat)
ringA.rotation.x = Math.PI / 2.4
group.add(ringA)

const ringB = new THREE.Mesh(
  new THREE.RingGeometry(2.15, 2.18, 128),
  new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.2, side: THREE.DoubleSide }),
)
ringB.rotation.x = Math.PI / 1.7
ringB.rotation.z = 0.4
group.add(ringB)

// Floating nodes
const nodeGeo = new THREE.SphereGeometry(0.045, 16, 16)
const nodes = []
for (let i = 0; i < 18; i++) {
  const mat = new THREE.MeshStandardMaterial({
    color: i % 3 === 0 ? accent : steel,
    metalness: 0.9,
    roughness: 0.2,
    emissive: i % 3 === 0 ? accent : 0x000000,
    emissiveIntensity: i % 3 === 0 ? 0.25 : 0,
  })
  const node = new THREE.Mesh(nodeGeo, mat)
  const a = (i / 18) * Math.PI * 2
  const r = 1.85 + (i % 4) * 0.18
  node.position.set(Math.cos(a) * r, Math.sin(a * 1.7) * 0.55, Math.sin(a) * r * 0.55)
  group.add(node)
  nodes.push({ mesh: node, a, r, speed: 0.15 + (i % 5) * 0.03 })
}

// Soft particle field
const count = 120
const positions = new Float32Array(count * 3)
for (let i = 0; i < count; i++) {
  positions[i * 3] = (Math.random() - 0.5) * 14
  positions[i * 3 + 1] = (Math.random() - 0.5) * 8
  positions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2
}
const pointsGeo = new THREE.BufferGeometry()
pointsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
const points = new THREE.Points(
  pointsGeo,
  new THREE.PointsMaterial({ color: 0xc9a86a, size: 0.018, transparent: true, opacity: 0.45 }),
)
scene.add(points)

group.position.set(1.55, 0.2, 0)
if (window.innerWidth < 860) {
  group.position.set(0, 0.85, 0)
  group.scale.setScalar(0.82)
  camera.position.z = 5.8
}

const mouse = { x: 0, y: 0, tx: 0, ty: 0 }
window.addEventListener('pointermove', (e) => {
  mouse.tx = (e.clientX / window.innerWidth) * 2 - 1
  mouse.ty = -(e.clientY / window.innerHeight) * 2 + 1
})

function onResize() {
  const w = window.innerWidth
  const h = window.innerHeight
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setSize(w, h)
  if (w < 860) {
    group.position.set(0, 0.85, 0)
    group.scale.setScalar(0.82)
    camera.position.z = 5.8
  } else {
    group.position.set(1.55, 0.2, 0)
    group.scale.setScalar(1)
    camera.position.z = 5.2
  }
}
window.addEventListener('resize', onResize)

const clock = new THREE.Clock()
function tick() {
  const t = clock.getElapsedTime()
  mouse.x += (mouse.tx - mouse.x) * 0.05
  mouse.y += (mouse.ty - mouse.y) * 0.05

  if (!reduceMotion) {
    ico.rotation.y = t * 0.18
    ico.rotation.x = Math.sin(t * 0.22) * 0.12
    wire.rotation.y = -t * 0.12
    wire.rotation.z = t * 0.08
    ringA.rotation.z = t * 0.15
    ringB.rotation.y = t * 0.1
    points.rotation.y = t * 0.02

    nodes.forEach((n, i) => {
      const a = n.a + t * n.speed
      n.mesh.position.x = Math.cos(a) * n.r
      n.mesh.position.z = Math.sin(a) * n.r * 0.55
      n.mesh.position.y = Math.sin(a * 1.7 + i) * 0.55
    })

    group.rotation.y = mouse.x * 0.35
    group.rotation.x = mouse.y * 0.18
    camera.position.x = mouse.x * 0.25
    camera.position.y = 0.15 + mouse.y * 0.12
    camera.lookAt(0.6, 0.1, 0)
  }

  renderer.render(scene, camera)
  requestAnimationFrame(tick)
}
tick()

/* ---------------- scroll reveals ---------------- */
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
  { threshold: 0.14, rootMargin: '0px 0px -8% 0px' },
)
reveals.forEach((el, i) => {
  el.style.transitionDelay = `${Math.min(i % 5, 4) * 70}ms`
  io.observe(el)
})

/* hero immediate */
requestAnimationFrame(() => {
  document.querySelectorAll('.hero .reveal').forEach((el) => el.classList.add('is-in'))
})

/* subtle project tilt */
if (!reduceMotion) {
  document.querySelectorAll('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height - 0.5
      el.style.transform = `translateY(${y * -4}px) translateX(${x * 4}px)`
    })
    el.addEventListener('pointerleave', () => {
      el.style.transform = ''
    })
  })
}
