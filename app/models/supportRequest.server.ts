import { prisma } from '~/db.server';
import { normalizeLink, normalizeStoreUrl, type SupportValues } from '~/utils/supportRequest';

export const SUPPORT_STATUSES = ['open', 'closed'] as const;
export type SupportStatus = (typeof SUPPORT_STATUSES)[number];

const MAX_PER_EMAIL_PER_HOUR = 5;

export class SupportRateLimitError extends Error {}

/** Saves a validated request. Throws SupportRateLimitError when one address sends too many in an hour. */
export async function createSupportRequest(theme: string, values: SupportValues): Promise<{ id: string }> {
  const email = values.email.toLowerCase();
  const recent = await prisma.supportRequest.count({
    where: { email, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
  });
  if (recent >= MAX_PER_EMAIL_PER_HOUR) throw new SupportRateLimitError();

  return prisma.supportRequest.create({
    data: {
      theme,
      name: values.name,
      email,
      storeUrl: normalizeStoreUrl(values.storeUrl) ?? values.storeUrl,
      themeVersion: values.themeVersion || null,
      topic: values.topic,
      message: values.message,
      screenshotUrl: values.screenshotUrl ? normalizeLink(values.screenshotUrl) : null,
    },
    select: { id: true },
  });
}

export async function listSupportRequests(status: SupportStatus | 'all') {
  const where = status === 'all' ? {} : { status };
  const [requests, counts] = await Promise.all([
    prisma.supportRequest.findMany({ where, orderBy: { createdAt: 'desc' }, take: 200 }),
    prisma.supportRequest.groupBy({ by: ['status'], _count: { _all: true } }),
  ]);
  const countFor = (s: string) => counts.find((c) => c.status === s)?._count._all ?? 0;
  return { requests, counts: { open: countFor('open'), closed: countFor('closed') } };
}

export async function setSupportRequestStatus(id: string, status: SupportStatus) {
  await prisma.supportRequest.update({ where: { id }, data: { status } });
}

export async function deleteSupportRequest(id: string) {
  await prisma.supportRequest.delete({ where: { id } });
}
