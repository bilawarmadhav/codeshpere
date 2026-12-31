/**
 * add-tester.ts
 * Run this with:  npx ts-node prisma/add-tester.ts
 * 
 * Safely upserts the test account WITHOUT wiping existing data.
 * Credentials: username=test  password=test1
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('test1', 10);
  await prisma.team.upsert({
    where: { teamName: 'test' },
    create: { teamName: 'test', teamNumber: 99, passwordHash },
    update: { passwordHash }
  });
  console.log('✔ Tester account ready: username=test  password=test1');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
