import { useEffect, useRef, useState } from 'react'
import mapUrl from '../assets/map/toronto.bin?url'
import { gsap, MOTION_OK, prefersReduced, ScrollTrigger, useGSAP } from '../lib/motion'

const places = [
  { name: 'Union Station', at: [-370, 7939] },
  { name: 'High Park', at: [-7056, 7795] },
  { name: 'Scarborough Bluffs', at: [11586, 663] },
  { name: 'Toronto Zoo', at: [15295, -11135] },
]
const km = (metres) => `${(metres / 1000).toFixed(1)} km`

export default function Toronto() {
  const root = useRef(null)
  const canvas = useRef(null)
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

  // Three.js and the map only load when the section is getting close.
  useEffect(() => {
    let cancelled = false
    const put = (el, point) => {
      if (!el || !point) return
      const half = el.offsetWidth / 2
      const x = Math.max(half + 12, Math.min(canvas.current.clientWidth - half - 12, point.x))
      el.style.transform = `translate(${x}px, ${point.y}px) translate(-50%, calc(-100% - 14px))`
    }
    const near = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return
      near.disconnect()
      try {
        const { createScene } = await import('../map/scene')
        const made = await createScene(canvas.current, {
          mapUrl,
          small: window.innerWidth <= 760,
          textBottom: () => {
            const box = text.current.getBoundingClientRect()
            return box.bottom - canvas.current.getBoundingClientRect().top
          },
          onFrame: ({ from, to }) => { put(startLabel.current, from); put(endLabel.current, to) },
        })
        if (cancelled) return made.dispose()
        scene.current = made
        made.setProgress(prefersReduced() ? 1 : progress.current)
        setState('ready')
        if (prefersReduced() || progress.current > 0.6) travelRef.current(places[0].name, places[0].at)
      } catch (error) {
        console.error('The map could not start:', error)
        if (!cancelled) setState('failed')
      }
    }, { rootMargin: '150% 0px' })
    near.observe(root.current)
    return () => {
      cancelled = true
      near.disconnect()
      drawing.current?.kill()
      scene.current?.dispose()
      scene.current = null
    }
  }, [])

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: '+=170%',
        pin: '.toronto-stage',
        scrub: true,
        onUpdate: (self) => {
          // The last stretch is held still so there is time to play with the map.
          progress.current = Math.min(1, self.progress / 0.72)
          scene.current?.setProgress(progress.current)
          if (progress.current > 0.6 && !started.current) travelRef.current(places[0].name, places[0].at)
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
      <div className="toronto-stage" data-state={state}>
        <canvas ref={canvas} className="toronto-map" onClick={clickMap} aria-hidden="true" />
        <div className="map-labels" aria-hidden="true">
          <span ref={startLabel} className="map-label">York University</span>
          <span ref={endLabel} className="map-label map-label-end" hidden={!trip || trip.metres === 0}>{trip?.name === 'your pick' ? 'Your pick' : trip?.name}</span>
        </div>
        <div ref={text} className="toronto-text">
          <h2 id="toronto-title" className="display heading">Ask me the way</h2>
          <p>I study at York University, so every trip starts there. Pick a place or tap the map, and this finds the shortest way along Toronto’s main roads, right in your browser.</p>
          {state === 'failed' ? (
            <p>The 3D map needs WebGL, which this browser has turned off.</p>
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
