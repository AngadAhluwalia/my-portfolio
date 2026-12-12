import { useState } from 'react'
import { alsoUse, skills } from '../content'

export default function Skills() {
  const [active, setActive] = useState(0)
  const skill = skills[active]

  return (
    <section id="skills" className="skills" data-tone="plum" aria-labelledby="skills-title">
      <div className="skills-side">
        <h2 id="skills-title" className="display heading">Skills</h2>
        <div className="skill-proof" aria-live="polite">
          <p key={skill.name}>
            <strong>{skill.where}</strong>
            {skill.used}
          </p>
        </div>
      </div>
      <div>
        <ul className="skill-list display" aria-label="Pick a skill to see where I’ve used it">
          {skills.map(({ name }, i) => (
            <li key={name}>
              <button
                type="button"
                aria-pressed={i === active}
                onClick={() => setActive(i)}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(i)}
                onFocus={() => setActive(i)}
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
        <p className="skills-also">I also use {alsoUse}.</p>
      </div>
    </section>
  )
}
