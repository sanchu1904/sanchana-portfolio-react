import { useRef, useState } from 'react'

const initialForm = { name: '', email: '', subject: '', message: '', website: '' }
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function ContactForm() {
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState({ type: '', text: '' })
  const [submitting, setSubmitting] = useState(false)
  const startedAtRef = useRef(Date.now())

  const validate = () => {
    const next = {}
    if (form.name.trim().length < 2) next.name = 'Enter your name (at least 2 characters).'
    if (!EMAIL_RE.test(form.email.trim())) next.email = 'Enter a valid email address.'
    if (form.subject.trim().length < 3) next.subject = 'Enter a subject (at least 3 characters).'
    if (form.message.trim().length < 10) next.message = 'Enter a message (at least 10 characters).'
    return next
  }

  const onChange = e => {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: value }))
    if (errors[name]) setErrors(err => ({ ...err, [name]: '' }))
    if (status.type === 'error') setStatus({ type: '', text: '' })
  }

  const onSubmit = async e => {
    e.preventDefault()
    const clientErrors = validate()
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors)
      setStatus({ type: 'error', text: 'Please check the highlighted fields below.' })
      return
    }

    setSubmitting(true)
    setStatus({ type: '', text: '' })
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          subject: form.subject.trim(),
          message: form.message.trim(),
          website: form.website,
          formStartedAt: startedAtRef.current,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (data.fields) setErrors(data.fields)
        setStatus({ type: 'error', text: data.error || 'Could not send message. Please try again.' })
        return
      }
      setForm(initialForm)
      setErrors({})
      startedAtRef.current = Date.now()
      setStatus({
        type: 'success',
        text: 'Message sent successfully! Thank you for reaching out — I will get back to you soon.',
      })
    } catch {
      setStatus({
        type: 'error',
        text: 'Unable to reach the message server right now. Please try again shortly or use Send an email.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="contact-form" onSubmit={onSubmit} noValidate>
      <div className="cf-row">
        <div className="cf-field">
          <label htmlFor="cf-name">Name</label>
          <input
            id="cf-name"
            name="name"
            type="text"
            maxLength={100}
            autoComplete="name"
            placeholder="Your full name"
            value={form.name}
            onChange={onChange}
            aria-invalid={Boolean(errors.name)}
          />
          {errors.name && <span className="cf-err">{errors.name}</span>}
        </div>
        <div className="cf-field">
          <label htmlFor="cf-email">Email</label>
          <input
            id="cf-email"
            name="email"
            type="email"
            maxLength={180}
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={onChange}
            aria-invalid={Boolean(errors.email)}
          />
          {errors.email && <span className="cf-err">{errors.email}</span>}
        </div>
      </div>

      <div className="cf-field">
        <label htmlFor="cf-subject">Subject</label>
        <input
          id="cf-subject"
          name="subject"
          type="text"
          maxLength={160}
          placeholder="What is this about?"
          value={form.subject}
          onChange={onChange}
          aria-invalid={Boolean(errors.subject)}
        />
        {errors.subject && <span className="cf-err">{errors.subject}</span>}
      </div>

      <div className="cf-field">
        <label htmlFor="cf-message">Message</label>
        <textarea
          id="cf-message"
          name="message"
          rows={5}
          maxLength={4000}
          placeholder="Write your message here..."
          value={form.message}
          onChange={onChange}
          aria-invalid={Boolean(errors.message)}
        />
        {errors.message && <span className="cf-err">{errors.message}</span>}
      </div>

      {/* Honeypot anti-spam field (hidden from real visitors) */}
      <div className="cf-hp" aria-hidden="true">
        <label htmlFor="cf-website">Website</label>
        <input
          id="cf-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={form.website}
          onChange={onChange}
        />
      </div>

      {status.text && (
        <div className={`cf-alert ${status.type}`} role="status" aria-live="polite">
          <i className={`fas fa-${status.type === 'success' ? 'circle-check' : 'circle-exclamation'}`} aria-hidden="true" />
          <span>{status.text}</span>
        </div>
      )}

      <div className="cf-actions">
        <button className="btn red cf-submit" type="submit" disabled={submitting}>
          <i className={`fas fa-${submitting ? 'spinner fa-spin' : 'paper-plane'}`} aria-hidden="true" />
          {submitting ? 'Sending...' : 'Send message'}
        </button>
      </div>
    </form>
  )
}
