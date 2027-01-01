import { useRef, useState } from 'react';

// Web3Forms keys are public by design. They only allow sending to the owner's inbox.
const ACCESS_KEY = '6811a1eb-e595-4c49-9c7f-86d8833d4aa4';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FIELDS = [
  { name: 'name', label: 'Your name', autoComplete: 'name', missing: 'Enter your name.' },
  { name: 'email', label: 'Your email', type: 'email', autoComplete: 'email', missing: 'Enter your email.' },
  { name: 'message', label: 'Message', multiline: true, missing: 'Write a message.' },
];

function findErrors(values) {
  const errors = {};
  FIELDS.forEach(({ name, missing }) => {
    if (!values[name].trim()) errors[name] = missing;
  });
  if (!errors.email && !EMAIL.test(values.email.trim())) errors.email = 'Enter a full email address, like name@example.com.';
  return errors;
}

const ContactForm = () => {
  const formRef = useRef(null);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ state: 'idle' });

  const handleSubmit = async (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(formRef.current));
    const found = findErrors(values);
    setErrors(found);
    const firstInvalid = FIELDS.find(({ name }) => found[name]);
    if (firstInvalid) {
      setStatus({ state: 'idle' });
      formRef.current.elements[firstInvalid.name].focus();
      return;
    }

    setStatus({ state: 'sending' });
    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ access_key: ACCESS_KEY, ...values }),
      });
      const result = await response.json();
      if (!result.success) {
        setStatus({ state: 'failed', text: 'Your message was not sent. Try again, or reach me on LinkedIn.' });
        return;
      }
      formRef.current.reset();
      setStatus({ state: 'sent', text: 'Message sent. I will reply by email.' });
    } catch {
      setStatus({ state: 'failed', text: 'Your message was not sent. Check your connection and try again.' });
    }
  };

  const clearError = (name) => {
    if (errors[name]) setErrors({ ...errors, [name]: undefined });
  };

  return (
    <form ref={formRef} className="contact-form" onSubmit={handleSubmit} noValidate>
      {FIELDS.map(({ name, label, multiline, type, autoComplete }) => {
        const Field = multiline ? 'textarea' : 'input';
        return (
          <div className="field" key={name}>
            <label htmlFor={name}>{label}</label>
            <Field
              id={name}
              name={name}
              type={type}
              autoComplete={autoComplete}
              required
              rows={multiline ? 5 : undefined}
              aria-invalid={Boolean(errors[name])}
              aria-describedby={errors[name] ? `${name}-error` : undefined}
              onChange={() => clearError(name)}
            />
            {errors[name] && <p className="field-error" id={`${name}-error`}>{errors[name]}</p>}
          </div>
        );
      })}
      <input type="checkbox" name="botcheck" className="trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button type="submit" className="button primary" disabled={status.state === 'sending'}>
        {status.state === 'sending' ? 'Sending' : 'Send message'}
      </button>
      <p className={`form-status ${status.state}`} role="status">{status.text}</p>
    </form>
  );
};

export default ContactForm;
