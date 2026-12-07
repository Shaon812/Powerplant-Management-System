import 'dotenv/config';
import { runHousekeeping } from '../src/jobs/housekeeping.ts';
import { prisma } from '../src/lib/prisma.ts';

const summary = await runHousekeeping();
console.log(JSON.stringify(summary, null, 2));
await prisma.$disconnect();
