
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';
import { randomUUID } from 'crypto';
import {
  hashReceiptToken,
  isValidReceiptToken,
} from '../../../lib/receipt-token';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BUCKET = 'payment-receipts';
const MAX_FILE_SIZE = 5 * 1024 * 1024;

function detectFileType(buffer: Buffer): {
  extension: string;
  contentType: string;
} | null {
  // JPEG signature
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { extension: 'jpg', contentType: 'image/jpeg' };
  }

  // PNG signature
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    )
  ) {
    return { extension: 'png', contentType: 'image/png' };
  }

  // PDF signature
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString() === '%PDF-') {
    return { extension: 'pdf', contentType: 'application/pdf' };
  }

  return null;
}

export async function POST(request: NextRequest) {
  let uploadedPath = '';

  try {
    // Check request origin
    const origin = request.headers.get('origin');

    if (origin && origin !== new URL(request.url).origin) {
      return NextResponse.json(
        { error: 'Invalid request origin.' },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const token = formData.get('token');
    const file = formData.get('receipt');

    if (
      typeof token !== 'string' ||
      !isValidReceiptToken(token)
    ) {
      return NextResponse.json(
        { error: 'Invalid upload link. Please use the link in your registration email.' },
        { status: 400 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'Please select a payment receipt.' },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'Your file must be greater than 0 bytes and no larger than 5 MB.' },
        { status: 400 }
      );
    }

    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const fileType = detectFileType(fileBuffer);

    if (!fileType) {
      return NextResponse.json(
        { error: 'Invalid file. Please upload a genuine JPG, PNG, or PDF receipt.' },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      console.error('Missing Supabase configuration.');

      return NextResponse.json(
        { error: 'Receipt service is temporarily unavailable.' },
        { status: 503 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const tokenHash = hashReceiptToken(token);
    const now = new Date().toISOString();

    // Find a student with a valid, unused upload token.
    const { data: student, error: lookupError } = await supabase
      .from('learners')
      .select('id, full_name, email, course_name, receipt_path')
      .eq('receipt_upload_token_hash', tokenHash)
      .gt('receipt_token_expires_at', now)
      .maybeSingle();

    if (lookupError) {
      console.error('Receipt token lookup error:', lookupError.message);

      return NextResponse.json(
        { error: 'Unable to verify your upload link. Please try again.' },
        { status: 500 }
      );
    }

    if (!student || student.receipt_path) {
      return NextResponse.json(
        { error: 'This upload link is invalid, expired, or has already been used.' },
        { status: 410 }
      );
    }

    // Create a private, unpredictable storage path.
    const storagePath = `${student.id}/${randomUUID()}.${fileType.extension}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(storagePath, fileBuffer, {
        contentType: fileType.contentType,
        upsert: false,
      });

    if (uploadError) {
      console.error('Receipt storage error:', uploadError.message);

      return NextResponse.json(
        { error: 'Could not save your receipt. Please try again.' },
        { status: 500 }
      );
    }

    uploadedPath = storagePath;

    // Save the receipt and consume the token in one conditional update.
    const { data: updatedStudent, error: updateError } = await supabase
      .from('learners')
      .update({
        receipt_path: storagePath,
        receipt_submitted_at: now,
        receipt_upload_token_hash: null,
        receipt_token_expires_at: null,
      })
      .eq('id', student.id)
      .eq('receipt_upload_token_hash', tokenHash)
      .is('receipt_path', null)
      .gt('receipt_token_expires_at', now)
      .select('id')
      .maybeSingle();

    if (updateError || !updatedStudent) {
      // Remove the uploaded file if the token was used by another request.
      await supabase.storage
        .from(BUCKET)
        .remove([storagePath]);

      console.error('Receipt database update error:', updateError?.message);

      return NextResponse.json(
        { error: 'This upload link has already been used or expired. Please contact the course administrator.' },
        { status: 409 }
      );
    }

    // Notify the administrator using Gmail.
    const gmailUser = process.env.GMAIL_USER;
    const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;
    const adminEmail =
      process.env.ADMIN_NOTIFICATION_EMAIL || 'kirgatdet860@gmail.com';

    if (gmailUser && gmailAppPassword) {
      try {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: gmailUser,
            pass: gmailAppPassword,
          },
        });

        const adminUrl = `${request.nextUrl.origin}/admin`;

        await transporter.sendMail({
          from: `"Thok Nath Learning" <${gmailUser}>`,
          to: adminEmail,
          subject: 'New Payment Receipt Submitted',
          html: `
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;line-height:1.6;color:#202820">
              <h2>New Payment Receipt Submitted</h2>

              <p>A student has successfully submitted a payment receipt.</p>

              <p><strong>Student name:</strong> ${escapeHtml(student.full_name || 'Not provided')}</p>

              <p><strong>Email:</strong> ${escapeHtml(student.email || 'Not provided')}</p>

              <p><strong>Course:</strong> ${escapeHtml(student.course_name || 'Not provided')}</p>

              <p><strong>Status:</strong> Pending verification</p>

              <p>
                <a href="${escapeHtml(adminUrl)}"
                   style="display:inline-block;padding:12px 20px;background:#17633f;color:white;text-decoration:none;border-radius:6px">
                  Open Admin Dashboard
                </a>
              </p>

              <p>Please log in and review the student's receipt.</p>
            </div>
          `,
        });

        console.log('Admin receipt notification sent successfully.');
      } catch (emailError) {
        console.error('Gmail admin notification failed:', emailError);
      }
    } else {
      console.error('Gmail notification configuration is missing.');
    }

    return NextResponse.json({
      message: 'Your payment receipt has been submitted successfully. The administrator will review it.',
    });

  } catch (error) {
    console.error('Receipt upload error:', error);

    return NextResponse.json(
      { error: 'Unable to process your receipt. Please try again.' },
      { status: 500 }
    );
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char] || char);
}
