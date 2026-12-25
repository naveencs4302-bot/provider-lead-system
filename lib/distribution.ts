import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };
export const prisma = globalForPrisma.prisma || new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export async function ensureSeeded() {
  const count = await prisma.provider.count();
  if (count > 0) return;

  const initialProviders = [
    { name: 'Provider 1', services: ['Service 1', 'Service 3'] },
    { name: 'Provider 2', services: ['Service 1', 'Service 3'] },
    { name: 'Provider 3', services: ['Service 1', 'Service 3'] },
    { name: 'Provider 4', services: ['Service 1', 'Service 3'] },
    { name: 'Provider 5', services: ['Service 2', 'Service 3'] },
    { name: 'Provider 6', services: ['Service 2', 'Service 3'] },
    { name: 'Provider 7', services: ['Service 2', 'Service 3'] },
    { name: 'Provider 8', services: ['Service 2', 'Service 3'] },
  ];

  for (const p of initialProviders) {
    await prisma.provider.create({ data: p });
  }
}

export async function createAndDistributeLead(data: {
  customerName: string;
  mobileNumber: string;
  city: string;
  serviceType?: string;
  description: string;
  simulateEmailFail?: boolean;
}) {
  await ensureSeeded();
  const service = data.serviceType && data.serviceType.trim() !== '' ? data.serviceType : 'Service 1';

  return await prisma.$transaction(async (tx) => {
    const lead = await tx.lead.create({
      data: {
        customerName: data.customerName,
        mobileNumber: data.mobileNumber,
        city: data.city,
        serviceType: service,
        description: data.description,
      },
    });

    let mandatoryNames: string[] = [];
    let poolNames: string[] = [];
    let neededFromPool = 0;

    if (service === 'Service 1') {
      mandatoryNames = ['Provider 1'];
      poolNames = ['Provider 2', 'Provider 3', 'Provider 4'];
      neededFromPool = 2;
    } else if (service === 'Service 2') {
      mandatoryNames = ['Provider 5'];
      poolNames = ['Provider 6', 'Provider 7', 'Provider 8'];
      neededFromPool = 2;
    } else {
      mandatoryNames = ['Provider 1', 'Provider 4'];
      poolNames = ['Provider 2', 'Provider 3', 'Provider 5', 'Provider 6', 'Provider 7', 'Provider 8'];
      neededFromPool = 1;
    }

    const allProviders = await tx.provider.findMany({ orderBy: { id: 'asc' } });
    const mandatoryProviders = allProviders.filter((p) => mandatoryNames.includes(p.name));

    for (const mp of mandatoryProviders) {
      if (!mp.isActive || mp.usedQuota >= mp.monthlyQuota) {
        return await tx.lead.update({
          where: { id: lead.id },
          data: {
            status: 'PENDING_ALLOCATION',
            pendingReason: `Mandatory ${mp.name} is inactive or quota exhausted`,
          },
          include: { allocations: { include: { provider: true } } },
        });
      }
    }

    const eligiblePool = allProviders.filter(
      (p) => poolNames.includes(p.name) && p.isActive && p.usedQuota < p.monthlyQuota
    );

    if (eligiblePool.length < neededFromPool) {
      return await tx.lead.update({
        where: { id: lead.id },
        data: {
          status: 'PENDING_ALLOCATION',
          pendingReason: `Not enough active pool providers with remaining quota for ${service}`,
        },
        include: { allocations: { include: { provider: true } } },
      });
    }

    let rot = await tx.rotationState.findUnique({ where: { serviceType: service } });
    if (!rot) {
      rot = await tx.rotationState.create({ data: { serviceType: service, lastIndex: -1 } });
    }

    const selectedPool = [];
    let idx = rot.lastIndex;
    for (let i = 0; i < neededFromPool; i++) {
      idx = (idx + 1) % eligiblePool.length;
      selectedPool.push(eligiblePool[idx]);
    }

    await tx.rotationState.update({
      where: { serviceType: service },
      data: { lastIndex: idx },
    });

    const chosenProviders = [...mandatoryProviders, ...selectedPool];

    for (let i = 0; i < chosenProviders.length; i++) {
      const p = chosenProviders[i];
      await tx.provider.update({
        where: { id: p.id },
        data: { usedQuota: { increment: 1 } },
      });

      await tx.leadAllocation.create({
        data: {
          leadId: lead.id,
          providerId: p.id,
          notificationStatus: data.simulateEmailFail && i === 0 ? 'FAILED' : 'SENT',
        },
      });
    }

    return await tx.lead.findUnique({
      where: { id: lead.id },
      include: { allocations: { include: { provider: true } } },
    });
  });
}