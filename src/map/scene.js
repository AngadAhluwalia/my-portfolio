import { nearestNode, shortestPath } from './graph'

/**
 * The Toronto map, drawn straight with WebGL so it is a few kilobytes instead of a whole 3D library.
 * If a device will not give us WebGL, or takes it away, the same view is drawn on a plain 2D canvas.
 */
const M = 0.01 // one scene unit is 100 metres
const RISE = 4.5 // towers are exaggerated so they read from across the lake
const YORK = [-10130, -6247]
const TAN = Math.tan((19 * Math.PI) / 180) // half of a 38 degree field of view

const vertexShader = `
  attribute vec3 position;
  attribute vec2 look;
  uniform mat3 uTurn;
  uniform vec3 uEye;
  uniform vec2 uLens, uShift, uFog;
  uniform float uRise, uScale, uSmallest;
  uniform mediump float uLine; // shared with the fragment shader, so the precision has to match
  varying float vGlow, vFade, vSize;
  void main() {
    vec3 view = (vec3(position.x, position.y * uRise, position.z) - uEye) * uTurn;
    float depth = -view.z;
    gl_Position = vec4(view.xy * uLens + uShift * depth, 0.0, depth);
    gl_PointSize = uLine > 0.0 ? uLine : clamp(look.x * uScale / depth, uSmallest, 9.0);
    vSize = gl_PointSize;
    vGlow = look.y * mix(0.35, 1.0, uRise);
    vFade = 1.0 - smoothstep(uFog.x, uFog.y, depth);
  }`
const fragmentShader = `
  precision mediump float;
  uniform float uLine;
  varying float vGlow, vFade, vSize;
  void main() {
    float away = length(gl_PointCoord - 0.5);
    vec3 color = mix(vec3(0.498, 0.710, 0.675), vec3(0.863, 0.937, 0.918), vGlow);
    float alpha = smoothstep(0.5, 0.32, away) * mix(0.62, 0.95, vGlow) * mix(0.35, 1.0, vFade);
    if (uLine > 0.0) {
      color = vec3(1.0, 0.690, 0.769);
      alpha = smoothstep(0.5, 0.5 - 1.5 / vSize, away);
    }
    gl_FragColor = vec4(color * alpha, alpha);
  }`

const smooth = (t) => t * t * (3 - 2 * t)
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a) => { const n = Math.hypot(...a); return a.map((v) => v / n) }

/** Roads become a dot every few metres; towers become stacks of dots. Five numbers each: x, y, z, size, glow. */
export function makeDots(map, small) {
  const step = small ? 48 : 42
  const dots = []
  for (const { path } of map.edges) {
    for (let i = 2; i < path.length; i += 2) {
      const dx = path[i] - path[i - 2], dz = path[i + 1] - path[i - 1]
      const n = Math.max(1, Math.round(Math.hypot(dx, dz) / step))
      for (let k = 0; k < n; k++) dots.push((path[i - 2] + dx * (k / n)) * M, 0, (path[i - 1] + dz * (k / n)) * M, 0.34, 0)
    }
  }
  for (let i = 0; i < map.towers.length; i += 3) {
    const height = map.towers[i + 2] * 3.2 * M * RISE
    for (let y = 0.4; y < height; y += 0.42) dots.push(map.towers[i] * M, y, map.towers[i + 1] * M, 0.42, 0.45 + 0.55 * (y / 12))
  }
  return new Float32Array(dots)
}

function drawWithWebGL(canvas, dots) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false })
  if (!gl) return null
  let u, city, trip, tripDots = new Float32Array(0)

  const setUp = () => {
    const program = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.bindAttribLocation(program, 0, 'position')
    gl.bindAttribLocation(program, 1, 'look')
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn('Map shader:', gl.getProgramInfoLog(program))
      return false
    }
    gl.useProgram(program)
    u = Object.fromEntries(['uTurn', 'uEye', 'uLens', 'uShift', 'uFog', 'uRise', 'uScale', 'uSmallest', 'uLine'].map((n) => [n, gl.getUniformLocation(program, n)]))
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.enableVertexAttribArray(0)
    gl.enableVertexAttribArray(1)
    const fill = (data) => {
      const buffer = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
      return buffer
    }
    city = fill(dots)
    trip = fill(tripDots)
    return true
  }
  if (!setUp()) return null

  const points = (buffer, count) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0)
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12)
    gl.drawArrays(gl.POINTS, 0, count)
  }
  return {
    setUp,
    setTrip(data) {
      tripDots = data
      gl.bindBuffer(gl.ARRAY_BUFFER, trip)
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    },
    draw(view, drawn) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniformMatrix3fv(u.uTurn, false, [...view.right, ...view.up, ...view.back])
      gl.uniform3fv(u.uEye, view.eye)
      gl.uniform2fv(u.uLens, view.lens)
      gl.uniform2fv(u.uShift, view.shift)
      gl.uniform2fv(u.uFog, view.fog)
      gl.uniform1f(u.uRise, view.rise)
      gl.uniform1f(u.uScale, canvas.height / (2 * TAN))
      gl.uniform1f(u.uSmallest, view.small ? 1.9 : 1.2) // roads need a little more weight on a phone
      gl.uniform1f(u.uLine, 0)
      points(city, dots.length / 5)
      if (!drawn) return
      gl.uniform1f(u.uLine, view.line * view.ratio)
      points(trip, drawn)
    },
  }
}

