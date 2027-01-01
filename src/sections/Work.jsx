import { ArrowRight, Plus } from 'lucide-react';
import results from '../../projects/field-assist/eval/results.json';
import { fieldAssist, plannedProjects } from '../data/content';

const Work = () => (
  <section className="section wrap" id="work">
    <h2>Work</h2>

    <article className="feature">
      <div className="feature-text">
        <h3>Field Assist</h3>
        <p>
          Ask an aircraft engine maintenance question and get the exact passage and page from the FAA handbook. If the handbook
          does not cover it, the answer is &quot;not found&quot; instead of a guess.
        </p>
        <p className="muted">
          Python search API and React client. On {results.answerable} test questions, the right page was among the three shown{' '}
          {results.right_page_in_top_3} times, and the first result was fully correct {results.correct_answers} times.
        </p>
        <div className="actions">
          <a className="button primary" href={fieldAssist.demo}>Open the demo</a>
          <a className="button" href={fieldAssist.source} target="_blank" rel="noopener noreferrer">Source code</a>
        </div>
      </div>

      <form className="try" action={fieldAssist.demo} method="get">
        <label htmlFor="try-question">Try a question</label>
        <div className="try-row">
          <input id="try-question" name="q" maxLength={300} required defaultValue="What protects the oil pump drive if the gears seize?" />
          <button type="submit" className="button primary" aria-label="Ask Field Assist"><ArrowRight size={18} aria-hidden="true" /></button>
        </div>
        <blockquote>
          <p>
            Also shown is the <mark>shaft shear section that causes the shaft to shear</mark> if the pump gears should seize up and
            not turn.
          </p>
          <footer>Page 6-23, Oil Pump</footer>
        </blockquote>
      </form>
    </article>

    <h3 className="next-title">Building next, in this order</h3>
    <ul className="planned">
      {plannedProjects.map((project) => (
        <li key={project.name}>
          <details>
            <summary>
              <span className="planned-name">{project.name}</span>
              <span className="planned-field">{project.field}</span>
              <span className="planned-summary">{project.summary}</span>
              <Plus className="planned-icon" size={20} aria-hidden="true" />
            </summary>
            <dl>
              <div><dt>Problem</dt><dd>{project.problem}</dd></div>
              <div><dt>Plan</dt><dd>{project.plan}</dd></div>
              <div><dt>Done when</dt><dd>{project.doneWhen}</dd></div>
            </dl>
          </details>
        </li>
      ))}
    </ul>
  </section>
);

export default Work;
