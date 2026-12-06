'use client';

import { useState } from 'react';

type Student = {
  id: string;
  full_name: string;
  email: string;
  whatsapp: string | null;
  country: string | null;
  course_name: string | null;
  payment_status: string | null;
  created_at: string | null;
  receipt_path: string | null;
  receipt_submitted_at: string | null;
};

export default function StudentSearch({
  students,
}: {
  students: Student[];
}) {
  const [search, setSearch] = useState('');
  const [loadingId, setLoadingId] = useState('');
  const [loadingReceiptId, setLoadingReceiptId] = useState('');
  const [resendingId, setResendingId] = useState('');
  const [message, setMessage] = useState('');

  const query = search.toLowerCase().trim();

  const filteredStudents = students.filter(student => (
    student.full_name?.toLowerCase().includes(query) ||
    student.email?.toLowerCase().includes(query) ||
    student.whatsapp?.toLowerCase().includes(query) ||
    student.country?.toLowerCase().includes(query)
  ));

  async function updatePayment(studentId: string, status: string) {
    const confirmation = window.confirm(
      `Are you sure you want to change this student's payment status to ${status.toUpperCase()}?`
    );

    if (!confirmation) return;

    setLoadingId(studentId);
    setMessage('');

    try {
      const response = await fetch('/api/admin/payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ studentId, status }),
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error || 'Could not update payment.');
        return;
      }

      setMessage(result.message || 'Payment updated.');

      window.location.reload();
    } catch {
      setMessage('Connection error. Please try again.');
    } finally {
      setLoadingId('');
    }
  }

  async function viewReceipt(studentId: string) {
    setLoadingReceiptId(studentId);
    setMessage('');

    const newTab = window.open('about:blank', '_blank');

    if (!newTab) {
      setMessage('Please allow pop-ups in your browser to view receipts.');
      setLoadingReceiptId('');
      return;
    }

    newTab.opener = null;

    try {
      const response = await fetch('/api/admin/receipt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ studentId }),
      });

      const result = await response.json();

      if (!response.ok) {
        newTab.close();
        setMessage(result.error || 'Could not open receipt.');
        return;
      }

      if (!result.url || typeof result.url !== 'string') {
        newTab.close();
        setMessage('The receipt link could not be generated.');
        return;
      }

      newTab.location.href = result.url;

    } catch {
      newTab.close();
      setMessage('Connection error. Please try again.');
    } finally {
      setLoadingReceiptId('');
    }
  }

  async function resendReceiptLink(studentId: string) {
    const confirmation = window.confirm(
      'Send a new payment receipt upload link to this student? Any previous upload link will stop working.'
    );

    if (!confirmation) return;

    setResendingId(studentId);
    setMessage('');

    try {
      const response = await fetch('/api/admin/resend-receipt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ studentId }),
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error || 'Could not resend the upload link.');
        return;
      }

      setMessage(result.message || 'A new upload link has been sent.');

    } catch {
      setMessage('Connection error. Please try again.');
    } finally {
      setResendingId('');
    }
  }

  return (
    <div>
      <div style={{
        display: 'flex',
        gap: 10,
        flexWrap: 'wrap',
        marginBottom: 15,
      }}>
        <input
          type="text"
          placeholder="Search by name, email, phone or country..."
          value={search}
          onChange={event => setSearch(event.target.value)}
          style={{
            flex: '1 1 280px',
            padding: 13,
            border: '1px solid #cbd5e1',
            borderRadius: 8,
            fontSize: 16,
          }}
        />

        <button
          type="button"
          onClick={() => setSearch('')}
          style={{
            padding: '12px 20px',
            background: '#e5e7eb',
            color: '#333',
            border: 0,
            borderRadius: 8,
            cursor: 'pointer',
          }}
        >
          Clear
        </button>
      </div>

      {message && (
        <p role="status" style={{ color: '#17633f' }}>
          {message}
        </p>
      )}

      <p style={{ color: '#64748b' }}>
        Showing {filteredStudents.length} of {students.length} students
      </p>

      {filteredStudents.length === 0 ? (
        <p>No matching students found.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            minWidth: 1200,
            textAlign: 'left',
          }}>
            <thead>
              <tr style={{ background: '#f1f5f2' }}>
                {[
                  'Student',
                  'Email',
                  'WhatsApp',
                  'Country',
                  'Course',
                  'Payment status',
                  'Receipt',
                  'Registration date',
                  'Actions',
                ].map(heading => (
                  <th key={heading} style={headerStyle}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filteredStudents.map(student => (
                <tr key={student.id}>
                  <td style={cellStyle}>{student.full_name}</td>
                  <td style={cellStyle}>{student.email}</td>
                  <td style={cellStyle}>{student.whatsapp || '—'}</td>
                  <td style={cellStyle}>{student.country || '—'}</td>
                  <td style={cellStyle}>{student.course_name || '—'}</td>

                  <td style={cellStyle}>
                    <strong
                      style={{
                        color:
                          student.payment_status === 'paid'
                            ? '#15803d'
                            : student.payment_status === 'rejected'
                              ? '#b91c1c'
                              : '#b45309',
                      }}
                    >
                      {(student.payment_status || 'pending').toUpperCase()}
                    </strong>
                  </td>

                  <td style={cellStyle}>
                    {student.receipt_path ? (
                      <div>
                        <strong style={{ color: '#15803d' }}>
                          Submitted
                        </strong>

                        {student.receipt_submitted_at && (
                          <p style={{
                            fontSize: 12,
                            color: '#64748b',
                            margin: '5px 0',
                          }}>
                            {new Date(
                              student.receipt_submitted_at
                            ).toLocaleDateString()}
                          </p>
                        )}

                        <button
                          type="button"
                          disabled={loadingReceiptId === student.id}
                          onClick={() => viewReceipt(student.id)}
                          style={buttonStyle('#17633f')}
                        >
                          {loadingReceiptId === student.id
                            ? 'Opening...'
                            : 'View Receipt'}
                        </button>
                      </div>
                    ) : (
                      <div>
                        <span style={{ color: '#b45309' }}>
                          Not submitted
                        </span>

                        <button
                          type="button"
                          disabled={resendingId === student.id}
                          onClick={() => resendReceiptLink(student.id)}
                          style={{
                            ...buttonStyle('#2563eb'),
                            marginTop: 8,
                          }}
                        >
                          {resendingId === student.id
                            ? 'Sending...'
                            : 'Resend Upload Link'}
                        </button>
                      </div>
                    )}
                  </td>

                  <td style={cellStyle}>
                    {student.created_at
                      ? new Date(student.created_at).toLocaleDateString()
                      : '—'}
                  </td>

                  <td style={cellStyle}>
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      minWidth: 125,
                    }}>
                      <button
                        type="button"
                        disabled={
                          loadingId === student.id ||
                          student.payment_status === 'paid'
                        }
                        onClick={() => updatePayment(student.id, 'paid')}
                        style={buttonStyle('#15803d')}
                      >
                        {loadingId === student.id
                          ? 'Updating...'
                          : 'Mark Paid'}
                      </button>

                      <button
                        type="button"
                        disabled={
                          loadingId === student.id ||
                          student.payment_status === 'pending'
                        }
                        onClick={() => updatePayment(student.id, 'pending')}
                        style={buttonStyle('#b45309')}
                      >
                        Mark Pending
                      </button>

                      <button
                        type="button"
                        disabled={
                          loadingId === student.id ||
                          student.payment_status === 'rejected'
                        }
                        onClick={() => updatePayment(student.id, 'rejected')}
                        style={buttonStyle('#b91c1c')}
                      >
                        Reject Payment
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const headerStyle = {
  padding: 13,
  borderBottom: '1px solid #ddd',
};

const cellStyle = {
  padding: 13,
  borderBottom: '1px solid #eee',
  verticalAlign: 'top' as const,
};

function buttonStyle(background: string) {
  return {
    padding: '8px 10px',
    background,
    color: 'white',
    border: 0,
    borderRadius: 6,
    cursor: 'pointer',
    fontSize: 12,
  };
}