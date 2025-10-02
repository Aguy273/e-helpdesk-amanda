const { PrismaClient } = require('@prisma/client');
const { faker } = require('@faker-js/faker');
const hashPassword = require('../../src/utils/hashPassword');

const prisma = new PrismaClient();

async function main() {
  try {
    console.log('🌱 Seeding database...');

    // Clear existing data (optional - remove if you want to keep existing data)
    console.log('🗑️ Clearing existing data...');
    await prisma.chatResponse.deleteMany();
    await prisma.chat.deleteMany();

    await prisma.reportResponse.deleteMany();
    await prisma.report.deleteMany();
    await prisma.broadcast.deleteMany();
    await prisma.user.deleteMany();
    await prisma.role.deleteMany();

    await prisma.fAQ.deleteMany();

    // Seed Roles
    console.log('👥 Seeding roles...');
    const roles = await prisma.role.createMany({
      data: [{ name: 'ADMIN' }, { name: 'MASTER' }, { name: 'STAFF' }],
    });

    // Get created roles
    const createdRoles = await prisma.role.findMany();
    const adminRole = createdRoles.find((role) => role.name === 'ADMIN');
    const masterRole = createdRoles.find((role) => role.name === 'MASTER');
    const staffRole = createdRoles.find((role) => role.name === 'STAFF');

    // Seed Users
    console.log('👤 Seeding users...');
    const users = [];

    // Create 1 admin
    users.push({
      name: 'Administrator',
      email: 'admin@amanda.com',
      phone: faker.phone.number(),
      password: hashPassword('password'),
      roleId: adminRole.id,
      hireDate: faker.date.past({ years: 2 }),
    });

    users.push({
      name: 'Master Admin',
      email: 'master@amanda.com',
      phone: faker.phone.number(),
      password: hashPassword('password'),
      roleId: masterRole.id,
      hireDate: faker.date.past({ years: 2 }),
    });

    users.push({
      name: 'Staff',
      email: 'staff@amanda.com',
      phone: faker.phone.number(),
      password: hashPassword('password'),
      roleId: staffRole.id,
      hireDate: faker.date.past({ years: 2 }),
    });

    // Create 2-3 masters
    for (let i = 0; i < 3; i++) {
      users.push({
        name: faker.person.fullName(),
        email: faker.internet.email(),
        phone: faker.phone.number(),
        password: hashPassword('password'),
        roleId: masterRole.id,
        hireDate: faker.date.past({ years: 1 }),
      });
    }

    // Create 10-15 staff
    for (let i = 0; i < 12; i++) {
      users.push({
        name: faker.person.fullName(),
        email: faker.internet.email(),
        phone: faker.datatype.boolean() ? faker.phone.number() : null,
        password: hashPassword('password'),
        roleId: staffRole.id,
        hireDate: faker.date.past({ years: 1 }),
      });
    }

    await prisma.user.createMany({ data: users });
    const createdUsers = await prisma.user.findMany();

    // Seed FAQs
    console.log('❓ Seeding FAQs...');
    const faqTypes = ['TEXT', 'ARTICLE', 'FILE'];
    const faqs = [];

    for (let i = 0; i < 25; i++) {
      faqs.push({
        question:
          faker.helpers.arrayElement([
            'How do I reset my password?',
            'Where can I find my employee handbook?',
            'How do I request time off?',
            'Who should I contact for IT support?',
            'What is the company policy on remote work?',
            'How do I access my payroll information?',
            'Where can I find training materials?',
            'How do I report a technical issue?',
            'What are the office hours?',
            'How do I update my personal information?',
          ]) +
          ' ' +
          faker.lorem.sentence(),
        answer: faker.lorem.paragraphs(faker.number.int({ min: 1, max: 3 })),
        type: faker.helpers.arrayElement(faqTypes),
      });
    }

    await prisma.fAQ.createMany({ data: faqs });

    // Seed Reports
    console.log('📊 Seeding reports...');
    const reportStatuses = ['PENDING', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
    const reports = [];

    for (let i = 0; i < 30; i++) {
      const randomUser = faker.helpers.arrayElement(createdUsers);
      reports.push({
        title:
          faker.helpers.arrayElement([
            'System Performance Issue',
            'Login Problem Report',
            'Database Connection Error',
            'UI/UX Improvement Request',
            'Security Vulnerability Report',
            'Feature Request',
            'Bug Report',
            'Network Connectivity Issue',
            'Email Delivery Problem',
            'Mobile App Crash Report',
          ]) +
          ' - ' +
          faker.lorem.words(2),
        description: faker.lorem.paragraphs(
          faker.number.int({ min: 2, max: 4 })
        ),
        status: faker.helpers.arrayElement(reportStatuses),
        userId: randomUser.id,
      });
    }

    await prisma.report.createMany({ data: reports });

    // Seed Chats
    console.log('💬 Seeding chats...');
    const chats = [];

    // Create multiple chat messages for random users
    for (let i = 0; i < 100; i++) {
      const randomUser = faker.helpers.arrayElement(createdUsers);
      chats.push({
        userId: randomUser.id,
        message: faker.helpers.arrayElement([
          faker.lorem.sentence(),
          faker.company.catchPhrase(),
          `Hi, I need help with ${faker.lorem.words(3)}`,
          `Can someone assist me with ${faker.lorem.words(4)}?`,
          faker.lorem.paragraph(),
          `Issue resolved, thank you!`,
          `Still waiting for response on ${faker.lorem.words(2)}`,
          faker.lorem.sentences(2),
        ]),
        createdAt: faker.date.recent({ days: 30 }),
      });
    }

    await prisma.chat.createMany({ data: chats });

    // Summary
    const counts = {
      roles: await prisma.role.count(),
      users: await prisma.user.count(),
      faqs: await prisma.fAQ.count(),
      reports: await prisma.report.count(),
      chats: await prisma.chat.count(),
    };

    console.log('✅ Seeding completed successfully!');
    console.log('📈 Database summary:');
    console.log(`   - Roles: ${counts.roles}`);
    console.log(`   - Users: ${counts.users}`);
    console.log(`   - FAQs: ${counts.faqs}`);
    console.log(`   - Reports: ${counts.reports}`);
    console.log(`   - Chats: ${counts.chats}`);
  } catch (error) {
    console.error('❌ Error during seeding:', error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
