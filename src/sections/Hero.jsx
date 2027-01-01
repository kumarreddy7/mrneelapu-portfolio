import HeadsetView from '../components/HeadsetView';

const Hero = () => (
  <section className="hero wrap" id="top">
    <div className="hero-text">
      <h1>Kumar Reddy Neelapu</h1>
      <p className="lead">
        Senior Unity developer. I build games, VR training simulations and AR apps for PC, mobile and Meta Quest.
      </p>
      <div className="actions">
        <a className="button primary" href="#contact">Contact me</a>
        <a className="button" href="#work">See my work</a>
      </div>
      <dl className="facts">
        <div>
          <dt>Now</dt>
          <dd>VR training and Web AR at Spatial Grid</dd>
        </div>
        <div>
          <dt>Before</dt>
          <dd>Live events for CSR2, contributing to over $20M in revenue</dd>
        </div>
        <div>
          <dt>Experience</dt>
          <dd>4+ years in games and XR</dd>
        </div>
      </dl>
    </div>
    <HeadsetView />
  </section>
);

export default Hero;
