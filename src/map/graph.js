/**
 * toronto.bin: Toronto's main roads and tall buildings, from OpenStreetMap (ODbL).
 * Coordinates are whole metres from the middle of the city, x = east, z = south.
 * See build_map.py for how it is made.
 */
export function readMap(buffer) {
  const [nodeCount, edgeCount, bendCount, towerCount] = new Uint32Array(buffer, 0, 4)
  let at = 16
  const take = (Type, length) => {
    const view = new Type(buffer, at, length)
    at += length * 2
    return view
  }
  const nodes = take(Int16Array, nodeCount * 2)
  const edgeData = take(Uint16Array, edgeCount * 3)
  const bends = take(Int16Array, bendCount * 2)
  const towers = take(Int16Array, towerCount * 3)

  const edges = []
  const neighbours = Array.from({ length: nodeCount }, () => [])
  let bend = 0
  for (let e = 0; e < edgeCount; e++) {
    const a = edgeData[e * 3]
    const b = edgeData[e * 3 + 1]
    const path = [nodes[a * 2], nodes[a * 2 + 1]]
    for (let i = 0; i < edgeData[e * 3 + 2]; i++, bend++) path.push(bends[bend * 2], bends[bend * 2 + 1])
    path.push(nodes[b * 2], nodes[b * 2 + 1])
    let length = 0
    for (let i = 2; i < path.length; i += 2) length += Math.hypot(path[i] - path[i - 2], path[i + 1] - path[i - 1])
    edges.push({ a, b, path, length })
    neighbours[a].push(e)
    neighbours[b].push(e)
  }
  return { nodes, edges, neighbours, towers }
}

export function nearestNode({ nodes }, x, z) {
  let best = 0
  let bestDistance = Infinity
  for (let i = 0; i < nodes.length; i += 2) {
    const d = (nodes[i] - x) ** 2 + (nodes[i + 1] - z) ** 2
    if (d < bestDistance) { bestDistance = d; best = i / 2 }
  }
  return best
}

/** Dijkstra with a binary heap. Returns the road geometry in metres, and its length. */
export function shortestPath({ edges, neighbours }, start, end) {
  const distance = new Float64Array(neighbours.length).fill(Infinity)
  const via = new Int32Array(neighbours.length).fill(-1)
  const heap = [[0, start]]
  distance[start] = 0

  while (heap.length) {
    const [d, node] = heap[0]
    const last = heap.pop()
    if (heap.length) {
      let i = 0
      for (;;) {
        let child = i * 2 + 1
        if (child >= heap.length) break
        if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++
        if (heap[child][0] >= last[0]) break
        heap[i] = heap[child]
        i = child
      }
      heap[i] = last
    }
    if (node === end) break
    if (d > distance[node]) continue
    for (const e of neighbours[node]) {
      const edge = edges[e]
      const next = edge.a === node ? edge.b : edge.a
      const total = d + edge.length
      if (total >= distance[next]) continue
      distance[next] = total
      via[next] = e
      let i = heap.push(null) - 1
      while (i > 0 && heap[(i - 1) >> 1][0] > total) {
        heap[i] = heap[(i - 1) >> 1]
        i = (i - 1) >> 1
      }
      heap[i] = [total, next]
    }
  }

  const legs = []
  for (let node = end; node !== start && via[node] !== -1;) {
    const edge = edges[via[node]]
    const pairs = []
    for (let i = 0; i < edge.path.length; i += 2) pairs.push([edge.path[i], edge.path[i + 1]])
    legs.push(edge.b === node ? pairs : pairs.reverse())
    node = edge.b === node ? edge.a : edge.b
  }
  return { points: legs.reverse().flat(), metres: distance[end] }
}
