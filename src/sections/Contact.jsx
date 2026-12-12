import { useRef, useState } from 'react'
import emailjs from '@emailjs/browser'
import character from '../assets/character.webp'
import { greetings, links, resumeUrl } from '../content'
import { gsap, MOTION_OK, useGSAP } from '../lib/motion'

const { VITE_SERVICE_ID: SERVICE, VITE_TEMPLATE_ID: TEMPLATE, VITE_PUBLIC_KEY: KEY } = import.meta.env
const empty = { name: '', email: '', message: '' }

const check = ({ name, email, message }) => {
  const errors = {}
  if (!name.trim()) errors.name = 'Add your name so I know who’s saying hello.'
  if (!email.trim()) errors.email = 'Add your email so I can reply.'
  else if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = 'That email looks incomplete. Check for a missing @ or domain.'
  if (!message.trim()) errors.message = 'Write a line or two about what you need.'
  return errors
}

export default function Contact() {
  const root = useRef(null)
  const form = useRef(null)
  const [values, setValues] = useState(empty)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle')
  const [reply, setReply] = useState('')

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      gsap.from('.contact-character', {
        yPercent: 38, ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top 60%', end: 'bottom bottom', scrub: true },
      })
    })
  }, { scope: root })

  const change = ({ target: { name, value } }) => {
    setValues((v) => ({ ...v, [name]: value }))
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }))
  }

  const submit = async (event) => {
    event.preventDefault()
    const found = check(values)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) return form.current.elements[first].focus()
    setStatus('sending')
    try {
      await emailjs.send(SERVICE, TEMPLATE, {
        name: values.name,
        email: values.email,
        from_name: values.name,
        reply_to: values.email,
        message: values.message,
        // The existing EmailJS template was written for the old form, so keep its fields filled.
        idea: values.message,
        service: 'Portfolio message',
        budget: 'Not asked',
      }, KEY)
      const hello = greetings[Math.floor(Math.random() * greetings.length)]
      setReply(`${hello}, ${values.name.trim().split(/\s+/)[0]}`)
      setValues(empty)
      setStatus('sent')
    } catch (error) {
      console.error('EmailJS error:', error)
      setStatus('failed')
    }
  }

  const field = (name, label, props = {}) => {
    const Tag = name === 'message' ? 'textarea' : 'input'
    return (
      <div className="field">
        <label htmlFor={`contact-${name}`}>{label}</label>
        <Tag
          id={`contact-${name}`}
          name={name}
          value={values[name]}
          onChange={change}
          aria-invalid={Boolean(errors[name])}
          aria-describedby={errors[name] ? `contact-${name}-error` : undefined}
          {...props}
        />
        {errors[name] && <p className="field-error" id={`contact-${name}-error`}>{errors[name]}</p>}
      </div>
    )
  }

  return (
    <section ref={root} id="contact" className="contact" data-tone="teal" aria-labelledby="contact-title">
      <h2 id="contact-title" className="display contact-title">{status === 'sent' ? reply : 'Say hello back'}</h2>
      <div className="contact-body">
        {status === 'sent' ? (
          <div className="sent" role="status">
            <p className="lede">Your message is on its way. I’ll reply by email.</p>
            <button className="button" type="button" onClick={() => setStatus('idle')}>Write another</button>
          </div>
        ) : (
          <form ref={form} onSubmit={submit} noValidate>
            <div className="field-pair">
              {field('name', 'Your name', { type: 'text', autoComplete: 'name' })}
              {field('email', 'Your email', { type: 'email', autoComplete: 'email', inputMode: 'email' })}
            </div>
            {field('message', 'What’s on your mind?', { rows: 4 })}
            <button className="button" type="submit" disabled={status === 'sending'}>
              {status === 'sending' ? 'Sending…' : 'Send message'}
            </button>
            {status === 'failed' && (
              <p className="field-error" role="alert">
                That didn’t send, and your message is still here. Try again, or <a href={links[0].href} target="_blank" rel="noreferrer">message me on LinkedIn</a>.
              </p>
            )}
          </form>
        )}
      </div>
      <img className="contact-character" src={character} width="1024" height="1536" alt="" loading="lazy" />
      <footer className="footer">
        <p>© {new Date().getFullYear()} Angad Ahluwalia</p>
        <p className="link-row">
          {links.map(({ label, href }) => (
            <a key={label} className="link" href={href} target="_blank" rel="noreferrer">{label}</a>
          ))}
          <a className="link" href={resumeUrl} target="_blank" rel="noreferrer">Résumé</a>
        </p>
      </footer>
    </section>
  )
}
