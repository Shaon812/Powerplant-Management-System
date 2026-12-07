import type { Prisma } from '../generated/prisma/client.ts';
import { prisma } from './prisma.ts';

type SequenceClient = Pick<typeof prisma, 'sequence'> | Prisma.TransactionClient;

export async function nextSequence(
  prefix: string,
  year = new Date().getUTCFullYear(),
  client: SequenceClient = prisma,
): Promise<string> {
  const sequence = await client.sequence.upsert({
    where: { prefix_year: { prefix, year } },
    create: { prefix, year, value: 1 },
    update: { value: { increment: 1 } },
  });

  return `${prefix}-${year}-${String(sequence.value).padStart(6, '0')}`;
}
