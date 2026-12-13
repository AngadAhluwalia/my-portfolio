import { useEffect, useRef } from 'react'
import { prefersReduced, ScrollTrigger } from '../lib/motion'

/**
 * Faint map contours behind the hero, wrapped around the character.
 * Inspired by ThreeUI's TopoField (MIT), redrawn as one small shader so the first screen stays light.
 */
const vertex = `#version 300 es
in vec2 at;
void main() { gl_Position = vec4(at, 0.0, 1.0); }`

const fragment = `#version 300 es
precision highp float;
uniform vec2 size, middle, pointer;
uniform float unit, ratio, time, near;
out vec4 color;

vec2 hash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(dot(hash(i), f), dot(hash(i + vec2(1, 0)), f - vec2(1, 0)), u.x),
    mix(dot(hash(i + vec2(0, 1)), f - vec2(0, 1)), dot(hash(i + vec2(1, 1)), f - vec2(1, 1)), u.x), u.y);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / unit;
  // A hill under the character, rolling ground everywhere else.
  float hill = 1.5 * exp(-dot(p - middle, p - middle) * 2.4);
  float land = noise(p * 1.5 + vec2(time, -time * 0.6)) + 0.35 * noise(p * 3.1 - time);
  float lift = near * exp(-dot(p - pointer, p - pointer) * 14.0);
  float level = (hill + land + lift * 0.16) * 9.0;
  float gap = abs(fract(level - 0.5) - 0.5);
  float line = 1.0 - smoothstep(0.35, 1.35, gap / max(fwidth(level), 1e-4));
  // Every fifth line is a little stronger, as on a real map.
  float strong = 1.0 - step(0.5, mod(floor(level + 0.5), 5.0));
  // Gone by the time they reach the nav bar.
  float sky = smoothstep(64.0, 190.0, p.y * unit / ratio);
  float alpha = line * sky * (0.10 + 0.09 * strong + 0.22 * lift);
  vec3 ink = mix(vec3(0.50, 0.71, 0.67), vec3(1.0, 0.69, 0.77), lift * 0.8);
  color = vec4(ink * alpha, alpha);
}`

function start(canvas, middleOf) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null // The hero is complete without it.
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const at = gl.getAttribLocation(program, 'at')
  gl.enableVertexAttribArray(at)
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
  const u = Object.fromEntries(['size', 'middle', 'pointer', 'unit', 'ratio', 'time', 'near'].map((n) => [n, gl.getUniformLocation(program, n)]))

  // Drawn once on phones: the drift is too slow to notice there, and scrolling gets the whole GPU.
  const still = prefersReduced() || ScrollTrigger.isTouch === 1
  const hero = canvas.parentElement
  const now = { x: 0, y: 0, near: 0 }
  const want = { x: 0, y: 0, near: 0 }
  let unit = 1 // CSS pixels per shader unit
  let frame = 0, last = 0, time = 3, visible = true

  const draw = (t) => {
    frame = 0
    const dt = Math.min(0.05, (t - last) / 1000 || 0)
    last = t
    time += dt * 0.02
    const ease = 1 - Math.exp(-dt * 7)
    for (const key in now) now[key] += (want[key] - now[key]) * ease
    gl.uniform1f(u.time, time)
    gl.uniform1f(u.near, now.near)
    gl.uniform2f(u.pointer, now.x / unit, now.y / unit)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (!still && visible) frame = requestAnimationFrame(draw)
  }
  const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(draw) } }

  const resize = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    const ratio = Math.min(window.devicePixelRatio, 1.5)
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    gl.viewport(0, 0, canvas.width, canvas.height)
    unit = Math.max(520, Math.min(1100, Math.hypot(width, height) * 0.55))
    const [x, y] = middleOf()
    gl.uniform2f(u.size, canvas.width, canvas.height)
    gl.uniform1f(u.unit, unit * ratio)
    gl.uniform1f(u.ratio, ratio)
    gl.uniform2f(u.middle, x / unit, y / unit)
    wake()
  })
  resize.observe(canvas)

  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) wake()
  })
  seen.observe(canvas)
  canvas.addEventListener('webglcontextlost', () => { canvas.hidden = true })

  const move = (event) => {
    if (event.pointerType !== 'mouse' || still) return
    const box = canvas.getBoundingClientRect()
    want.x = event.clientX - box.left
    want.y = event.clientY - box.top
    if (now.near < 0.02) Object.assign(now, { x: want.x, y: want.y })
    want.near = 1
  }
  const leave = () => { want.near = 0 }
  hero.addEventListener('pointermove', move)
  hero.addEventListener('pointerleave', leave)

  return () => {
    cancelAnimationFrame(frame)
    resize.disconnect()
    seen.disconnect()
    hero.removeEventListener('pointermove', move)
    hero.removeEventListener('pointerleave', leave)
  }
}

export default function Contours() {
  const canvas = useRef(null)
  useEffect(() => start(canvas.current, () => {
    // The face, measured from the layout so transforms on the character do not matter.
    const hero = canvas.current.parentElement
    const figure = hero.querySelector('.character-drift')
    return [figure.offsetLeft + figure.offsetWidth / 2, figure.offsetTop + Math.min(figure.offsetHeight, figure.offsetWidth * 1.5) * 0.34]
  }) ?? undefined, [])
  return <canvas ref={canvas} className="contours" aria-hidden="true" />
}
