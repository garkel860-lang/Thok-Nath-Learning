'use client';

import { FormEvent, useState } from 'react';

type FormState = { fullName: string; email: string; whatsapp: string; country: string; };
const initial: FormState = { fullName: '', email: '', whatsapp: '', country: '' };

export default function RegistrationForm() {
  const [form, setForm] = useState<FormState>(initial);
  const [status, setStatus] = useState<'idle'|'loading'|'success'|'error'>('idle');
  const [message, setMessage] = useState('');
  const update = (key: keyof FormState, value: string) => setForm(old => ({ ...old, [key]: value }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setStatus('loading'); setMessage('');
    try {
      const response = await fetch('/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Registration could not be completed. Please try again.');
      setStatus('success'); setMessage(data.message || 'Registration successful. Check your email for the next steps.'); setForm(initial);
    } catch (error) {
      setStatus('error'); setMessage(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    }
  }

  return <div className="form-card">
    <div className="card-top"><div><p className="section-kicker">NEW STUDENT</p><h3>Register now</h3></div><span className="step-pill">STEP 01 / 01</span></div>
    <form onSubmit={submit} className="registration-form">
      <label>Full name <span>*</span><input required minLength={2} maxLength={100} autoComplete="name" placeholder="Enter your full name" value={form.fullName} onChange={e => update('fullName', e.target.value)} /></label>
      <label>Email address <span>*</span><input required type="email" maxLength={254} autoComplete="email" placeholder="you@example.com" value={form.email} onChange={e => update('email', e.target.value)} /></label>
      <label>WhatsApp number <span>*</span><input required type="tel" maxLength={30} autoComplete="tel" placeholder="Include your country code, e.g. +251..." value={form.whatsapp} onChange={e => update('whatsapp', e.target.value)} /></label>
      <label>Country <span>*</span><input required maxLength={80} autoComplete="country-name" placeholder="Where are you joining from?" value={form.country} onChange={e => update('country', e.target.value)} /></label>
      <label className="consent"><input required type="checkbox" /> <span>I confirm that these details are correct and agree to be contacted about this course.</span></label>
      <button className="submit-button" type="submit" disabled={status === 'loading'}>{status === 'loading' ? 'Submitting registration…' : 'Submit registration'} <span>↗</span></button>
      {message && <p role="status" className={`form-message ${status}`}>{message}</p>}
      <p className="form-footnote">After registering, check your inbox (and spam folder) for your course fee, payment instructions and Zoom details.</p>
    </form>
  </div>;
}
