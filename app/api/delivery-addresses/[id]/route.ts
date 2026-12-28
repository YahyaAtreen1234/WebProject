import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getAuthenticatedUserId } from '@/lib/user-auth';

type AddressBody = {
  name?: unknown;
  phone?: unknown;
  addressLine1?: unknown;
  addressLine2?: unknown;
  city?: unknown;
  state?: unknown;
  postalCode?: unknown;
  country?: unknown;
  isDefault?: unknown;
};

type ValidAddressBody = {
  name: string;
  phone?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state?: string;
  postalCode: string;
  country: string;
  isDefault?: boolean;
};

function isValidAddress(body: AddressBody): body is ValidAddressBody {
  return (
    typeof body.name === 'string' &&
    Boolean(body.name.trim()) &&
    typeof body.addressLine1 === 'string' &&
    Boolean(body.addressLine1.trim()) &&
    typeof body.city === 'string' &&
    Boolean(body.city.trim()) &&
    typeof body.postalCode === 'string' &&
    Boolean(body.postalCode.trim()) &&
    typeof body.country === 'string' &&
    Boolean(body.country.trim()) &&
    (body.phone === undefined || typeof body.phone === 'string') &&
    (body.addressLine2 === undefined || typeof body.addressLine2 === 'string') &&
    (body.state === undefined || typeof body.state === 'string') &&
    (body.isDefault === undefined || typeof body.isDefault === 'boolean')
  );
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const userId = getAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body) || !isValidAddress(body)) {
      return NextResponse.json({ error: 'Please check the address details' }, { status: 400 });
    }

    const existing = await prisma.deliveryAddress.findFirst({
      where: { id: params.id, userId },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Address not found' }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (transaction) => {
      const addressCount = await transaction.deliveryAddress.count({ where: { userId } });
      const makeDefault = body.isDefault === true || addressCount === 1;
      if (makeDefault) {
        await transaction.deliveryAddress.updateMany({
          where: { userId, isDefault: true },
          data: { isDefault: false },
        });
      }

      return transaction.deliveryAddress.update({
        where: { id: params.id },
        data: {
          name: body.name.trim(),
          phone: typeof body.phone === 'string' ? body.phone.trim() : '',
          addressLine1: body.addressLine1.trim(),
          addressLine2:
            typeof body.addressLine2 === 'string' ? body.addressLine2.trim() || null : null,
          city: body.city.trim(),
          state: typeof body.state === 'string' ? body.state.trim() || null : null,
          postalCode: body.postalCode.trim(),
          country: body.country.trim(),
          isDefault: makeDefault,
        },
      });
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('[delivery-addresses] Failed to update address:', error);
    return NextResponse.json({ error: 'Failed to update address' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const userId = getAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await prisma.$transaction(async (transaction) => {
      const address = await transaction.deliveryAddress.findFirst({
        where: { id: params.id, userId },
        select: { id: true, isDefault: true },
      });
      if (!address) return false;

      await transaction.deliveryAddress.delete({ where: { id: address.id } });
      if (address.isDefault) {
        const nextDefault = await transaction.deliveryAddress.findFirst({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          select: { id: true },
        });
        if (nextDefault) {
          await transaction.deliveryAddress.update({
            where: { id: nextDefault.id },
            data: { isDefault: true },
          });
        }
      }
      return true;
    });

    if (!result) {
      return NextResponse.json({ error: 'Address not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[delivery-addresses] Failed to delete address:', error);
    return NextResponse.json({ error: 'Failed to delete address' }, { status: 500 });
  }
}
