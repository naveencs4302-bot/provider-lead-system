import { NextResponse } from 'next/server';
import { prisma } from '@/lib/distribution';

export async function POST(req: Request) {
  const { providerId } = await req.json();
  const eventId = `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  const payment = await prisma.paymentEvent.create({
    data: {
      eventId,
      providerId: Number(providerId),
      status: 'PENDING',
    },
  });

  return NextResponse.json({ success: true, payment });
}