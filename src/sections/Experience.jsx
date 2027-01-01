import { experience } from '../data/content';

const Experience = () => (
  <section id="experience">
    {experience.map((job, index) => (
      <article className="stop job" data-stop={job.id} key={job.id}>
        {index === 0 && <h2>Experience</h2>}
        <h3>{job.role}</h3>
        <p className="job-place">{job.company}<span className="muted">{job.period}</span></p>
        <ul>
          {job.points.map((point) => <li key={point}>{point}</li>)}
        </ul>
      </article>
    ))}
  </section>
);

export default Experience;
