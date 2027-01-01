import { ExternalLink } from 'lucide-react';
import ContactForm from '../components/ContactForm';

const LINKS = [
  { name: 'LinkedIn', url: 'https://linkedin.com/in/kumarkaneelapu' },
  { name: 'GitHub', url: 'https://github.com/kumarreddy7' },
];

const Contact = () => (
  <section className="section wrap contact" id="contact">
    <div>
      <h2>Contact</h2>
      <p className="lead">Have a role, a project or a question? Send a message and I will reply by email.</p>
      <ul className="links">
        {LINKS.map(({ name, url }) => (
          <li key={name}>
            <a href={url} target="_blank" rel="noopener noreferrer">{name} <ExternalLink size={16} aria-hidden="true" /></a>
          </li>
        ))}
      </ul>
    </div>
    <ContactForm />
  </section>
);

export default Contact;
