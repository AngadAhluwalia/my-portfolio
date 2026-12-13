import { gsap, MOTION_OK, ScrollSmoother, ScrollTrigger, useGSAP } from '../lib/motion'

/**
 * Must render before every section: effects run in order, and the smoother
 * has to exist before any section creates a pinned ScrollTrigger.
 */
export default function SmoothScroll() {
  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add(MOTION_OK, () => {
      if (ScrollTrigger.isTouch === 1) return // phones and tablets keep their own scrolling
      const smoother = ScrollSmoother.create({ smooth: 1.1, smoothTouch: false })
      document.documentElement.classList.add('smoothed')
      return () => {
        smoother.kill()
        document.documentElement.classList.remove('smoothed')
      }
    })
    document.fonts.ready.then(() => ScrollTrigger.refresh())
  })
  return null
}
