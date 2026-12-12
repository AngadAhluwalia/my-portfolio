import { useRef } from 'react'
import photo from '../assets/angad.webp'
import { links } from '../content'
import { gsap, MOTION_OK, useGSAP } from '../lib/motion'

export default function About() {
  const root = useRef(null)

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      gsap.fromTo('.portrait img', { yPercent: -7 }, {
        yPercent: 0, ease: 'none',
        scrollTrigger: { trigger: '.portrait', start: 'top bottom', end: 'bottom top', scrub: true },
      })
    })
  }, { scope: root })

  return (
    <section ref={root} id="about" className="about" data-tone="plum" aria-labelledby="about-title">
      <div className="portrait">
        <img src={photo} width="630" height="840" alt="Angad in a denim jacket, smiling" loading="lazy" />
      </div>
      <div className="about-text">
        <h2 id="about-title" className="display heading">About me</h2>
        <p className="lede">I’ve been building software since 2023. I like taking an idea from a rough sketch to something fast and reliable that people enjoy using.</p>
        <p>I’m studying for a Bachelor of Science in Computer Science at York University, from January 2024 to April 2028. I also share what I learn about coding on Instagram.</p>
        <p className="link-row">
          {links.map(({ label, href }) => (
            <a key={label} className="link" href={href} target="_blank" rel="noreferrer">{label}</a>
          ))}
        </p>
      </div>
    </section>
  )
}
