import { ArrowRight, LockKeyhole, Plus } from 'lucide-react';
import { plannedProjects, projects } from '../data/content';

const isOutside = (url) => url.startsWith('http');

const QuestionBox = ({ question, demo }) => (
  <form className="try" action={demo} method="get">
    <label htmlFor="try-question">Try a question</label>
    <div className="try-row">
      <input id="try-question" name="q" maxLength={300} required defaultValue={question} />
      <button type="submit" className="button primary" aria-label="Ask Field Assist"><ArrowRight size={20} aria-hidden="true" /></button>
    </div>
  </form>
);

const Project = ({ project, first }) => {
  const { id, name, summary, detail, more, stack, links, question, video, private: isPrivate } = project;
  return (
    <article className="stop" data-stop={id}>
      {first && <h2>Work</h2>}
      <h3>{name}</h3>
      <p>{summary}</p>
      {question && <QuestionBox question={question} demo={links[0].url} />}
      {detail && <p>{detail}</p>}
      {video && (
        <video className="clip" src={video.src} poster={video.poster} aria-label={video.label} controls playsInline preload="none" />
      )}
      {stack && <p className="muted">{stack}</p>}
      {isPrivate && (
        <p className="private muted"><LockKeyhole size={18} aria-hidden="true" /> Ask me for a walkthrough.</p>
      )}
      {more && (
        <details className="more">
          <summary>How it is built <Plus size={20} aria-hidden="true" /></summary>
          <ul>{more.map((point) => <li key={point}>{point}</li>)}</ul>
        </details>
      )}
      {links && (
        <div className="actions">
          {links.map(({ label, url, main }) => (
            <a key={url} className={`button ${main ? 'primary' : ''}`} href={url} {...(isOutside(url) && { target: '_blank', rel: 'noopener noreferrer' })}>
              {label}
            </a>
          ))}
        </div>
      )}
    </article>
  );
};

const Work = () => (
  <section id="work">
    {projects.map((project, index) => <Project key={project.id} project={project} first={index === 0} />)}

    <article className="stop" data-stop="next">
      <h3>Building next, in this order</h3>
      <ul className="planned">
        {plannedProjects.map((project) => (
          <li key={project.name}>
            <details>
              <summary>
                <span>
                  <strong>{project.name}</strong>
                  <span className="muted">{project.field}</span>
                </span>
                <Plus size={22} aria-hidden="true" />
              </summary>
              <p>{project.summary}</p>
              <dl>
                <div><dt>Built with</dt><dd>{project.stack}</dd></div>
                <div><dt>Plan</dt><dd>{project.plan}</dd></div>
                <div><dt>Done when</dt><dd>{project.doneWhen}</dd></div>
              </dl>
            </details>
          </li>
        ))}
      </ul>
    </article>
  </section>
);

export default Work;
