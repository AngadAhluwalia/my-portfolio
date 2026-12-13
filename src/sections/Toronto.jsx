import { useEffect, useRef, useState } from 'react'
import mapUrl from '../assets/map/toronto.bin?url'
import { gsap, MOTION_OK, pinWithScript, prefersReduced, ScrollTrigger, useGSAP } from '../lib/motion'
import { readMap } from '../map/graph'
import { createScene, makeDots } from '../map/scene'

const places = [
  { name: 'Union Station', at: [-370, 7939] },
  { name: 'High Park', at: [-7056, 7795] },
  { name: 'Scarborough Bluffs', at: [11586, 663] },
  { name: 'Toronto Zoo', at: [15295, -11135] },
]

// Fetched once. Phone connections drop, so try a few times before giving up.
let mapData
const loadMap = () => mapData ??= (async () => {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(mapUrl)
      if (!response.ok) throw new Error(`Map data: ${response.status}`)
      return readMap(await response.arrayBuffer())
    } catch (error) {
      if (attempt === 3) {
        mapData = undefined
        throw error
      }
      await new Promise((resolve) => setTimeout(resolve, attempt * 800))
    }
  }
})()
// Building the map is split over a few frames so it never interrupts a scroll.
const nextFrame = () => new Promise((resolve) => setTimeout(resolve, 32))
const km = (metres) => `${(metres / 1000).toFixed(1)} km`

export default function Toronto() {
  const root = useRef(null)
  const host = useRef(null)
  const startLabel = useRef(null)
  const endLabel = useRef(null)
  const text = useRef(null)
  const scene = useRef(null)
  const progress = useRef(0)
  const started = useRef(false)
  const drawing = useRef(null)
  const [state, setState] = useState('waiting') // waiting, ready, failed
  const [trip, setTrip] = useState(null)

  const travel = (name, at) => {
    if (!scene.current) return
    started.current = true
    const metres = scene.current.routeTo(...at)
    if (metres === null) return setTrip({ name, metres: 0 })
    setTrip({ name, metres })
    drawing.current?.kill()
    const view = { wide: scene.current.wide, drawn: 0 }
    const wide = scene.current.needsWideView() ? 1 : 0
    if (prefersReduced()) {
      scene.current.setWide(wide)
      return scene.current.setRoute(1)
    }
    drawing.current = gsap.to(view, {
      wide, drawn: 1, duration: Math.min(2.6, 1 + metres / 18000), ease: 'power2.inOut',
      onUpdate: () => {
        scene.current?.setWide(view.wide)
        scene.current?.setRoute(view.drawn)
      },
    })
  }
  const travelRef = useRef(travel)
  useEffect(() => { travelRef.current = travel })

  // The map data is fetched soon after the page settles; the scene is built when the section is getting close.
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let cancelled = false
    const put = (el, point, width) => {
      if (!el || !point) return
      el.style.transform = `translate(calc(clamp(50% + 12px, ${point.x.toFixed(1)}px, ${width}px - 50% - 12px) - 50%), calc(${point.y.toFixed(1)}px - 100% - 14px))`
    }
    const build = async () => {
      try {
        const map = await loadMap()
        const small = window.innerWidth <= 760
        await nextFrame()
        const dots = makeDots(map, small)
        await nextFrame()
        if (cancelled) return
        scene.current = createScene(host.current, {
          map, dots, small,
          textBottom: () => text.current.getBoundingClientRect().bottom - host.current.getBoundingClientRect().top,
          onFrame: ({ from, to, width }) => { put(startLabel.current, from, width); put(endLabel.current, to, width) },
        })
        scene.current.setProgress(prefersReduced() ? 1 : progress.current)
        setState('ready')
        if (prefersReduced() || progress.current > 0.5) travelRef.current(places[0].name, places[0].at)
      } catch (error) {
        console.error('The map could not start:', error)
        if (!cancelled) setState('failed')
      }
    }
    const early = setTimeout(() => loadMap().catch(() => {}), 2500)
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      near.disconnect()
      build()
    }, { rootMargin: '200% 0px' })
    near.observe(root.current)
    return () => {
      cancelled = true
      clearTimeout(early)
      near.disconnect()
      drawing.current?.kill()
      scene.current?.dispose()
      scene.current = null
    }
  }, [attempt])

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: 'bottom bottom',
        ...pinWithScript('.toronto-stage'),
        onUpdate: (self) => {
          // The last stretch is held still so there is time to play with the map.
          progress.current = Math.min(1, self.progress / 0.72)
          scene.current?.setProgress(progress.current)
          if (progress.current > 0.5 && !started.current) travelRef.current(places[0].name, places[0].at)
        },
      })
    })
  }, { scope: root })

  const clickMap = (event) => {
    const at = scene.current?.pick(event.clientX, event.clientY)
    if (at) travel('your pick', at)
  }

  return (
    <section ref={root} id="toronto" className="toronto" data-tone="ink" aria-labelledby="toronto-title">
      <div className="toronto-stage pinned" data-state={state}>
        <div ref={host} className="toronto-map" onClick={clickMap} aria-hidden="true" />
        <div className="map-labels" aria-hidden="true">
          <span ref={startLabel} className="map-label">York University</span>
          <span ref={endLabel} className="map-label map-label-end" hidden={!trip || trip.metres === 0}>{trip?.name === 'your pick' ? 'Your pick' : trip?.name}</span>
        </div>
        <div ref={text} className="toronto-text">
          <h2 id="toronto-title" className="display heading">Ask me the way</h2>
          <p>I study at York University, so every trip starts there. Pick a place or tap the map, and this finds the shortest way along Toronto’s main roads, right in your browser.</p>
          {state === 'failed' ? (
            <>
              <p role="status">The map didn’t load. Your connection may have dropped.</p>
              <button type="button" className="button" onClick={() => { setState('waiting'); setAttempt(attempt + 1) }}>Try again</button>
            </>
          ) : (
            <>
              <div className="places">
                {places.map(({ name, at }) => (
                  <button key={name} type="button" disabled={state !== 'ready'} aria-pressed={trip?.name === name} onClick={() => travel(name, at)}>{name}</button>
                ))}
              </div>
              <p className="trip" role="status">
                {trip && (trip.metres === 0 ? 'That’s York University. You’re already there.' : <><strong className="display">{km(trip.metres)}</strong> to {trip.name}</>)}
              </p>
            </>
          )}
        </div>
        <p className="map-credit">Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors.<span> Tower heights exaggerated.</span></p>
      </div>
    </section>
  )
}
