import { NextResponse } from 'next/server';
import { prisma, ensureSeeded, createAndDistributeLead } from '@/lib/distribution';
import { broadcastUpdate } from '@/lib/events';

export async function GET() {
  await ensureSeeded();
  const providers = await prisma.provider.findMany({
    orderBy: { id: 'asc' },
    include: {
      allocations: {
        orderBy: { createdAt: 'desc' },
        include: { lead: true },
      },
    },
  });
  const pendingLeads = await prisma.lead.findMany({
    where: { status: 'PENDING_ALLOCATION' },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ providers, pendingLeads });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const lead = await createAndDistributeLead(body);
    broadcastUpdate('LEAD_CREATED', { leadId: lead?.id });
    return NextResponse.json({ success: true, lead });
  } catch (err: any) {
    if (err.code === 'P2002') {
      return NextResponse.json(
        { success: false, error: 'Duplicate enquiry: This mobile number already requested this service.' },
        { status: 409 }
      );
    }
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}