import { NextResponse } from 'next/server';
import { prisma } from '@/lib/distribution';
import { broadcastUpdate } from '@/lib/events';

export async function POST(req: Request) {
  const signature = req.headers.get('x-webhook-signature');
  if (signature !== process.env.WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  const { eventId, providerId, status } = await req.json();

  const existing = await prisma.paymentEvent.findUnique({ where: { eventId } });
  if (existing && existing.status === 'SUCCESS') {
    return NextResponse.json({ message: 'Duplicate webhook ignored (Idempotent)' }, { status: 200 });
  }

  if (status === 'FAILED') {
    await prisma.paymentEvent.upsert({
      where: { eventId },
      update: { status: 'FAILED' },
      create: { eventId, providerId: Number(providerId), status: 'FAILED' },
    });
    return NextResponse.json({ success: false, message: 'Payment failure recorded' });
  }

  await prisma.$transaction([
    prisma.paymentEvent.upsert({
      where: { eventId },
      update: { status: 'SUCCESS' },
      create: { eventId, providerId: Number(providerId), status: 'SUCCESS' },
    }),
    prisma.provider.update({
      where: { id: Number(providerId) },
      data: { usedQuota: 0, subscription: 'ACTIVE', isActive: true },
    }),
  ]);

  broadcastUpdate('QUOTA_RESET', { providerId });

  return NextResponse.json({ success: true, message: 'Subscription active & quota reset to 10' });
}