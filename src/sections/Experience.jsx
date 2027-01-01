import { experience } from '../data/content';

const Experience = () => (
  <section className="section wrap" id="experience">
    <h2>Experience</h2>
    <ol className="jobs">
      {experience.map((job) => (
        <li key={job.company}>
          <p className="job-period">{job.period}</p>
          <div>
            <h3>{job.role}</h3>
            <p className="job-company">{job.company}</p>
            <ul>
              {job.points.map((point) => <li key={point}>{point}</li>)}
            </ul>
          </div>
        </li>
      ))}
    </ol>
  </section>
);

export default Experience;
