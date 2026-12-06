import { randomInt } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import bcryptjs from 'bcryptjs';
import { prisma } from '@/lib/db';
import { isEmailConfigured, sendPasswordResetEmail } from '@/lib/email';
import {
  findUserForPasswordReset,
  isValidRecoveryIdentifier,
} from '@/lib/password-reset';

const CODE_LIFETIME_MS = 10 * 60 * 1000;
const REQUEST_COOLDOWN_MS = 60 * 1000;

export async function POST(request: NextRequest) {
  try {
    if (!isEmailConfigured()) {
      return NextResponse.json(
        { error: 'Password recovery email is not configured. Please contact support.' },
        { status: 503 }
      );
    }

    const body = await request.json();
    const identifier =
      typeof body.identifier === 'string' ? body.identifier.trim() : '';

    if (!isValidRecoveryIdentifier(identifier)) {
      return NextResponse.json(
        { error: 'Enter a valid phone number or email address' },
        { status: 400 }
      );
    }

    const user = await findUserForPasswordReset(identifier);

    if (!user) {
      return NextResponse.json({
        message: 'If an account exists for this email, a verification code will be sent.',
      });
    }

    const existingToken = await prisma.passwordResetToken.findUnique({
      where: { userId: user.id },
    });
    const now = new Date();

    if (
      existingToken &&
      now.getTime() - existingToken.createdAt.getTime() < REQUEST_COOLDOWN_MS
    ) {
      return NextResponse.json({
        message: 'If an account exists for this email, a verification code will be sent.',
      });
    }

    const code = randomInt(100000, 1000000).toString();
    const codeHash = await bcryptjs.hash(code, 10);

    await prisma.passwordResetToken.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        codeHash,
        expiresAt: new Date(now.getTime() + CODE_LIFETIME_MS),
      },
      update: {
        codeHash,
        expiresAt: new Date(now.getTime() + CODE_LIFETIME_MS),
        attempts: 0,
        verifiedAt: null,
        createdAt: now,
      },
    });

    const emailResult = await sendPasswordResetEmail(user.email, code);
    if (!emailResult.success) {
      await prisma.passwordResetToken.deleteMany({
        where: { userId: user.id, codeHash },
      });
      return NextResponse.json(
        { error: 'Unable to send the verification email. Please try again later.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      message: 'If an account exists for this email, a verification code will be sent.',
    });
  } catch (error) {
    console.error('Password reset code request failed:', error);
    return NextResponse.json({ error: 'Unable to start password recovery' }, { status: 500 });
  }
}
