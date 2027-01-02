import { useEffect, useRef, useState } from 'react';
import { keepSound, soundWanted } from './utils/sounds';
import Explore from './components/Explore';
import SkyPanel from './components/SkyPanel';
import ThemeToggle from './components/ThemeToggle';
import WorldView from './components/WorldView';
import Contact from './sections/Contact';
import Experience from './sections/Experience';
import Hero from './sections/Hero';
import Skills from './sections/Skills';
import Work from './sections/Work';
import './App.css';

const SECTIONS = [
  { id: 'work', label: 'Work' },
  { id: 'experience', label: 'Experience' },
  { id: 'skills', label: 'Skills' },
  { id: 'contact', label: 'Contact' },
];

/** Id of the section crossing the middle of the screen. */
function useCurrentSection() {
  const [current, setCurrent] = useState(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        setCurrent((previous) => {
          if (entry.isIntersecting) return entry.target.id;
          return previous === entry.target.id ? null : previous;
        });
      }),
      // A line just under the 3D view on phones, and across the middle when they sit side by side
      { rootMargin: '-50% 0px -49% 0px' },
    );
    SECTIONS.forEach(({ id }) => observer.observe(document.getElementById(id)));
    return () => observer.disconnect();
  }, []);
  return current;
}

function App() {
  const current = useCurrentSection();
  const [sound, setSound] = useState(() => typeof window === 'undefined' || soundWanted());
  const labels = useRef(null); // Names of the islands, which the 3D world moves along with them

  // The browser looks for the #section before React has drawn it, so go there once it exists.
  useEffect(() => {
    const target = SECTIONS.find(({ id }) => `#${id}` === window.location.hash);
    if (target) document.getElementById(target.id).scrollIntoView({ behavior: 'instant' });
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <a className="site-name" href="#top">Kumar Reddy Neelapu</a>
        <nav aria-label="Sections">
          {SECTIONS.map(({ id, label }) => (
            <a key={id} href={`#${id}`} aria-current={current === id ? 'true' : undefined}>{label}</a>
          ))}
        </nav>
        <ThemeToggle />
      </header>
      <WorldView labels={labels} sound={sound} />
      <SkyPanel />
      <Explore labels={labels} sound={sound} onSound={(on) => { keepSound(on); setSound(on); }} />
      <main id="main">
        <Hero />
        <Work />
        <Experience />
        <Skills />
        <Contact />
      </main>
    </>
  );
}

export default App;
