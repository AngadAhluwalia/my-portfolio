import { gsap, prefersReduced, ScrollTrigger, useGSAP } from '../lib/motion'

/**
 * The page colour is tied to the scroll: it blends from one section's tone to the next as that section
 * rises into view. Only a handful of elements are painted, so it stays cheap on a phone.
 */
export default function ToneShift() {
  useGSAP(() => {
    const nav = document.querySelector('.nav')
    const themeColor = document.querySelector('meta[name="theme-color"]')
    const painted = gsap.utils.toArray('.backdrop, .nav > *, .project-meta')
    const parts = gsap.utils.toArray('main [data-tone]')
    const colours = parts.map((part) => gsap.utils.splitColor(getComputedStyle(part).getPropertyValue('--bg').trim()))

    const arrived = Object.fromEntries(parts.map((_, i) => [i, 0])) // 0 to 1 for each section
    let shown = ''
    const paint = () => {
      const now = colours.reduce((under, colour, i) => under.map((v, c) => v + (colour[c] - v) * arrived[i]))
      const colour = `rgb(${now.map(Math.round)})`
      if (colour === shown) return
      shown = colour
      painted.forEach((el) => { el.style.backgroundColor = colour })
    }

    // refreshPriority: run after the pins above have been measured.
    parts.forEach((part, i) => {
      ScrollTrigger.create({
        trigger: part,
        start: 'top 55%',
        end: 'bottom 55%',
        refreshPriority: -1,
        onToggle: (self) => {
          if (!self.isActive) return
          nav.dataset.tone = part.dataset.tone
          themeColor.content = `rgb(${colours[i]})`
        },
      })
      if (!i) return
      gsap.fromTo(arrived, { [i]: 0 }, {
        [i]: 1,
        ease: 'sine.inOut',
        onUpdate: paint,
        scrollTrigger: { trigger: part, start: 'top 78%', end: 'top 8%', scrub: prefersReduced() || 0.35, refreshPriority: -1 },
      })
    })
    paint()

    document.querySelectorAll('.nav-links a').forEach((link) => {
      ScrollTrigger.create({
        trigger: link.hash,
        start: 'top 55%',
        end: 'bottom 55%',
        refreshPriority: -1,
        onToggle: (self) => {
          if (self.isActive) link.setAttribute('aria-current', 'true')
          else link.removeAttribute('aria-current')
        },
      })
    })
  })
  return null
}
