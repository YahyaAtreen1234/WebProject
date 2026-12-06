import { NextRequest, NextResponse } from 'next/server';
import bcryptjs from 'bcryptjs';
import { prisma } from '@/lib/db';
import {
  findUserForPasswordReset,
  isValidRecoveryIdentifier,
} from '@/lib/password-reset';

function getPasswordError(password: string): string {
  if (password.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Z]/.test(password)) return 'Password must contain an uppercase letter';
  if (!/[a-z]/.test(password)) return 'Password must contain a lowercase letter';
  if (!/[0-9]/.test(password)) return 'Password must contain a number';
  if (!/[!@#$%^&*]/.test(password)) {
    return 'Password must contain a special character (!@#$%^&*)';
  }
  return '';
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const identifier =
      typeof body.identifier === 'string' ? body.identifier.trim() : '';
    const code = typeof body.code === 'string' ? body.code.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!isValidRecoveryIdentifier(identifier) || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: 'Enter a valid phone number or email address and 6-digit code' },
        { status: 400 }
      );
    }

    const passwordError = getPasswordError(password);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    const user = await findUserForPasswordReset(identifier);

    if (!user) {
      return NextResponse.json(
        { error: 'The reset session is invalid or expired. Start again.' },
        { status: 400 }
      );
    }

    const hashedPassword = await bcryptjs.hash(password, 10);
    const now = new Date();
    const resetCompleted = await prisma.$transaction(async (transaction) => {
      const token = await transaction.passwordResetToken.findUnique({
        where: { userId: user.id },
      });

      if (
        !token ||
        !token.verifiedAt ||
        token.expiresAt <= now ||
        token.attempts >= 5 ||
        !(await bcryptjs.compare(code, token.codeHash))
      ) {
        return false;
      }

      const deleted = await transaction.passwordResetToken.deleteMany({
        where: {
          id: token.id,
          userId: user.id,
          codeHash: token.codeHash,
          verifiedAt: { not: null },
          expiresAt: { gt: now },
          attempts: { lt: 5 },
        },
      });

      if (deleted.count !== 1) return false;

      await transaction.user.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          emailVerified: true,
          verificationCode: null,
          verificationCodeExpiry: null,
        },
      });
      return true;
    });

    if (!resetCompleted) {
      return NextResponse.json(
        { error: 'The reset session is invalid or expired. Start again.' },
        { status: 400 }
      );
    }

    return NextResponse.json({ message: 'Your password has been reset successfully.' });
  } catch (error) {
    console.error('Password reset failed:', error);
    return NextResponse.json({ error: 'Unable to reset the password' }, { status: 500 });
  }
}