function drawWithCanvas(canvas, map) {
  const ctx = canvas.getContext('2d')
  let tripDots = new Float32Array(0)
  return {
    setTrip(data) { tripDots = data },
    draw(view, drawn) {
      ctx.setTransform(view.ratio, 0, 0, view.ratio, 0, 0)
      ctx.clearRect(0, 0, view.width, view.height)
      ctx.lineJoin = ctx.lineCap = 'round'
      ctx.beginPath()
      for (const { path } of map.edges) {
        for (let i = 0; i < path.length; i += 2) {
          const { x, y } = view.toScreen(path[i] * M, 0, path[i + 1] * M)
          if (i) ctx.lineTo(x, y)
          else ctx.moveTo(x, y)
        }
      }
      ctx.lineWidth = 0.6
      ctx.strokeStyle = 'rgb(127 181 172 / 0.55)'
      ctx.stroke()
      ctx.beginPath()
      for (let i = 0; i < map.towers.length; i += 3) {
        const x = map.towers[i] * M, z = map.towers[i + 1] * M
        const foot = view.toScreen(x, 0, z), top = view.toScreen(x, map.towers[i + 2] * 3.2 * M * RISE * view.rise, z)
        ctx.moveTo(foot.x, foot.y)
        ctx.lineTo(top.x, top.y - 0.5)
      }
      ctx.lineWidth = 1
      ctx.strokeStyle = 'rgb(220 239 234 / 0.7)'
      ctx.stroke()
      if (!drawn) return
      ctx.beginPath()
      for (let i = 0; i < drawn; i += 4) {
        const { x, y } = view.toScreen(tripDots[i * 5], 0.25, tripDots[i * 5 + 2])
        if (i) ctx.lineTo(x, y)
        else ctx.moveTo(x, y)
      }
      ctx.lineWidth = view.line
      ctx.strokeStyle = '#ffb0c4'
      ctx.stroke()
    },
  }
}

