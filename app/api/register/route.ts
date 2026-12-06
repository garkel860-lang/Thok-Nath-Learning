
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';
import { courseConfig } from '../../../lib/config';
import {
  createReceiptToken,
  hashReceiptToken,
} from '../../../lib/receipt-token';

export const runtime = 'nodejs';

function clean(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Honeypot field: bots that fill this hidden field are silently rejected.
    if (body.website) {
      return NextResponse.json({ message: 'Registration received.' });
    }

    const fullName = clean(body.fullName, 100);
    const email = clean(body.email, 254).toLowerCase();
    const whatsapp = clean(body.whatsapp, 30);
    const country = clean(body.country, 80);

    if (
      fullName.length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      whatsapp.length < 6 ||
      country.length < 2
    ) {
      return NextResponse.json(
        { error: 'Please complete all fields with valid information.' },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const gmailUser = process.env.GMAIL_USER;
    const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;

    if (!supabaseUrl || !serviceKey || !gmailUser || !gmailAppPassword) {
      console.error('Missing server configuration.');

      return NextResponse.json(
        {
          error:
            'Registration is temporarily unavailable. Please contact the course administrator.',
        },
        { status: 503 }
      );
    }

    const receiptToken = createReceiptToken();

    const receiptTokenExpiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    ).toISOString();

    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data, error } = await supabase
      .from('learners')
      .insert({
        full_name: fullName,
        email,
        whatsapp,
        country,
        receipt_upload_token_hash: hashReceiptToken(receiptToken),
        receipt_token_expires_at: receiptTokenExpiresAt,
        course_name: courseConfig.courseName,
        payment_status: 'pending',
      })
      .select('id, created_at')
      .single();

    if (error) {
      console.error('Supabase registration error:', error.message);

      return NextResponse.json(
        {
          error:
            'We could not save your registration. Please try again or contact the administrator.',
        },
        { status: 500 }
      );
    }

    const zoomBlock = courseConfig.zoomUrl
      ? `<h3>Join your online class</h3>
         <p><strong>Zoom link:</strong>
         <a href="${escapeHtml(courseConfig.zoomUrl)}">Join Thok Nath class on Zoom</a></p>
         <p><strong>Meeting ID:</strong> ${escapeHtml(courseConfig.zoomMeetingId)}
         <br><strong>Passcode:</strong> ${escapeHtml(courseConfig.zoomPasscode)}</p>`
      : '<p>Your Zoom details will be sent by the course administrator.</p>';

    const receiptUploadUrl = `${request.nextUrl.origin}/submit-receipt?token=${encodeURIComponent(receiptToken)}`;

    const whatsappLink = courseConfig.whatsappNumber
      ? `<p><a href="https://wa.me/${courseConfig.whatsappNumber}?text=${encodeURIComponent(
          `Hello, I have registered for ${courseConfig.courseName}. My name is ${fullName}. Registration reference: ${data.id}. I am sending my payment screenshot.`
        )}">Send payment proof on WhatsApp</a></p>`
      : '<p>Contact the course administrator on the official WhatsApp number provided to you.</p>';

    const emailHtml = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#202820;line-height:1.6">
        <h2>Welcome, ${escapeHtml(fullName)}!</h2>

        <p>Your registration for <strong>${escapeHtml(courseConfig.courseName)}</strong> has been received.</p>

        <p><strong>Registration reference:</strong> ${escapeHtml(data.id)}</p>

        <h3>Course fee and payment</h3>
        <p><strong>Course fee:</strong> ${escapeHtml(courseConfig.fee)}</p>
        <p>${escapeHtml(courseConfig.paymentInstructions).replace(/\n/g, '<br>')}</p>

        ${zoomBlock}

        <h3>Upload your payment receipt</h3>
        <p>After making your payment, click the link below to submit your payment screenshot or PDF receipt.</p>

        <p>
          <a href="${escapeHtml(receiptUploadUrl)}">
            Upload your payment receipt
          </a>
        </p>

        <p>This private upload link expires after 7 days and can only be used once.</p>

        <h3>Send your payment screenshot</h3>
        <p>After making payment, send a clear screenshot of your payment confirmation or receipt to the course administrator on WhatsApp. Include your full name and registration reference so your payment can be identified.</p>

        ${whatsappLink}

        <p>Please keep this email for your records.</p>

        <p>Best regards,<br/>${escapeHtml(courseConfig.courseName)} Team</p>
      </div>
    `;

    // Send the confirmation email using Gmail.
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
        to: email,
        subject: `Registration confirmed – ${courseConfig.courseName}`,
        html: emailHtml,
      });

      console.log('Registration confirmation email sent successfully.');
    } catch (emailError) {
      console.error('Gmail registration email error:', emailError);

      // Registration is already saved. Do not ask the learner to register again.
      return NextResponse.json(
        {
          message:
            'Your registration was saved, but the confirmation email could not be sent. Please contact the course administrator and provide your name and email.',
        },
        { status: 202 }
      );
    }

    return NextResponse.json(
      {
        message:
          'Registration successful! Your course details have been sent to your email.',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Registration route error:', error);

    return NextResponse.json(
      {
        error:
          'Invalid request. Please refresh the page and try again.',
      },
      { status: 400 }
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
