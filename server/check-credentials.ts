import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function checkCredentials() {
  console.log('\n=== CREDENTIAL VERIFICATION CHECK ===\n');

  // Check admin
  console.log('--- ADMIN ACCOUNTS ---');
  const admins = await prisma.admin.findMany();
  for (const admin of admins) {
    console.log(`Username: ${admin.username}`);
    console.log(`Password Hash: ${admin.passwordHash.substring(0, 20)}...`);
    console.log(`Role: ${admin.role}`);
    console.log('');
  }

  // Check teams
  console.log('--- TEAM ACCOUNTS ---');
  const teams = await prisma.team.findMany({ orderBy: { teamNumber: 'asc' } });
  for (const team of teams) {
    console.log(`Team: ${team.teamName} (#${team.teamNumber})`);
    console.log(`Password Hash: ${team.passwordHash.substring(0, 20)}...`);
    
    // Test expected password
    let expectedPassword = '';
    if (team.teamName === 'test') {
      expectedPassword = 'test1';
    } else if (team.teamName.startsWith('team')) {
      const num = team.teamName.replace('team', '');
      expectedPassword = `teampass${num}`;
    }
    
    if (expectedPassword) {
      const matches = await bcrypt.compare(expectedPassword, team.passwordHash);
      console.log(`Expected password '${expectedPassword}': ${matches ? '✅ VALID' : '❌ INVALID'}`);
    }
    console.log('');
  }

  // Test admin password
  console.log('--- ADMIN PASSWORD TEST ---');
  if (admins.length > 0) {
    const admin = admins[0];
    const adminMatch = await bcrypt.compare('admin123', admin.passwordHash);
    console.log(`Admin password 'admin123': ${adminMatch ? '✅ VALID' : '❌ INVALID'}`);
  }

  await prisma.$disconnect();
}

checkCredentials().catch(console.error);
