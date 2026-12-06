
'use client';

import { useState, FormEvent } from 'react';

export default function ReceiptUploadForm({
  token,
}: {
  token: string;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');

    if (!file) {
      setMessage('Please select your payment receipt.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage('Your file must not exceed 5 MB.');
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('receipt', file);
      formData.append('token', token);

      const response = await fetch('/api/submit-receipt', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Upload failed.');
      }

      setSuccess(true);
      setMessage(result.message || 'Receipt submitted successfully.');
      setFile(null);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Something went wrong.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section style={{
      width: '100%',
      maxWidth: 480,
      background: 'white',
      padding: 30,
      borderRadius: 16,
      boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
      boxSizing: 'border-box',
    }}>
      <h1 style={{ color: '#174d35' }}>
        Thok Nath Learning
      </h1>

      <h2>Submit your payment receipt</h2>

      {success ? (
        <div>
          <p style={{ color: '#15803d', fontWeight: 'bold' }}>
            {message}
          </p>
          <p>Thank you. Your receipt has been submitted for verification.</p>
        </div>
      ) : (
        <>
          <p style={{ color: '#64748b', lineHeight: 1.6 }}>
            Upload a clear screenshot or PDF of your payment confirmation.
            Your administrator will review it.
          </p>

          <form onSubmit={submit}>
            <label style={{
              display: 'block',
              margin: '20px 0',
              fontWeight: 'bold',
            }}>
              Choose payment receipt

              <input
                type="file"
                accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                required
                onChange={event =>
                  setFile(event.target.files?.[0] || null)
                }
                style={{
                  display: 'block',
                  width: '100%',
                  marginTop: 12,
                }}
              />
            </label>

            <p style={{ color: '#64748b', fontSize: 13 }}>
              Accepted formats: JPG, PNG and PDF. Maximum size: 5 MB.
            </p>

            {message && (
              <p role="alert" style={{ color: '#b91c1c' }}>
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || !token}
              style={{
                width: '100%',
                padding: 14,
                background: '#17633f',
                color: 'white',
                border: 0,
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 16,
              }}
            >
              {loading ? 'Uploading receipt...' : 'Submit receipt'}
            </button>
          </form>

          {!token && (
            <p style={{ color: '#b91c1c' }}>
              This upload link is missing its security token. Please use
              the link from your registration email.
            </p>
          )}
        </>
      )}
    </section>
  );
}
