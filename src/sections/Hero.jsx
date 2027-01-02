import { useView } from '../utils/view';

const Hero = () => {
  const simple = useView() === 'simple';
  return (
    <section className="stop hero" id="top" data-stop="start">
      <h1>Kumar Reddy Neelapu</h1>
      <p className="lead">
        Senior Unity developer who also builds full-stack and AI products. Games, VR training, a voice interview platform and more.
      </p>
      <div className="actions">
        <a className="button primary" href="#contact">Contact me</a>
        <a className="button" href="#work">See my work</a>
      </div>
      <p className="hero-note muted">
        4+ years in games and XR. <span className="needs-world">Each island is a part of my work. {simple ? 'Pick one to go there.' : 'Pick one to go there, or drag to look around.'}</span>
      </p>
    </section>
  );
};

export default Hero;
