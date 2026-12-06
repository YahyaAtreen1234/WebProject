import { NextRequest, NextResponse } from 'next/server';
import bcryptjs from 'bcryptjs';
import { prisma } from '@/lib/db';

const MAX_ATTEMPTS = 5;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const code = typeof body.code === 'string' ? body.code.trim() : '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(code)) {
      return NextResponse.json({ error: 'Enter a valid email and 6-digit code' }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      select: { id: true },
    });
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
