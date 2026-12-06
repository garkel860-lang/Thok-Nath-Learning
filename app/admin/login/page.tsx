
'use client';

import { useState, FormEvent } from 'react';

export default function AdminLoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.error || 'Login failed.');
        return;
      }

      window.location.href = '/admin';
    } catch {
      setError('Unable to connect. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{
      minHeight: '100vh',
      display: 'grid',
      placeItems: 'center',
      padding: 20,
      background: '#f4f7f5',
      fontFamily: 'Arial, sans-serif'
    }}>
      <form
        onSubmit={handleSubmit}
        style={{
          width: '100%',
          maxWidth: 400,
          background: 'white',
          padding: 32,
          borderRadius: 16,
          boxShadow: '0 8px 30px rgba(0,0,0,0.08)'
        }}
      >
        <h1 style={{ marginTop: 0, color: '#174d35' }}>
          Thok Nath Learning
        </h1>

        <p style={{ color: '#64748b' }}>
          Administrator Login
        </p>

        <label htmlFor="password">Administrator password</label>

        <input
          id="password"
          type="password"
          value={password}
          onChange={event => setPassword(event.target.value)}
          required
          autoComplete="current-password"
          style={{
            display: 'block',
            width: '100%',
            boxSizing: 'border-box',
            padding: 13,
            marginTop: 10,
            marginBottom: 18,
            border: '1px solid #cbd5e1',
            borderRadius: 8,
            fontSize: 16
          }}
        />

        {error && (
          <p role="alert" style={{ color: '#dc2626' }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: 14,
            background: '#17633f',
            color: 'white',
            border: 0,
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: 16
          }}
        >
          {loading ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}
