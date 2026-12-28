import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAuthenticatedUserId } from '@/lib/user-auth';

export async function GET(request: Request) {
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
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    const [orders, addresses, paymentMethods] = await Promise.all([
      prisma.order.findMany({
        where: {
          OR: [
            { userId: user.id },
            { customerEmail: { equals: user.email, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          orderNumber: true,
          status: true,
          paymentStatus: true,
          paymentMethod: true,
          totalAmount: true,
          createdAt: true,
          items: {
            select: { id: true, title: true, quantity: true, price: true },
          },
          delivery: {
            select: {
              trackingNumber: true,
              carrier: true,
              status: true,
              estimatedDelivery: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.deliveryAddress.findMany({
        where: { userId: user.id },
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
      }),
      prisma.paymentMethod.findMany({
        where: { userId: user.id, active: true },
        select: {
          id: true,
          type: true,
          last4: true,
          cardholderName: true,
          paypalEmail: true,
          bankName: true,
          isDefault: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return NextResponse.json({ user, orders, addresses, paymentMethods });
  } catch (error) {
    console.error('[user/dashboard] Failed to load account data:', error);
    return NextResponse.json(
      { error: 'Failed to load account data' },
      { status: 500 }
    );
  }
}