export function createScene(host, { map, dots, onFrame, small, textBottom }) {
  const start = nearestNode(map, ...YORK)
  const world = (node) => [map.nodes[node * 2] * M, 0.2, map.nodes[node * 2 + 1] * M]
  const from = world(start)
  let to = null
  let trip = null, tripCount = 0, drawn = 0
  let progress = 0, wide = 0
  let width = 1, height = 1, ratio = 1, aspect = 1
  let stacked = false // text above the city rather than beside it
  let shift = [0, 0]
  let frame = 0, rescue = 0

  let canvas, painter
  const newCanvas = () => {
    canvas?.remove()
    canvas = document.createElement('canvas')
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    host.append(canvas)
  }
  const goFlat = () => {
    newCanvas()
    painter = drawWithCanvas(canvas, map)
    if (trip) painter.setTrip(trip)
    invalidate()
  }

  const viewAt = (progress, wide) => {
    const t = smooth(Math.min(1, progress))
    // Far enough back to fit the whole city, whatever shape the window is.
    const top = Math.max(165 / TAN, 225 / (TAN * aspect))
    // Pull back to take in the whole city when a trip heads far east.
    const reach = stacked ? Math.max(1, 1.5 / aspect) : 1
    const endEye = mix(stacked ? [-47, 175, 330] : [-44, 64, 212], [6, 160 * reach, 352 * reach], wide)
    const endLook = mix(stacked ? [-49, 0, 12] : [-46, 0, 18], [4, 0, 0], wide)
    const eye = mix([0, top, 2], endEye, t), look = mix([0, 0, 0], endLook, t)
    const away = eye.map((v, i) => v - look[i])
    const distance = Math.hypot(...away)
    const back = unit(away), right = unit(cross([0, 1, 0], back)), up = cross(back, right)
    const lens = [1 / (TAN * aspect), 1 / TAN]
    return {
      eye, right, up, back, lens, shift, width, height, ratio,
      small,
      line: small ? 4 : 5,
      fog: [distance * 0.9, distance * 1.9],
      rise: smooth(Math.max(0, Math.min(1, (progress - 0.15) / 0.7))),
      toScreen(x, y, z) {
        const p = [x - eye[0], y - eye[1], z - eye[2]]
        const depth = Math.max(0.01, -dot(p, back))
        return {
          x: (((dot(p, right) * lens[0]) / depth + shift[0]) * 0.5 + 0.5) * width,
          y: (0.5 - ((dot(p, up) * lens[1]) / depth + shift[1]) * 0.5) * height,
        }
      },
    }
  }

  const draw = () => {
    frame = 0
    const view = viewAt(progress, wide)
    painter.draw(view, Math.round(tripCount * drawn))
    onFrame({ from: view.toScreen(...from), to: to && view.toScreen(...to), width })
  }
  const invalidate = () => { frame ||= requestAnimationFrame(draw) }

  const resize = () => {
    if (!host.clientWidth || !host.clientHeight) return
    width = host.clientWidth
    height = host.clientHeight
    aspect = width / height
    ratio = Math.min(window.devicePixelRatio, small ? 2 : 1.75)
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    // Slide the city clear of the text: down on a phone, right on a desktop.
    stacked = (width <= 1100 && height > 500) || aspect < 1
    const down = Math.min(0.42, Math.max(0.12, textBottom() / height - 0.24))
    shift = stacked ? [0, -2 * down] : [height <= 500 ? 0.4 : 0.18, 0]
    invalidate()
  }

  newCanvas()
  painter = drawWithWebGL(canvas, dots)
  if (painter) {
    // Phones take WebGL away to save memory. Pick up where we left off, or carry on without it.
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault()
      rescue = setTimeout(goFlat, 1500)
    })
    canvas.addEventListener('webglcontextrestored', () => {
      clearTimeout(rescue)
      if (painter.setUp()) invalidate()
      else goFlat()
    })
  } else goFlat()

  const sized = new ResizeObserver(resize)
  sized.observe(host)
  // A canvas that was off screen can come back empty, so draw it again.
  const seen = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) invalidate() })
  seen.observe(host)
  const wake = () => { if (!document.hidden) invalidate() }
  document.addEventListener('visibilitychange', wake)
  resize()

  return {
    get wide() { return wide },
    setWide(value) { wide = value; invalidate() },
    /** Would the end of this trip fall outside the closer view? */
    needsWideView() {
      const { x, y } = viewAt(1, 0).toScreen(...to)
      return x < 0 || x > width * 0.99 || y < 0 || y > height
    },
    setProgress(value) {
      if (value === progress) return
      progress = value
      invalidate()
    },
    /** Find the way from York University to a point, in metres. Returns the distance, or null for "you're already there". */
    routeTo(x, z) {
      const end = nearestNode(map, x, z)
      if (end === start) return null
      const { points, metres } = shortestPath(map, start, end)
      // A dot every 15 metres reads as one solid line.
      const dots = []
      for (let i = 1; i < points.length; i++) {
        const [ax, az] = points[i - 1], [bx, bz] = points[i]
        const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 15)
        for (let k = 0; k < n; k++) dots.push((ax + (bx - ax) * (k / n)) * M, 0.25, (az + (bz - az) * (k / n)) * M, 0, 0)
      }
      trip = new Float32Array(dots)
      tripCount = dots.length / 5
      drawn = 0
      painter.setTrip(trip)
      to = world(end)
      invalidate()
      return metres
    },
    /** 0 to 1: how much of the route is drawn. */
    setRoute(value) { drawn = value; invalidate() },
    /** Where on the city (in metres) is this screen position? */
    pick(clientX, clientY) {
      const box = host.getBoundingClientRect()
      const { eye, right, up, back, lens } = viewAt(progress, wide)
      const across = (((clientX - box.left) / box.width) * 2 - 1 - shift[0]) / lens[0]
      const above = (1 - ((clientY - box.top) / box.height) * 2 - shift[1]) / lens[1]
      const ray = back.map((v, i) => right[i] * across + up[i] * above - v)
      if (ray[1] >= 0) return null // above the horizon
      const far = -eye[1] / ray[1]
      return [(eye[0] + ray[0] * far) / M, (eye[2] + ray[2] * far) / M]
    },
    dispose() {
      cancelAnimationFrame(frame)
      clearTimeout(rescue)
      sized.disconnect()
      seen.disconnect()
      document.removeEventListener('visibilitychange', wake)
      canvas.remove()
    },
  }
}
