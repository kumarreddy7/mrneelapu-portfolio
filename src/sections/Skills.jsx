import { skills } from '../data/content';

const Skills = () => (
  <section className="stop" id="skills" data-stop="skills">
    <h2>Skills</h2>
    <dl className="skills">
      {skills.map(({ area, detail, tools }) => (
        <div key={area}>
          <dt>{area}</dt>
          <dd>
            <p>{detail}</p>
            <p className="muted">{tools.join(', ')}</p>
          </dd>
        </div>
      ))}
    </dl>
  </section>
);

export default Skills;
