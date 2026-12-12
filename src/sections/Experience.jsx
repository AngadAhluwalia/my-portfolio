import { useRef } from 'react'
import { experience } from '../content'
import { gsap, MOTION_OK, useGSAP } from '../lib/motion'

export default function Experience() {
  const root = useRef(null)

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      gsap.utils.toArray('.job').forEach((job) => {
        gsap.from(job.querySelector('.job-rule'), {
          scaleX: 0, duration: 1.4, scrollTrigger: { trigger: job, start: 'top 85%' },
        })
        // Each company lights up as you reach it.
        gsap.fromTo(job.querySelector('.job-company'), { color: '#a4627b' }, {
          color: '#ffb0c4', ease: 'none', scrollTrigger: { trigger: job, start: 'top 88%', end: 'top 58%', scrub: true },
        })
      })
    })
  }, { scope: root })

  return (
    <section ref={root} id="experience" className="experience" data-tone="plum" aria-labelledby="experience-title">
      <h2 id="experience-title" className="display heading">Experience</h2>
      <ol className="jobs">
        {experience.map((job) => (
          <li key={job.company} className="job">
            <span className="job-rule" aria-hidden="true" />
            <h3 className="display job-company">{job.company}</h3>
            <div className="job-detail">
              <p className="job-role"><strong>{job.role}</strong><span>{job.dates}</span></p>
              <p>{job.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
