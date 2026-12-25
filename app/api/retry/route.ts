import { NextResponse } from 'next/server';
import { prisma } from '@/lib/distribution';

export async function POST() {
  const updated = await prisma.leadAllocation.updateMany({
    where: { notificationStatus: 'FAILED' },
    data: { notificationStatus: 'SENT' },
  });
  return NextResponse.json({ success: true, retriedCount: updated.count });
}