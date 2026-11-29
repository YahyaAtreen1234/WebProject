import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAuthenticatedUserId } from '@/lib/user-auth';

export async function GET(request: NextRequest) {
  const userId = getAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const addresses = await prisma.deliveryAddress.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json(addresses);
  } catch (error) {
    console.error('Error fetching addresses:', error);
    return NextResponse.json(
      { error: 'Failed to fetch addresses' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const userId = getAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const {
      name,
      phone,
      addressLine1,
      addressLine2,
      city,
      state,
      postalCode,
      country,
      isDefault,
    } = body as Record<string, unknown>;

    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof addressLine1 !== 'string' ||
      !addressLine1.trim() ||
      typeof city !== 'string' ||
      !city.trim() ||
      typeof postalCode !== 'string' ||
      !postalCode.trim() ||
      typeof country !== 'string' ||
      !country.trim() ||
      (phone !== undefined && typeof phone !== 'string') ||
      (addressLine2 !== undefined && typeof addressLine2 !== 'string') ||
      (state !== undefined && typeof state !== 'string') ||
      (isDefault !== undefined && typeof isDefault !== 'boolean')
    ) {
      return NextResponse.json(
        { error: 'Please provide a name, street, city, postal code, and country' },
        { status: 400 }
      );
    }

    const address = await prisma.$transaction(async (transaction) => {
      const addressCount = await transaction.deliveryAddress.count({ where: { userId } });
      const makeDefault = isDefault === true || addressCount === 0;
      if (makeDefault) {
        await transaction.deliveryAddress.updateMany({
          where: { userId, isDefault: true },
          data: { isDefault: false },
        });
      }

      return transaction.deliveryAddress.create({
        data: {
          userId,
          name: name.trim(),
          phone: typeof phone === 'string' ? phone.trim() : '',
          addressLine1: addressLine1.trim(),
          addressLine2: typeof addressLine2 === 'string' ? addressLine2.trim() || null : null,
          city: city.trim(),
          state: typeof state === 'string' ? state.trim() || null : null,
          postalCode: postalCode.trim(),
          country: country.trim(),
          isDefault: makeDefault,
        },
      });
    });

    return NextResponse.json(address, { status: 201 });
  } catch (error) {
    console.error('Error creating address:', error);
    return NextResponse.json(
      { error: 'Failed to create address' },
      { status: 500 }
    );
  }
}
