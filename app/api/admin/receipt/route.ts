
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient } from '@supabase/supabase-js';
import {
  ADMIN_COOKIE,
  verifyAdminSession,
} from '../../../../lib/admin-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    // Verify administrator session
    const cookieStore = await cookies();
    const session = cookieStore.get(ADMIN_COOKIE)?.value;

    if (!verifyAdminSession(session)) {
      return NextResponse.json(
        { error: 'Unauthorized. Please log in again.' },
        { status: 401 }
      );
    }

    // Check request origin
    const origin = request.headers.get('origin');

    if (origin && origin !== new URL(request.url).origin) {
      return NextResponse.json(
        { error: 'Invalid request origin.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const studentId = body.studentId;

    // Validate student ID
    if (
      typeof studentId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(studentId)
    ) {
      return NextResponse.json(
        { error: 'Invalid student ID.' },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      console.error('Missing Supabase configuration.');

      return NextResponse.json(
        { error: 'Receipt service is unavailable.' },
        { status: 503 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    // Find the student's private receipt
    const { data: student, error } = await supabase
      .from('learners')
      .select('receipt_path')
      .eq('id', studentId)
      .maybeSingle();

    if (error) {
      console.error('Receipt lookup error:', error.message);

      return NextResponse.json(
        { error: 'Could not retrieve receipt information.' },
        { status: 500 }
      );
    }

    if (!student?.receipt_path) {
      return NextResponse.json(
        { error: 'This student has not submitted a receipt.' },
        { status: 404 }
      );
    }

    // Generate a private link that expires after 2 minutes
    const { data: signedUrlData, error: signedUrlError } =
      await supabase.storage
        .from('payment-receipts')
        .createSignedUrl(student.receipt_path, 120);

    if (signedUrlError || !signedUrlData?.signedUrl) {
      console.error('Signed URL error:', signedUrlError?.message);

      return NextResponse.json(
        { error: 'Could not open this receipt. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      url: signedUrlData.signedUrl,
    });

  } catch (error) {
    console.error('Admin receipt route error:', error);

    return NextResponse.json(
      { error: 'Unable to process this request.' },
      { status: 500 }
    );
  }
}
