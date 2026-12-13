import { useRef } from 'react'
import { projects } from '../content'
import { gsap, MOTION_OK, pinWithScript, ScrollSmoother, ScrollTrigger, useGSAP } from '../lib/motion'

export default function Work() {
  const root = useRef(null)

  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add(MOTION_OK, () => {
      if (!ScrollSmoother.get()) return
      // The name holds still while its screenshot travels over it.
      gsap.utils.toArray('.project').forEach((project) => {
        ScrollTrigger.create({ trigger: project, start: 'top top', end: 'bottom bottom', ...pinWithScript(project.querySelector('.project-stage')) })
      })
    })
    mm.add(`${MOTION_OK} and (min-width: 761px)`, () => {
      gsap.fromTo('.project-full .project-frame', { clipPath: 'inset(0% 19% round 28px)' }, {
        clipPath: 'inset(0% 0% round 0px)',
        ease: 'none',
        scrollTrigger: { trigger: '.project-full .project-frame', start: 'top 85%', end: 'top 12%', scrub: true },
      })
    })
  }, { scope: root })

  return (
    <section ref={root} id="work" className="work" aria-labelledby="work-title">
      <h2 id="work-title" className="display heading">Work</h2>
      {projects.map((project, i) => (
        <article key={project.title} className={`project ${['project-full', 'project-right', 'project-left'][i % 3]}`} data-tone={project.tone}>
          <div className="project-stage pinned">
            <h3 className="display project-name">{project.title}</h3>
          </div>
          <div className="project-card">
            <a className="project-frame" href={project.link} target="_blank" rel="noreferrer" tabIndex={-1}>
              <picture>
                <source media="(max-width: 760px) and (orientation: portrait)" srcSet={project.phone.src} width={project.phone.width} height={project.phone.height} />
                <img src={project.image.src} width={project.image.width} height={project.image.height} alt={project.alt} decoding="async" fetchPriority="low" />
              </picture>
            </a>
            <p className="project-meta">
              <a className="link" href={project.link} target="_blank" rel="noreferrer">{project.linkLabel}</a>
              {project.placeholder && <span>Placeholder project</span>}
            </p>
          </div>
        </article>
      ))}
    </section>
  )
}
