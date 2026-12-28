import { prisma } from '@/lib/db';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9][0-9\s().-]{6,19}$/;

export function isValidRecoveryIdentifier(identifier: string): boolean {
  return EMAIL_PATTERN.test(identifier) || PHONE_PATTERN.test(identifier);
}

export async function findUserForPasswordReset(identifier: string) {
  if (EMAIL_PATTERN.test(identifier)) {
    return prisma.user.findFirst({
      where: { email: { equals: identifier, mode: 'insensitive' } },
      select: { id: true, email: true },
    });
  }

  const digits = identifier.replace(/\D/g, '');
  const phoneVariants = Array.from(new Set([identifier, digits, `+${digits}`]));
  const matches = await prisma.user.findMany({
    where: { phone: { in: phoneVariants } },
    select: { id: true, email: true },
    take: 2,
  });

  return matches.length === 1 ? matches[0] : null;
}
