import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { hashPassword, verifyPassword } from '@/lib/auth';
import { getAuthenticatedUserId } from '@/lib/user-auth';

export async function GET(request: NextRequest) {
  const userId = getAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        profileImage: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json(user);
  } catch (error) {
    console.error('[user/profile] Failed to load profile:', error);
    return NextResponse.json({ error: 'Failed to load profile' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const userId = getAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const data = body as Record<string, unknown>;
    const update: { name?: string; phone?: string | null; password?: string } = {};

    if ('name' in data) {
      if (typeof data.name !== 'string' || !data.name.trim() || data.name.trim().length > 100) {
        return NextResponse.json(
          { error: 'Name must be between 1 and 100 characters' },
          { status: 400 }
        );
      }
      update.name = data.name.trim();
    }

    if ('phone' in data) {
      if (typeof data.phone !== 'string' || data.phone.trim().length > 40) {
        return NextResponse.json(
          { error: 'Phone number must be 40 characters or fewer' },
          { status: 400 }
        );
      }
      update.phone = data.phone.trim() || null;
    }

    const hasCurrentPassword = 'currentPassword' in data;
    const hasNewPassword = 'newPassword' in data;
    if (hasCurrentPassword || hasNewPassword) {
      if (
        typeof data.currentPassword !== 'string' ||
        typeof data.newPassword !== 'string'
      ) {
        return NextResponse.json(
          { error: 'Current and new passwords are required' },
          { status: 400 }
        );
      }

      const newPassword = data.newPassword;
      const passwordError =
        newPassword.length < 8
          ? 'Password must be at least 8 characters'
          : !/[A-Z]/.test(newPassword)
          ? 'Password must contain an uppercase letter'
          : !/[a-z]/.test(newPassword)
          ? 'Password must contain a lowercase letter'
          : !/[0-9]/.test(newPassword)
          ? 'Password must contain a number'
          : !/[!@#$%^&*]/.test(newPassword)
          ? 'Password must contain a special character (!@#$%^&*)'
          : '';

      if (passwordError) {
        return NextResponse.json({ error: passwordError }, { status: 400 });
      }

      const currentUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { password: true },
      });

      if (!currentUser || !(await verifyPassword(data.currentPassword, currentUser.password))) {
        return NextResponse.json(
          { error: 'Current password is incorrect' },
          { status: 400 }
        );
      }

      update.password = await hashPassword(newPassword);
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ error: 'No profile changes provided' }, { status: 400 });
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: update,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        profileImage: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ user });
  } catch (error) {
    console.error('[user/profile] Failed to update profile:', error);
    return NextResponse.json(
      { error: 'Failed to update profile' },
      { status: 500 }
    );
  }
}
