import { prisma } from '~/db.server';

export async function joinWaitlist(email: string, list: string): Promise<{ created: boolean }> {
  const normalizedEmail = email.toLowerCase().trim();
  const key = { email_list: { email: normalizedEmail, list } };

  const existing = await prisma.waitlistEntry.findUnique({ where: key, select: { id: true } });
  if (existing) return { created: false };

  await prisma.waitlistEntry.create({ data: { email: normalizedEmail, list } });
  return { created: true };
}
