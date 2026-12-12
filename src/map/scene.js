import {
  BufferGeometry, Color, Float32BufferAttribute, PerspectiveCamera, Plane, Points, Raycaster,
  Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { Line2 } from 'three/addons/lines/Line2.js'
import { LineGeometry } from 'three/addons/lines/LineGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { nearestNode, readMap, shortestPath } from './graph'

const M = 0.01 // one scene unit is 100 metres
const RISE = 4.5 // towers are exaggerated so they read from across the lake
const YORK = [-10130, -6247]

const vertexShader = /* glsl */ `
  uniform float uRise, uScale, uNear, uFar;
  attribute float size, glow;
  varying float vGlow, vFade;
  void main() {
    vec4 view = modelViewMatrix * vec4(position.x, position.y * uRise, position.z, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = clamp(size * uScale / -view.z, 1.2, 9.0);
    vGlow = glow * mix(0.35, 1.0, uRise);
    vFade = 1.0 - smoothstep(uNear, uFar, -view.z);
  }`
const fragmentShader = /* glsl */ `
  uniform vec3 uRoad, uTower;
  varying float vGlow, vFade;
  void main() {
    float edge = smoothstep(0.5, 0.32, length(gl_PointCoord - 0.5));
    gl_FragColor = vec4(mix(uRoad, uTower, vGlow), edge * mix(0.62, 0.95, vGlow) * mix(0.35, 1.0, vFade));
    #include <colorspace_fragment>
  }`

const smooth = (t) => t * t * (3 - 2 * t)

export async function createScene(canvas, { mapUrl, onFrame, small, textBottom }) {
  const map = readMap(await fetch(mapUrl).then((r) => r.arrayBuffer()))
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 2 : 1.75))

  const scene = new Scene()
  const camera = new PerspectiveCamera(38, 1, 1, 2000)

  // Roads become a dot every few metres; towers become stacks of dots.
  const position = [], size = [], glow = []
  const step = small ? 70 : 42
  for (const { path } of map.edges) {
    for (let i = 2; i < path.length; i += 2) {
      const dx = path[i] - path[i - 2], dz = path[i + 1] - path[i - 1]
      const n = Math.max(1, Math.round(Math.hypot(dx, dz) / step))
      for (let k = 0; k < n; k++) {
        position.push((path[i - 2] + dx * (k / n)) * M, 0, (path[i - 1] + dz * (k / n)) * M)
        size.push(0.34); glow.push(0)
      }
    }
  }
  for (let i = 0; i < map.towers.length; i += 3) {
    const height = map.towers[i + 2] * 3.2 * M * RISE
    for (let y = 0.4; y < height; y += 0.42) {
      position.push(map.towers[i] * M, y, map.towers[i + 1] * M)
      size.push(0.42); glow.push(0.45 + 0.55 * (y / 12))
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('size', new Float32BufferAttribute(size, 1))
  geometry.setAttribute('glow', new Float32BufferAttribute(glow, 1))
  const material = new ShaderMaterial({
    vertexShader, fragmentShader, transparent: true, depthWrite: false, depthTest: false,
    uniforms: {
      uRise: { value: 0 }, uScale: { value: 1 }, uNear: { value: 120 }, uFar: { value: 420 },
      uRoad: { value: new Color('#7fb5ac') }, uTower: { value: new Color('#dcefea') },
    },
  })
  const points = new Points(geometry, material)
  points.frustumCulled = false
  scene.add(points)

  const routeMaterial = new LineMaterial({ color: '#ffb0c4', linewidth: small ? 4 : 5, depthTest: false, transparent: true })
  const route = new Line2(new LineGeometry(), routeMaterial)
  route.frustumCulled = false
  route.visible = false
  scene.add(route)

  const start = nearestNode(map, ...YORK)
  const world = (node) => new Vector3(map.nodes[node * 2] * M, 0.2, map.nodes[node * 2 + 1] * M)
  const from = world(start)
  let to = null
  let segments = 0
  let progress = 0
  let wide = 0
  let aspect = 1
  let stacked = false // text above the city rather than beside it
  let width = 1, height = 1
  let frame = 0

  const eye = new Vector3(), look = new Vector3()
  const place = () => {
    const t = smooth(Math.min(1, progress))
    // Far enough back to fit the whole city, whatever shape the window is.
    const tan = Math.tan((camera.fov * Math.PI) / 360)
    const top = Math.max(165 / tan, 225 / (tan * aspect))
    const endEye = stacked ? new Vector3(-47, 175, 330) : new Vector3(-44, 64, 212)
    const endLook = stacked ? new Vector3(-49, 0, 12) : new Vector3(-46, 0, 18)
    // Pull back to take in the whole city when a trip heads far east.
    const reach = stacked ? Math.max(1, 1.5 / aspect) : 1
    endEye.lerp(new Vector3(6, 160 * reach, 352 * reach), wide)
    endLook.lerp(new Vector3(4, 0, 0), wide)
    eye.set(0, top, 2).lerp(endEye, t)
    look.set(0, 0, 0).lerp(endLook, t)
    camera.position.copy(eye)
    camera.lookAt(look)
    const distance = eye.distanceTo(look)
    material.uniforms.uNear.value = distance * 0.9
    material.uniforms.uFar.value = distance * 1.9
    material.uniforms.uRise.value = smooth(Math.max(0, Math.min(1, (progress - 0.15) / 0.7)))
  }

  const toScreen = (v) => {
    const p = v.clone().project(camera)
    return { x: (p.x * 0.5 + 0.5) * width, y: (-p.y * 0.5 + 0.5) * height }
  }
  const draw = () => {
    frame = 0
    place()
    camera.updateMatrixWorld()
    renderer.render(scene, camera)
    onFrame({ from: toScreen(from), to: to && toScreen(to) })
  }
  const invalidate = () => { frame ||= requestAnimationFrame(draw) }

  const resize = () => {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    aspect = width / height
    renderer.setSize(width, height, false)
    camera.aspect = aspect
    // Slide the city clear of the text: down on a phone, right on a desktop.
    stacked = (width <= 1100 && height > 500) || aspect < 1
    const down = Math.min(0.42, Math.max(0.12, textBottom() / height - 0.24))
    if (stacked) camera.setViewOffset(width, height, 0, height * -down, width, height)
    else camera.setViewOffset(width, height, width * (height <= 500 ? -0.2 : -0.09), 0, width, height)
    camera.updateProjectionMatrix()
    material.uniforms.uScale.value = (height * renderer.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360))
    invalidate()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  const ray = new Raycaster()
  const ground = new Plane(new Vector3(0, 1, 0), 0)

  return {
    get wide() { return wide },
    setWide(value) { wide = value; invalidate() },
    /** Would the end of this trip fall outside the closer view? */
    needsWideView() {
      const was = [wide, progress]
      wide = 0
      progress = 1
      place()
      camera.updateMatrixWorld()
      const { x, y } = toScreen(to)
      ;[wide, progress] = was
      return x < 0 || x > width * 0.99 || y < 0 || y > height
    },
    setProgress(value) { progress = value; invalidate() },
    /** Find the way from York University to a point, in metres. Returns the distance, or null for "you're already there". */
    routeTo(x, z) {
      const end = nearestNode(map, x, z)
      if (end === start) return null
      const { points: path, metres } = shortestPath(map, start, end)
      const flat = path.flatMap(([px, pz]) => [px * M, 0.25, pz * M])
      route.geometry.dispose()
      route.geometry = new LineGeometry()
      route.geometry.setPositions(flat)
      segments = path.length - 1
      route.geometry.instanceCount = 0
      route.visible = true
      to = world(end)
      invalidate()
      return metres
    },
    /** 0 to 1: how much of the route is drawn. */
    setRoute(value) { route.geometry.instanceCount = Math.round(segments * value); invalidate() },
    /** Where on the city (in metres) is this screen position? */
    pick(clientX, clientY) {
      const box = canvas.getBoundingClientRect()
      const pointer = new Vector2(((clientX - box.left) / box.width) * 2 - 1, -((clientY - box.top) / box.height) * 2 + 1)
      ray.setFromCamera(pointer, camera)
      const hit = ray.ray.intersectPlane(ground, new Vector3())
      return hit && [hit.x / M, hit.z / M]
    },
    dispose() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      geometry.dispose(); material.dispose(); route.geometry.dispose(); routeMaterial.dispose(); renderer.dispose()
    },
  }
}
