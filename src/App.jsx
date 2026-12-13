import Nav from './components/Nav'
import SmoothScroll from './components/SmoothScroll'
import ToneShift from './components/ToneShift'
import About from './sections/About'
import Contact from './sections/Contact'
import Experience from './sections/Experience'
import Hero from './sections/Hero'
import Skills from './sections/Skills'
import Toronto from './sections/Toronto'
import Work from './sections/Work'

export default function App() {
  return (
    <>
      <div className="backdrop" aria-hidden="true" />
      <Nav />
      <div id="smooth-wrapper">
        <main id="smooth-content">
          <SmoothScroll />
          <Hero />
          <Work />
          <Experience />
          <Skills />
          <About />
          <Toronto />
          <Contact />
          <ToneShift />
        </main>
      </div>
    </>
  )
}
