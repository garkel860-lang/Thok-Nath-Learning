
import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE,
  SESSION_DURATION,
  createAdminSession,
  safeCompare,
} from '../../../../lib/admin-auth';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const { password } = await request.json();

    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminPassword) {
      console.error('ADMIN_PASSWORD is not configured.');
      return NextResponse.json(
        { error: 'Administrator login is not configured.' },
        { status: 503 }
      );
    }

    if (
      typeof password !== 'string' ||
      !safeCompare(password, adminPassword)
    ) {
      return NextResponse.json(
        { error: 'Incorrect administrator password.' },
        { status: 401 }
      );
    }

    const response = NextResponse.json({
      message: 'Login successful.',
    });

    response.cookies.set({
      name: ADMIN_COOKIE,
      value: createAdminSession(),
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: SESSION_DURATION,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: 'Unable to process login.' },
      { status: 400 }
    );
  }
}
