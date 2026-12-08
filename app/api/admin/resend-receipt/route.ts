
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';

import {
  ADMIN_COOKIE,
  verifyAdminSession,
} from '../../../../lib/admin-auth';

import {
  createReceiptToken,
  hashReceiptToken,
} from '../../../../lib/receipt-token';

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
    const gmailUser = process.env.GMAIL_USER;
    const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;

   if (!supabaseUrl || !supabaseKey || !gmailUser || !gmailAppPassword) {
      return NextResponse.json(
        { error: 'Required server configuration is missing.' },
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
      .select('id, full_name, email, course_name, receipt_path')
      .eq('id', studentId)
      .maybeSingle();

    if (findError || !student) {
      return NextResponse.json(
        { error: 'Student not found.' },
        { status: 404 }
      );
    }

    // Do not issue another upload link if a receipt already exists.
    if (student.receipt_path) {
      return NextResponse.json(
        {
          error: 'This student has already submitted a receipt. Review the existing receipt first.',
        },
        { status: 409 }
      );
    }

    // Generate a new one-time upload token.
    const receiptToken = createReceiptToken();
    const tokenHash = hashReceiptToken(receiptToken);

    const expiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    ).toISOString();

    // Save the new token and its expiry.
    const { data: updatedStudent, error: updateError } = await supabase
      .from('learners')
      .update({
        receipt_upload_token_hash: tokenHash,
        receipt_token_expires_at: expiresAt,
      })
      .eq('id', studentId)
      .is('receipt_path', null)
      .select('id')
      .maybeSingle();

    if (updateError || !updatedStudent) {
      console.error('Receipt token update error:', updateError?.message);

      return NextResponse.json(
        { error: 'Could not generate a new upload link. Please try again.' },
        { status: 500 }
      );
    }

    const uploadUrl =
      `${request.nextUrl.origin}/submit-receipt?token=${encodeURIComponent(receiptToken)}`;

    
    // Send the new upload link to the student.
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailAppPassword,
      },
    });

    try {
      await transporter.sendMail({
        from: `"Thok Nath Learning" <${gmailUser}>`,
        to: student.email,
        subject: `New payment receipt upload link – ${courseConfig.courseName}`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#202820;line-height:1.6">
            <h2>Hello ${escapeHtml(student.full_name || 'Student')}!</h2>

            <p>Your administrator has issued a new payment receipt upload link.</p>

            <p><strong>Course:</strong> ${escapeHtml(student.course_name || courseConfig.courseName)}</p>

            <p>Please use the link below to upload your payment screenshot or PDF receipt.</p>

            <p>
              <a href="${escapeHtml(uploadUrl)}"
                 style="display:inline-block;padding:12px 20px;background:#17633f;color:white;text-decoration:none;border-radius:6px">
                Upload your payment receipt
              </a>
            </p>

            <p>This private upload link expires after 7 days and can only be used once.</p>

            <p>If you have already made your payment, please upload your payment confirmation.</p>

            <p>Best regards,<br>${escapeHtml(courseConfig.courseName)} Team</p>
          </div>
        `,
      });
    } catch (emailError) {
      console.error('Gmail receipt link email error:', emailError);

      // Revoke the new token if the email could not be sent.
      await supabase
        .from('learners')
        .update({
          receipt_upload_token_hash: null,
          receipt_token_expires_at: null,
        })
        .eq('id', studentId)
        .eq('receipt_upload_token_hash', tokenHash);

      return NextResponse.json(
        { error: 'The new upload link was created, but the email could not be sent. Please check your Gmail configuration.' },
        { status: 502 }
      );
    }
    
    return NextResponse.json({
      message: `A new receipt upload link has been sent to ${student.email}.`,
    });

  } catch (error) {
    console.error('Resend receipt link API error:', error);

    return NextResponse.json(
      { error: 'Unable to resend the receipt upload link.' },
      { status: 500 }
    );
  }
}
