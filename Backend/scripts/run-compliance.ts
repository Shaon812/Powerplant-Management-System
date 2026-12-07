import 'dotenv/config';
import { runComplianceScan } from '../src/jobs/compliance.ts';
import { prisma } from '../src/lib/prisma.ts';

const summary = await runComplianceScan();
console.log(JSON.stringify(summary, null, 2));
await prisma.$disconnect();
