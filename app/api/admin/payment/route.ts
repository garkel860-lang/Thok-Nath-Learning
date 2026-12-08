
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';

import {
  ADMIN_COOKIE,
  verifyAdminSession,
} from '../../../../lib/admin-auth';

import { courseConfig } from '../../../../lib/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char] || char);
}

export async function POST(request: NextRequest) {
  try {
    // Verify administrator session
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE)?.value;

    if (!verifyAdminSession(token)) {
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
    const status = body.status;

    if (
      typeof studentId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(studentId)
    ) {
      return NextResponse.json(
        { error: 'Invalid student ID.' },
        { status: 400 }
      );
    }

    if (!['paid', 'pending', 'rejected'].includes(status)) {
      return NextResponse.json(
        { error: 'Invalid payment status.' },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        { error: 'Database configuration is missing.' },
        { status: 503 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    // Find the student
    const { data: student, error: findError } = await supabase
      .from('learners')
      .select('id, full_name, email, course_name, payment_status')
      .eq('id', studentId)
      .single();

    if (findError || !student) {
      return NextResponse.json(
        { error: 'Student not found.' },
        { status: 404 }
      );
    }

    // Update payment status
    const { error: updateError } = await supabase
      .from('learners')
      .update({ payment_status: status })
      .eq('id', studentId);

    if (updateError) {
      console.error('Payment update error:', updateError.message);

      return NextResponse.json(
        { error: 'Could not update payment status.' },
        { status: 500 }
      );
    }

    
    // Send approval email only when status changes to paid
    if (status === 'paid' && student.payment_status !== 'paid') {
      const gmailUser = process.env.GMAIL_USER;
      const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;

      if (!gmailUser || !gmailAppPassword) {
        console.error('Gmail configuration is missing.');

        return NextResponse.json({
          message: 'Payment updated, but Gmail configuration is missing.',
          emailSent: false,
        });
      }

      try {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: gmailUser,
            pass: gmailAppPassword,
          },
        });

        await transporter.sendMail({
          from: `"Thok Nath Learning" <${gmailUser}>`,
          to: student.email,
          subject: `Payment approved – ${courseConfig.courseName}`,
          html: `
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#202820;line-height:1.6">
              <h2>Hello ${escapeHtml(student.full_name || 'Student')}!</h2>
              <p>We are pleased to inform you that your payment has been verified and approved.</p>
              <p><strong>Course:</strong> ${escapeHtml(student.course_name || courseConfig.courseName)}</p>
              <p><strong>Payment status:</strong> PAID</p>
              <p>You are now confirmed as a paid learner of ${escapeHtml(courseConfig.courseName)}.</p>
              <p>Thank you for joining us!</p>
              <p>Best regards,<br>${escapeHtml(courseConfig.courseName)} Team</p>
            </div>
          `,
        });

        console.log('Payment approval email sent successfully.');

        return NextResponse.json({
          message: 'Payment approved and email sent successfully.',
          emailSent: true,
        });
      } catch (emailError) {
        console.error('Gmail payment approval email error:', emailError);

        return NextResponse.json({
          message: 'Payment was updated, but the approval email could not be sent.',
          emailSent: false,
        });
      }
    }


    return NextResponse.json({
      message: 'Payment status updated successfully.',
      emailSent: false,
    });

  } catch (error) {
    console.error('Payment API error:', error);

    return NextResponse.json(
      { error: 'Unable to process payment update.' },
      { status: 500 }
    );
  }
}
