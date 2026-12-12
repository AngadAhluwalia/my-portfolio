import { useEffect, useRef, useState } from 'react'
import { links, nav, resumeUrl } from '../content'
import { goTo, ScrollSmoother } from '../lib/motion'

export default function Nav() {
  const [open, setOpen] = useState(false)
  const menu = useRef(null)

  useEffect(() => {
    const dialog = menu.current
    if (open) dialog.showModal()
    else if (dialog.open) dialog.close()
    ScrollSmoother.get()?.paused(open)
    document.documentElement.classList.toggle('menu-open', open)
  }, [open])

  const follow = (id) => (event) => {
    event.preventDefault()
    setOpen(false)
    // Wait for the dialog to close and hand scrolling back.
    requestAnimationFrame(() => requestAnimationFrame(() => goTo(id)))
  }

  return (
    <>
      <a className="skip" href="#work" onClick={(e) => goTo('work', e)}>Skip to my work</a>
      <header className="nav">
        <a className="nav-home" href="#top" onClick={(e) => goTo('top', e)}>
          <span className="pop"><span className="logo" aria-hidden="true" />Angad</span>
        </a>
        <nav className="nav-links" aria-label="Main">
          {nav.map(({ label, id }) => (
            <a key={id} href={`#${id}`} onClick={(e) => goTo(id, e)}><span className="pop">{label}</span></a>
          ))}
        </nav>
        <button className="nav-toggle" type="button" onClick={() => setOpen(true)}>Menu</button>
      </header>
      <dialog ref={menu} className="menu" aria-label="Menu" onClose={() => setOpen(false)}>
        <button className="menu-close" type="button" onClick={() => setOpen(false)}>Close</button>
        <nav className="menu-links display" aria-label="Menu">
          {nav.map(({ label, id }) => (
            <a key={id} href={`#${id}`} onClick={follow(id)}>{label}</a>
          ))}
        </nav>
        <p className="menu-more">
          <a href={resumeUrl} target="_blank" rel="noreferrer">Résumé</a>
          {links.map(({ label, href }) => (
            <a key={label} href={href} target="_blank" rel="noreferrer">{label}</a>
          ))}
        </p>
      </dialog>
    </>
  )
}
