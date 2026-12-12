import { ScrollTrigger, useGSAP } from '../lib/motion'

/** The page takes the colour of whatever is crossing the middle of the screen, and the nav marks the section. */
export default function ToneShift() {
  useGSAP(() => {
    // refreshPriority: run after the pins above have been measured.
    document.querySelectorAll('main [data-tone]').forEach((part) => {
      ScrollTrigger.create({
        trigger: part,
        start: 'top 55%',
        end: 'bottom 55%',
        refreshPriority: -1,
        onToggle: (self) => { if (self.isActive) document.documentElement.dataset.tone = part.dataset.tone },
      })
    })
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
