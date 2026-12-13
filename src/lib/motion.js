import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollSmoother } from 'gsap/ScrollSmoother'

gsap.registerPlugin(useGSAP, ScrollTrigger, ScrollSmoother)
ScrollTrigger.config({ ignoreMobileResize: true })
gsap.defaults({ ease: 'expo.out', duration: 0.9 })

export const MOTION_OK = '(prefers-reduced-motion: no-preference)'
export const prefersReduced = () => !window.matchMedia(MOTION_OK).matches

/**
 * Phones scroll without waiting for scripts, so a script-driven pin trembles there. They use
 * CSS `position: sticky` instead (`.pinned` in index.css); only the smoothed desktop page needs a real pin.
 */
export const pinWithScript = (pin) => (ScrollSmoother.get() ? { pin, pinSpacing: false } : {})

/** Scroll to a section by id, smoothly when motion is welcome, and move keyboard focus there. */
export function goTo(id, event) {
  const target = document.getElementById(id)
  if (!target) return
  event?.preventDefault()
  history.pushState(null, '', `#${id}`)
  const smoother = ScrollSmoother.get()
  if (smoother) smoother.scrollTo(target, true, 'top top')
  else target.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth' })
  target.setAttribute('tabindex', '-1')
  target.focus({ preventScroll: true })
}

export { gsap, useGSAP, ScrollTrigger, ScrollSmoother }
