/**
 * COMPREHENSIVE QA TEST SUITE
 * Tests all requirements from the master prompt
 */

import axios from 'axios';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const API_BASE = 'http://localhost:3001/api';
const prisma = new PrismaClient();

interface TestResult {
  name: string;
  passed: boolean;
  details?: string;
}

const results: TestResult[] = [];

function logTest(name: string, passed: boolean, details?: string) {
  results.push({ name, passed, details });
  const icon = passed ? '✅' : '❌';
  console.log(`${icon} ${name}${details ? ` - ${details}` : ''}`);
}

async function testAuthentication() {
  console.log('\n━━━ AUTHENTICATION TESTS ━━━\n');

  // Test admin login
  try {
    const res = await axios.post(`${API_BASE}/auth/admin/login`, {
      username: 'admin',
      password: 'admin123'
    });
    logTest('Admin Login (admin/admin123)', res.data.success, 'Token received');
  } catch (err: any) {
    logTest('Admin Login (admin/admin123)', false, err.response?.data?.message || err.message);
  }

  // Test all team logins
  for (let i = 1; i <= 10; i++) {
    try {
      const res = await axios.post(`${API_BASE}/auth/team/login`, {
        teamId: `team${i}`,
        password: `teampass${i}`
      });
      logTest(`Team${i} Login (team${i}/teampass${i})`, res.data.success);
    } catch (err: any) {
      logTest(`Team${i} Login (team${i}/teampass${i})`, false, err.response?.data?.message);
    }
  }

  // Test test account
  try {
    const res = await axios.post(`${API_BASE}/auth/team/login`, {
      teamId: 'test',
      password: 'test1'
    });
    logTest('Test Account Login (test/test1)', res.data.success);
  } catch (err: any) {
    logTest('Test Account Login (test/test1)', false, err.response?.data?.message);
  }
}

async function testPhaseAccessControl() {
  console.log('\n━━━ PHASE ACCESS CONTROL TESTS ━━━\n');

  // Create a fresh test team
  const testTeamName = `testphase_${Date.now()}`;
  const testPassword = 'testpass123';
  const passwordHash = await bcrypt.hash(testPassword, 10);

  const testTeam = await prisma.team.create({
    data: {
      teamName: testTeamName,
      teamNumber: 9999,
      passwordHash
    }
  });

  // Create session
  await prisma.teamSession.create({
    data: {
      teamId: testTeam.id,
      startedAt: new Date(),
      sessionEndTime: new Date(Date.now() + 60 * 60 * 1000),
      status: 'active'
    }
  });

  // Login to get token
  const loginRes = await axios.post(`${API_BASE}/auth/team/login`, {
    teamId: testTeamName,
    password: testPassword
  });

  const token = loginRes.data.token;
  const headers = { Authorization: `Bearer ${token}` };

  // Test 1: Phase 2 should be locked initially
  console.log('\n--- Phase 2 Lock Tests (Before Phase 1 Completion) ---');
  
  try {
    await axios.get(`${API_BASE}/phase2/questions`, { headers });
    logTest('Phase 2 Questions (should be blocked)', false, 'Request succeeded when it should fail');
  } catch (err: any) {
    const isBlocked = err.response?.status === 403 && err.response?.data?.reason === 'PHASE1_INCOMPLETE';
    logTest('Phase 2 Questions Blocked', isBlocked, `Status: ${err.response?.status}`);
  }

  try {
    await axios.post(`${API_BASE}/phase2/start`, {}, { headers });
    logTest('Phase 2 Start (should be blocked)', false, 'Request succeeded when it should fail');
  } catch (err: any) {
    const isBlocked = err.response?.status === 403;
    logTest('Phase 2 Start Blocked', isBlocked, `Status: ${err.response?.status}`);
  }

  // Test 2: Check phase status
  const statusRes = await axios.get(`${API_BASE}/game/phase-status`, { headers });
  logTest('Phase Status Endpoint', statusRes.data.phase1Complete === false, 
    `Phase 1 complete: ${statusRes.data.phase1Complete}`);

  // Test 3: Simulate Phase 1 completion
  console.log('\n--- Simulating Phase 1 Completion ---');
  
  const realFiles = await prisma.fileNode.findMany({ where: { isReal: true } });
  
  for (const file of realFiles) {
    await prisma.teamFileProgress.create({
      data: {
        teamId: testTeam.id,
        fileId: file.id,
        isOpened: true,
        isSolved: true,
        openedAt: new Date(),
        solvedAt: new Date(),
        phase: 'PHASE1'
      }
    });
  }

  logTest('Phase 1 Completion Simulated', true, `${realFiles.length} files marked as solved`);

  // Test 4: Check phase status after completion
  const statusRes2 = await axios.get(`${API_BASE}/game/phase-status`, { headers });
  logTest('Phase Status After Completion', statusRes2.data.phase1Complete === true,
    `Phase 1 complete: ${statusRes2.data.phase1Complete}, Phase 2 unlocked: ${statusRes2.data.phase2Unlocked}`);

  // Test 5: Phase 2 should now be accessible
  console.log('\n--- Phase 2 Access Tests (After Phase 1 Completion) ---');
  
  try {
    const questionsRes = await axios.get(`${API_BASE}/phase2/questions`, { headers });
    logTest('Phase 2 Questions Accessible', questionsRes.status === 200, 
      `${questionsRes.data.questions?.length || 0} questions received`);
  } catch (err: any) {
    logTest('Phase 2 Questions Accessible', false, err.response?.data?.message);
  }

  // Cleanup
  await prisma.teamFileProgress.deleteMany({ where: { teamId: testTeam.id } });
  await prisma.teamSession.deleteMany({ where: { teamId: testTeam.id } });
  await prisma.team.delete({ where: { id: testTeam.id } });
  
  logTest('Test Team Cleanup', true);
}

