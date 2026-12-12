import { useRef } from 'react'
import character from '../assets/character.webp'
import characterSmall from '../assets/character-600.webp'
import Contours from '../components/Contours'
import { greetings, resumeUrl } from '../content'
import { goTo, gsap, MOTION_OK, prefersReduced, useGSAP } from '../lib/motion'

const SEEN = 'intro-seen'
// The same condition as the stacked hero in index.css.
const STACKED = '(max-width: 760px) and (min-height: 501px), (max-width: 1100px) and (orientation: portrait)'
const words = [...greetings, 'Hello']
const picture = {
  src: character,
  srcSet: `${characterSmall} 600w, ${character} 1024w`,
  sizes: '(orientation: portrait) 80vw, 38vw',
  width: 1024,
  height: 1536,
}

export default function Hero() {
  const root = useRef(null)

  useGSAP((_, contextSafe) => {
    const q = gsap.utils.selector(root)
    const navBar = document.querySelector('.nav')
    let intro
    let gone = false
    // Any input hurries the intro along instead of cutting it off.
    const hurry = () => intro?.timeScale(3.5)
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown']
    const stopListening = () => events.forEach((e) => window.removeEventListener(e, hurry))

    if (!prefersReduced() && !sessionStorage.getItem(SEEN) && window.scrollY < 10 && !location.hash) {
      const hello = q('.hello-word')[0]
      const flyer = q('.intro-flyer')[0]
      const rest = [q('.hello-rest'), q('.hero-blurb'), navBar]
      gsap.set([hello, ...rest, q('.character-body')], { autoAlpha: 0 })
      gsap.set(q('.intro-veil'), { autoAlpha: 1 })
      gsap.set(q('.hero-name i'), { yPercent: 125 })

      const play = contextSafe(() => {
        // React's development mode mounts twice; only the mount that is still here may play.
        if (gone) return
        // Measured when the flight starts, so a resize or a late font cannot throw it off.
        const flight = () => {
          const from = flyer.getBoundingClientRect()
          const to = hello.getBoundingClientRect()
          return { x: to.left - from.left, y: to.top - from.top, scale: to.width / from.width }
        }
        const land = 1.45
        intro = gsap.timeline({
          onComplete: () => {
            sessionStorage.setItem(SEEN, '1')
            stopListening()
          },
        })
          // The greetings roll past in the dark and settle on "Hello".
          .to(q('.intro-reel'), { autoAlpha: 1, duration: 0.25, ease: 'none' }, 0)
          .to(q('.intro-words'), { yPercent: (-100 * (words.length - 1)) / words.length, duration: land, ease: 'sine.inOut' }, 0)
          .set(q('.intro-reel'), { autoAlpha: 0 }, land)
          .set(flyer, { autoAlpha: 1 }, land)
          // "Hello" flies off to start the sentence. It only ever shrinks, so it stays sharp.
          .to(flyer, {
            x: () => flight().x, y: () => flight().y, scale: () => flight().scale,
            duration: 0.9, ease: 'power2.inOut',
          }, land)
          .to(flyer, { color: '#ffb0c4', duration: 0.5, ease: 'none' }, land + 0.4)
          // Two eyes open in the dark, then the light comes up on everything else.
          .fromTo(q('.character-eyes'), { autoAlpha: 1, scaleY: 0 }, { scaleY: 1, duration: 0.45, ease: 'back.out(1.6)' }, land + 0.55)
          .to(q('.intro-veil'), { autoAlpha: 0, duration: 1, ease: 'sine.inOut' }, land + 0.75)
          .to(q('.character-body'), { autoAlpha: 1, duration: 0.8, ease: 'sine.inOut' }, land + 0.75)
          .to(q('.hero-name i'), { yPercent: 0, duration: 1.1, stagger: 0.08 }, land + 0.7)
          .set(flyer, { autoAlpha: 0 }, land + 0.91)
          .set(hello, { autoAlpha: 1 }, land + 0.91)
          .to(rest, { autoAlpha: 1, duration: 0.7, ease: 'sine.out' }, land + 0.95)
          .set(q('.character-eyes'), { autoAlpha: 0 }, land + 1.75)
        events.forEach((e) => window.addEventListener(e, hurry, { passive: true }))
      })

      // Wait for the letterforms and the character, but never for long.
      Promise.race([
        Promise.all([
          ...words.map((text) => document.fonts.load('600 80px "Anek Latin Variable", "Anek Namaste", "Commissioner Variable"', text)),
          q('.character-body')[0].decode(),
        ]),
        new Promise((resolve) => setTimeout(resolve, 900)),
      ]).then(play, play)
    }

    const mm = gsap.matchMedia()
    mm.add({ moves: MOTION_OK, stacked: STACKED }, ({ conditions }) => {
      if (!conditions.moves || conditions.stacked) return
      // As you leave, the two names part and the character steps forward.
      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
      })
        .to(q('.first'), { xPercent: -5 }, 0)
        .to(q('.last'), { xPercent: 2.5 }, 0)
        .to(q('.character-drift'), { scale: 1.14, yPercent: 10 }, 0)
    })

    return () => {
      gone = true
      stopListening()
    }
  }, { scope: root })

  return (
    <section ref={root} id="top" className="hero" data-tone="teal" aria-label="Introduction">
      <Contours />
      <div className="intro-veil" aria-hidden="true" />
      <div className="intro display" aria-hidden="true">
        <div className="intro-reel">
          <div className="intro-words">{words.map((word) => <span key={word}>{word}</span>)}</div>
        </div>
        <span className="intro-flyer">Hello</span>
      </div>
      <p className="hello display">
        <span className="hello-word">Hello</span><span className="hello-rest">, I’m</span>
      </p>
      <h1 className="hero-name display">
        <span className="first"><i>Angad</i></span>{' '}
        <span className="last"><i>Ahluwalia</i></span>
      </h1>
      <div className="character-drift">
        <div className="character">
          <img {...picture} className="character-body" alt="Angad’s character: a small robot in a teal hoodie with glowing pink eyes" fetchPriority="high" />
          <img {...picture} className="character-eyes" alt="" aria-hidden="true" />
        </div>
      </div>
      <div className="hero-blurb">
        <p>I’m a full-stack developer in Toronto with 3+ years of experience. Right now I automate QA at FGF Brands.</p>
        <p className="actions">
          <a className="button" href="#work" onClick={(e) => goTo('work', e)}>See my work</a>
          <a className="link" href={resumeUrl} target="_blank" rel="noreferrer">Read my résumé</a>
        </p>
      </div>
    </section>
  )
}
