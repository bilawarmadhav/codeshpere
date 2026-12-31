import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Reset database (optional, for development)
  await prisma.auditLog.deleteMany();
  await prisma.teamFileProgress.deleteMany();
  await prisma.submission.deleteMany();
  await prisma.fileAccessAttempt.deleteMany();
  await prisma.teamSession.deleteMany();
  await prisma.acceptedAnswer.deleteMany();
  await prisma.fileNode.deleteMany();
  await prisma.team.deleteMany();
  await prisma.admin.deleteMany();

  // Create admin
  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  await prisma.admin.create({
    data: {
      username: 'admin',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  // Create teams (team1–team10)
  for (let i = 1; i <= 10; i++) {
    const passwordHash = await bcrypt.hash(`teampass${i}`, 10);
    await prisma.team.create({
      data: {
        teamName: `team${i}`,
        teamNumber: i,
        passwordHash,
      },
    });
  }

  // Tester account — login: test / test1
  const testerHash = await bcrypt.hash('test1', 10);
  await prisma.team.create({
    data: {
      teamName: 'test',
      teamNumber: 99,
      passwordHash: testerHash,
    },
  });
  console.log('Tester account created: username=test  password=test1');

  // Create 14 files (7 real, 7 fake)
  const filesData = [
    // 7 Real Files
    {
      fileName: 'root_access',
      displayName: 'INIT_SYSTEM.exe',
      isReal: true,
      openPassword: 'start', // Initial password to give out organically
      contentType: 'text',
      clueContent: 'The system sleeps. To wake it, you must feed it the first prime that is palindromic in base 10 and binary. A small digit.',
      hint: 'Think low numbers. Is 3 binary palindromic? No, 11.',
      nextPassword: 'echo-chamber',
      points: 10,
      sortOrder: 1,
      answers: ['3']
    },
    {
      fileName: 'echo_chamber',
      displayName: 'Protocol_Echo.log',
      isReal: true,
      openPassword: 'echo-chamber',
      contentType: 'code',
      clueContent: 'function test(a,b) { return a ^ b; }\\nWhat is test(42, 42)?',
      hint: 'XOR logic.',
      nextPassword: 'void-state',
      points: 10,
      sortOrder: 2,
      answers: ['0', 'zero']
    },
    {
      fileName: 'void_state',
      displayName: 'NULL_POINTER.tmp',
      isReal: true,
      openPassword: 'void-state',
      contentType: 'pattern',
      clueContent: 'O T T F F S S _ _\\nWhat are the next two?',
      hint: 'Count with your words.',
      nextPassword: 'ghost-loop',
      points: 10,
      sortOrder: 3,
      answers: ['e n', 'en']
    },
    {
      fileName: 'ghost_loop',
      displayName: 'Recursive_Entity.sig',
      isReal: true,
      openPassword: 'ghost-loop',
      contentType: 'text',
      clueContent: 'I have no body but I can be called. I return to myself until I stack overflow. What am I?',
      hint: 'A programming concept.',
      nextPassword: 'dead-reckon',
      points: 10,
      sortOrder: 4,
      answers: ['recursion', 'recursive function']
    },
    {
      fileName: 'dead_reckon',
      displayName: 'Pathfinder.key',
      isReal: true,
      openPassword: 'dead-reckon',
      contentType: 'code',
      clueContent: '01000010 01101111 01101111',
      hint: 'Binary to ASCII.',
      nextPassword: 'final-frame',
      points: 10,
      sortOrder: 5,
      answers: ['boo']
    },
    {
      fileName: 'final_frame',
      displayName: 'Event_Horizon.bin',
      isReal: true,
      openPassword: 'final-frame',
      contentType: 'text',
      clueContent: 'The speed of light in a vacuum is exactly 299,792,458. What units?',
      hint: 'Standard scientific units.',
      nextPassword: 'core-dump',
      points: 10,
      sortOrder: 6,
      answers: ['m/s', 'meters per second']
    },
    {
      fileName: 'core_dump',
      displayName: 'CORE_DUMP.sys',
      isReal: true,
      openPassword: 'core-dump',
      contentType: 'text',
      clueContent: 'This is the final barrier. Translate to English: Caeser shift +1: "BQQMF"',
      hint: 'A simple fruit.',
      nextPassword: 'COMPLETE',
      points: 10,
      sortOrder: 7,
      answers: ['apple']
    },

    // 7 Fake Files (Dead trails)
    {
      fileName: 'fake1',
      displayName: 'DO_NOT_OPEN.txt',
      isReal: false,
      openPassword: 'apple', // might overlap mistakenly or intentionally
      contentType: 'fake',
      fakeContent: 'Curiosity killed the process. Invalid trail.',
      points: 0,
      sortOrder: 8,
      answers: []
    },
    {
      fileName: 'fake2',
      displayName: 'Hidden_Config.ini',
      isReal: false,
      openPassword: 'admin',
      contentType: 'fake',
      fakeContent: 'An admin was here, but no secrets remain.',
      points: 0,
      sortOrder: 9,
      answers: []
    },
    {
      fileName: 'fake3',
      displayName: 'Trash_Bin.dat',
      isReal: false,
      openPassword: '1234',
      contentType: 'fake',
      fakeContent: 'File corrupted. Re-tracing is advised.',
      points: 0,
      sortOrder: 10,
      answers: []
    },
    {
      fileName: 'fake4',
      displayName: 'Red_Herring.sh',
      isReal: false,
      openPassword: 'password',
      contentType: 'fake',
      fakeContent: 'echo "You are lost in the filesystem." \\n exit 1',
      points: 0,
      sortOrder: 11,
      answers: []
    },
    {
      fileName: 'fake5',
      displayName: 'Lost_Fragment.pkg',
      isReal: false,
      openPassword: 'root',
      contentType: 'fake',
      fakeContent: 'Access granted. But to a barren wasteland.',
      points: 0,
      sortOrder: 12,
      answers: []
    },
    {
      fileName: 'fake6',
      displayName: 'System_Log_Old.log',
      isReal: false,
      openPassword: '0000',
      contentType: 'fake',
      fakeContent: 'ERROR 404: The truth is not found in old ruins.',
      points: 0,
      sortOrder: 13,
      answers: []
    },
    {
      fileName: 'fake7',
      displayName: 'Mirage.dll',
      isReal: false,
      openPassword: 'mirage',
      contentType: 'fake',
      fakeContent: 'Dynamic Link Library failed to load. The path is false.',
      points: 0,
      sortOrder: 14,
      answers: []
    }
  ];

  for (const fileData of filesData) {
    const { answers, ...data } = fileData;
    const fileNode = await prisma.fileNode.create({
      data: data,
    });

    if (answers && answers.length > 0) {
      await Promise.all(
        answers.map(ans => 
          prisma.acceptedAnswer.create({
            data: {
              fileId: fileNode.id,
              answerText: ans.toLowerCase(),
              normalizedAnswer: ans.toLowerCase().replace(/\s+/g, '')
            }
          })
        )
      );
    }
  }

  console.log('Database seeded perfectly!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
