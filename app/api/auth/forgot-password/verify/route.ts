import { NextRequest, NextResponse } from 'next/server';
import bcryptjs from 'bcryptjs';
import { prisma } from '@/lib/db';
import {
  findUserForPasswordReset,
  isValidRecoveryIdentifier,
} from '@/lib/password-reset';

const MAX_ATTEMPTS = 5;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const identifier =
      typeof body.identifier === 'string' ? body.identifier.trim() : '';
    const code = typeof body.code === 'string' ? body.code.trim() : '';

    if (!isValidRecoveryIdentifier(identifier) || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: 'Enter a valid phone number or email address and 6-digit code' },
        { status: 400 }
      );
    }

    const user = await findUserForPasswordReset(identifier);
    const token = user
      ? await prisma.passwordResetToken.findUnique({ where: { userId: user.id } })
      : null;
    const now = new Date();

    if (!token || token.expiresAt <= now || token.attempts >= MAX_ATTEMPTS) {
      return NextResponse.json(
        { error: 'The code is invalid or expired. Request a new code and try again.' },
        { status: 400 }
      );
    }

    const isValidCode = await bcryptjs.compare(code, token.codeHash);
    if (!isValidCode) {
      await prisma.passwordResetToken.updateMany({
        where: {
          id: token.id,
          attempts: { lt: MAX_ATTEMPTS },
          expiresAt: { gt: now },
        },
        data: { attempts: { increment: 1 } },
      });
      return NextResponse.json(
        { error: 'The code is invalid or expired. Request a new code and try again.' },
        { status: 400 }
      );
    }

    if (token.verifiedAt) {
      return NextResponse.json({ message: 'Code verified' });
    }

    const result = await prisma.passwordResetToken.updateMany({
      where: {
        id: token.id,
        attempts: { lt: MAX_ATTEMPTS },
        verifiedAt: null,
        expiresAt: { gt: now },
      },
      data: { verifiedAt: now },
    });

    if (result.count !== 1) {
      return NextResponse.json(
        { error: 'The code is invalid or expired. Request a new code and try again.' },
        { status: 400 }
      );
    }

    return NextResponse.json({ message: 'Code verified' });
  } catch (error) {
    console.error('Password reset code verification failed:', error);
    return NextResponse.json({ error: 'Unable to verify the code' }, { status: 500 });
  }
}
