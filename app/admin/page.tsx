
import StudentSearch from './student-search';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import {
  ADMIN_COOKIE,
  verifyAdminSession,
} from '../../lib/admin-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  // Protect the dashboard
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;

  if (!verifyAdminSession(token)) {
    redirect('/admin/login');
  }

  // Connect to Supabase using the private server-side key
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return (
      <main style={{ padding: 30, fontFamily: 'Arial' }}>
        <h1>Dashboard configuration error</h1>
        <p>Please check your Supabase environment variables.</p>
      </main>
    );
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  // Retrieve registered learners
  const { data: students, error } = await supabase
    .from('learners')
    .select('id, full_name, email, whatsapp, country, course_name, payment_status, created_at, receipt_path, receipt_submitted_at')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Dashboard database error:', error.message);

    return (
      <main style={{ padding: 30, fontFamily: 'Arial' }}>
        <h1>Unable to load students</h1>
        <p>Please check your database connection and try again.</p>
      </main>
    );
  }

  const learners = students || [];

  const totalStudents = learners.length;
  const paidStudents = learners.filter(
    student => student.payment_status?.toLowerCase() === 'paid'
  ).length;
  const pendingStudents = learners.filter(
    student => student.payment_status?.toLowerCase() === 'pending'
  ).length;
  const rejectedStudents = learners.filter(
    student => student.payment_status?.toLowerCase() === 'rejected'
  ).length;

  const cardStyle = {
    background: 'white',
    padding: 22,
    borderRadius: 12,
    flex: '1 1 180px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
  };

  return (
    <main style={{
      minHeight: '100vh',
      padding: 30,
      background: '#f4f7f5',
      fontFamily: 'Arial, sans-serif',
      color: '#24352b',
    }}>
      <header style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 16,
      }}>
        <div>
          <h1 style={{ color: '#174d35', marginBottom: 5 }}>
            Thok Nath Learning
          </h1>
          <p style={{ marginTop: 0 }}>Administrator Dashboard</p>
        </div>

        <form action="/api/admin/logout" method="POST">
          <button type="submit" style={{
            padding: '11px 20px',
            border: 0,
            borderRadius: 8,
            background: '#991b1b',
            color: 'white',
            cursor: 'pointer',
          }}>
            Log out
          </button>
        </form>
      </header>

      <h2 style={{ marginTop: 35 }}>Overview</h2>

      <section style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 16,
      }}>
        <div style={cardStyle}>
          <p style={{ color: '#64748b' }}>Total students</p>
          <h2>{totalStudents}</h2>
        </div>

        <div style={cardStyle}>
          <p style={{ color: '#64748b' }}>Paid students</p>
          <h2 style={{ color: '#15803d' }}>{paidStudents}</h2>
        </div>

        <div style={cardStyle}>
          <p style={{ color: '#64748b' }}>Pending payments</p>
          <h2 style={{ color: '#b45309' }}>{pendingStudents}</h2>
        </div>

        <div style={cardStyle}>
          <p style={{ color: '#64748b' }}>Rejected payments</p>
          <h2 style={{ color: '#b91c1c' }}>{rejectedStudents}</h2>
        </div>
      </section>

      <section style={{
  marginTop: 35,
  background: 'white',
  padding: 24,
  borderRadius: 12,
}}>
  <h2>Registered students ({totalStudents})</h2>

  <StudentSearch students={learners} />
</section>
    </main>
  );
}
