import React from 'react';
import Dashboard from './Dashboard';
import Projects from './Projects';
import Experience from './Experience';
import Skills from './Skills';
import XRShowcase from './XRShowcase';
import Connect from './Connect';
import WhatIBuild from './WhatIBuild';
import './Home.css';

const Home = () => {
  return (
    <div className="home-scroll-container">
      <section id="dashboard" className="scroll-section">
        <Dashboard />
      </section>
      <section id="what-i-build" className="scroll-section">
        <WhatIBuild />
      </section>
      <section id="projects" className="scroll-section">
        <Projects />
      </section>
      <section id="experience" className="scroll-section">
        <Experience />
      </section>
      <section id="skills" className="scroll-section">
        <Skills />
      </section>
      <section id="xr" className="scroll-section">
        <XRShowcase />
      </section>
      <section id="connect" className="scroll-section connect-scroll-override">
        <Connect />
      </section>
    </div>
  );
};

export default Home;