async function testPersistence() {
  console.log('\n━━━ PERSISTENCE TESTS ━━━\n');

  // Create another test team
  const testTeamName = `testpersist_${Date.now()}`;
  const testPassword = 'testpass123';
  const passwordHash = await bcrypt.hash(testPassword, 10);

  const testTeam = await prisma.team.create({
    data: {
      teamName: testTeamName,
      teamNumber: 9998,
      passwordHash
    }
  });

  await prisma.teamSession.create({
    data: {
      teamId: testTeam.id,
      startedAt: new Date(),
      sessionEndTime: new Date(Date.now() + 60 * 60 * 1000),
      status: 'active',
      phaseCompleted: true,
      phase: 'PHASE2'
    }
  });

  // Create file progress for Phase 1 completion
  const realFiles = await prisma.fileNode.findMany({ where: { isReal: true } });
  for (const file of realFiles) {
    await prisma.teamFileProgress.create({
      data: {
        teamId: testTeam.id,
        fileId: file.id,
        isOpened: true,
        isSolved: true,
        openedAt: new Date(),
        solvedAt: new Date(),
        phase: 'PHASE1'
      }
    });
  }

  // Login first time
  const loginRes1 = await axios.post(`${API_BASE}/auth/team/login`, {
    teamId: testTeamName,
    password: testPassword
  });

  const token1 = loginRes1.data.token;
  const headers1 = { Authorization: `Bearer ${token1}` };

  // Check status
  const statusRes1 = await axios.get(`${API_BASE}/game/phase-status`, { headers: headers1 });
  logTest('Phase Status Persists After Login', statusRes1.data.phase1Complete === true);

  // Logout
  await axios.post(`${API_BASE}/auth/team/logout`, {}, { headers: headers1 });
  logTest('Team Logout', true);

  // Login again
  const loginRes2 = await axios.post(`${API_BASE}/auth/team/login`, {
    teamId: testTeamName,
    password: testPassword
  });

  const token2 = loginRes2.data.token;
  const headers2 = { Authorization: `Bearer ${token2}` };

  // Check status again
  const statusRes2 = await axios.get(`${API_BASE}/game/phase-status`, { headers: headers2 });
  logTest('Phase Status Persists After Logout/Login', statusRes2.data.phase1Complete === true);

  // Cleanup - delete file progress first
  await prisma.teamFileProgress.deleteMany({ where: { teamId: testTeam.id } });
  await prisma.teamSession.deleteMany({ where: { teamId: testTeam.id } });
  await prisma.team.delete({ where: { id: testTeam.id } });
  
  logTest('Persistence Test Cleanup', true);
}

async function testDirectURLAccess() {
  console.log('\n━━━ DIRECT URL ACCESS PROTECTION ━━━\n');

  // Create a team without Phase 1 completion
  const testTeamName = `testurl_${Date.now()}`;
  const testPassword = 'testpass123';
  const passwordHash = await bcrypt.hash(testPassword, 10);

  const testTeam = await prisma.team.create({
    data: {
      teamName: testTeamName,
      teamNumber: 9997,
      passwordHash
    }
  });

  await prisma.teamSession.create({
    data: {
      teamId: testTeam.id,
      startedAt: new Date(),
      sessionEndTime: new Date(Date.now() + 60 * 60 * 1000),
      status: 'active'
    }
  });

  const loginRes = await axios.post(`${API_BASE}/auth/team/login`, {
    teamId: testTeamName,
    password: testPassword
  });

  const token = loginRes.data.token;
  const headers = { Authorization: `Bearer ${token}` };

  // Try to directly access Phase 2 endpoints
  const phase2Tests = [
    { method: 'GET', endpoint: '/phase2/questions' },
    { method: 'POST', endpoint: '/phase2/start' }
  ];

  for (const test of phase2Tests) {
    try {
      if (test.method === 'GET') {
        await axios.get(`${API_BASE}${test.endpoint}`, { headers });
      } else {
        await axios.post(`${API_BASE}${test.endpoint}`, {}, { headers });
      }
      logTest(`Direct Access to ${test.endpoint} Blocked`, false, 'Request succeeded');
    } catch (err: any) {
      const isBlocked = err.response?.status === 403;
      logTest(`Direct Access to ${test.endpoint} Blocked`, isBlocked, 
        `Status: ${err.response?.status}`);
    }
  }

  // Cleanup
  await prisma.teamSession.deleteMany({ where: { teamId: testTeam.id } });
  await prisma.team.delete({ where: { id: testTeam.id } });
  
  logTest('URL Access Test Cleanup', true);
}

async function runAllTests() {
  console.log('═══════════════════════════════════════════');
  console.log('  CODESPHERE COMPREHENSIVE QA TEST SUITE');
  console.log('═══════════════════════════════════════════\n');

  try {
    await testAuthentication();
    await testPhaseAccessControl();
    await testPersistence();
    await testDirectURLAccess();
  } catch (err) {
    console.error('\n❌ Test suite error:', err);
  }

  console.log('\n═══════════════════════════════════════════');
  console.log('  TEST RESULTS SUMMARY');
  console.log('═══════════════════════════════════════════\n');

  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;
  const total = results.length;

  console.log(`Total Tests: ${total}`);
  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`Success Rate: ${((passed / total) * 100).toFixed(1)}%\n`);

  if (failed > 0) {
    console.log('Failed Tests:');
    results.filter(r => !r.passed).forEach(r => {
      console.log(`  ❌ ${r.name}${r.details ? ` - ${r.details}` : ''}`);
    });
  }

  await prisma.$disconnect();
}

runAllTests();
