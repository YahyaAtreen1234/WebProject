import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTokenFromRequest, verifyToken } from '@/lib/auth';
import { ROLES, type Role } from '@/lib/permissions';

const USER_ROLES = Object.values(ROLES) as Role[];
const USER_LIMIT = 100;

async function authorizeAdmin(request: NextRequest) {
  const token = getTokenFromRequest(request);
  const payload = token ? verifyToken(token) : null;

  if (!payload) {
    return {
      userId: null,
      response: NextResponse.json({ error: 'Authentication required' }, { status: 401 }),
    };
  }

  const userId =
    typeof payload.userId === 'string'
      ? payload.userId
      : typeof payload.adminId === 'string'
        ? payload.adminId
        : null;

  if (!userId || payload.isAdmin !== true || payload.role !== ROLES.ADMIN) {
    return {
      userId: null,
      response: NextResponse.json({ error: 'Admin access required' }, { status: 403 }),
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, status: true },
  });

  if (user) {
    if (user.role === ROLES.ADMIN && user.status === 'active') {
      return { userId: user.id, response: null };
    }

    return {
      userId: null,
      response: NextResponse.json({ error: 'Admin access required' }, { status: 403 }),
    };
  }

  const legacyAdmin = await prisma.admin.findUnique({
    where: { id: userId },
    select: { id: true },
  });

  if (legacyAdmin) {
    return { userId: legacyAdmin.id, response: null };
  }

  return {
    userId: null,
    response: NextResponse.json({ error: 'Admin access required' }, { status: 403 }),
  };
}

export async function GET(request: NextRequest) {
  try {
    const admin = await authorizeAdmin(request);
    if (admin.response) return admin.response;

    const search = new URL(request.url).searchParams.get('search')?.trim().slice(0, 200) ?? '';
    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { email: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        take: USER_LIMIT,
      }),
      prisma.user.count({ where }),
    ]);

    return NextResponse.json({ users, total, truncated: total > USER_LIMIT });
  } catch (error) {
    console.error('Failed to fetch admin users:', error);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await authorizeAdmin(request);
    if (admin.response) return admin.response;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    if (
      typeof body !== 'object' ||
      body === null ||
      !('userId' in body) ||
      !('role' in body) ||
      typeof body.userId !== 'string' ||
      typeof body.role !== 'string' ||
      !USER_ROLES.includes(body.role as Role)
    ) {
      return NextResponse.json({ error: 'A valid userId and role are required' }, { status: 400 });
    }

    const target = await prisma.user.findUnique({
      where: { id: body.userId },
      select: { id: true, role: true },
    });

    if (!target) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (target.role === ROLES.ADMIN && body.role !== ROLES.ADMIN) {
      return NextResponse.json(
        { error: 'Admin roles cannot be changed from this page' },
        { status: 409 }
      );
    }

    const user = await prisma.user.update({
      where: { id: target.id },
      data: { role: body.role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ user });
  } catch (error) {
    console.error('Failed to update user role:', error);
    return NextResponse.json({ error: 'Failed to update user role' }, { status: 500 });
  }
}
