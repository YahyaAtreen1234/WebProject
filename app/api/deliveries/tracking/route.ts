import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTokenFromRequest, verifyToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const VALID_STATUSES = [
  'pending',
  'picked',
  'in_transit',
  'out_for_delivery',
  'delivered',
  'failed',
];

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const trackingNumber = searchParams.get('trackingNumber');

    if (!trackingNumber) {
      return NextResponse.json(
        { error: 'Tracking number required' },
        { status: 400 }
      );
    }

    const delivery = await prisma.delivery.findUnique({
      where: { trackingNumber },
      include: {
        trackingHistory: { orderBy: { timestamp: 'desc' } },
        order: {
          select: {
            id: true,
            customerName: true,
            customerEmail: true,
            address: true,
            city: true,
          },
        },
      },
    });

    if (!delivery) {
      return NextResponse.json(
        { error: 'Tracking number not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(delivery);
  } catch (error) {
    console.error('Error tracking delivery:', error);
    return NextResponse.json(
      { error: 'Failed to track delivery' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    const payload = token ? verifyToken(token) : null;
    if (!payload?.adminId) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const body = await request.json();
    const { deliveryId, status, location, latitude, longitude, description } = body;

    if (
      typeof deliveryId !== 'string' ||
      typeof status !== 'string' ||
      !VALID_STATUSES.includes(status) ||
      typeof location !== 'string' ||
      !location.trim()
    ) {
      return NextResponse.json(
        { error: 'Delivery, valid status, and location are required' },
        { status: 400 }
      );
    }

    const toCoordinate = (value: unknown) => {
      if (value === undefined || value === null || value === '') return undefined;
      if (typeof value !== 'number' && typeof value !== 'string') return null;
      const coordinate = Number(value);
      return Number.isFinite(coordinate) ? coordinate : null;
    };
    const parsedLatitude = toCoordinate(latitude);
    const parsedLongitude = toCoordinate(longitude);
    if (parsedLatitude === null || parsedLongitude === null) {
      return NextResponse.json({ error: 'Coordinates must be valid numbers' }, { status: 400 });
    }

    const trackingEvent = await prisma.$transaction(async (transaction) => {
      const delivery = await transaction.delivery.findUnique({
        where: { id: deliveryId },
        select: { id: true },
      });
      if (!delivery) return null;

      const event = await transaction.trackingEvent.create({
        data: {
          deliveryId,
          status,
          location: location.trim(),
          latitude: parsedLatitude,
          longitude: parsedLongitude,
          description: description || `Status: ${status}`,
        },
      });

      await transaction.delivery.update({
        where: { id: deliveryId },
        data: {
          status,
          currentLocation: location.trim(),
          latitude: parsedLatitude,
          longitude: parsedLongitude,
          ...(status === 'delivered' && { actualDelivery: new Date() }),
        },
      });

      return event;
    });

    if (!trackingEvent) {
      return NextResponse.json({ error: 'Delivery not found' }, { status: 404 });
    }

    return NextResponse.json(trackingEvent, { status: 201 });
  } catch (error) {
    console.error('Error creating tracking event:', error);
    return NextResponse.json(
      { error: 'Failed to create tracking event' },
      { status: 500 }
    );
  }
}
