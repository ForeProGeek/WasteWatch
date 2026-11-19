// ============================================
// WasteWatch - Database Seeding Script
// Populates test users, reports, and tasks
// ============================================

import { PrismaClient, Role, WasteType, WasteSeverity, ReportStatus, TaskStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting WasteWatch database seeding...');

  // Clean existing data
  await prisma.notification.deleteMany();
  await prisma.collectionTask.deleteMany();
  await prisma.wasteReport.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('Password123!', 10);

  // 1. Seed Users
  console.log('👤 Creating users...');
  const admin = await prisma.user.create({
    data: {
      email: 'admin@wastewatch.ng',
      passwordHash,
      firstName: 'Admin',
      lastName: 'Officer',
      role: Role.ADMIN,
      phone: '+2348011112222',
    },
  });

  const collector1 = await prisma.user.create({
    data: {
      email: 'collector1@wastewatch.ng',
      passwordHash,
      firstName: 'Babatunde',
      lastName: 'Ojo',
      role: Role.COLLECTOR,
      phone: '+2348022223333',
    },
  });

  const collector2 = await prisma.user.create({
    data: {
      email: 'collector2@wastewatch.ng',
      passwordHash,
      firstName: 'Chidi',
      lastName: 'Eze',
      role: Role.COLLECTOR,
      phone: '+2348033334444',
    },
  });

  const citizen = await prisma.user.create({
    data: {
      email: 'citizen@example.com',
      passwordHash,
      firstName: 'Amina',
      lastName: 'Bello',
      role: Role.CITIZEN,
      phone: '+2348055556666',
    },
  });

  console.log(`✅ Users created: Admin (${admin.email}), Collectors (${collector1.email}, ${collector2.email}), Citizen (${citizen.email})`);

  // 2. Seed Reports (Lagos, Nigeria area)
  console.log('📍 Creating sample waste reports...');

  const report1 = await prisma.wasteReport.create({
    data: {
      reporterId: citizen.id,
      title: 'Overflowing dumpster at bus stop',
      description: 'Household waste overflowing onto the sidewalk, blocking pedestrian walkway.',
      wasteType: WasteType.HOUSEHOLD,
      severity: WasteSeverity.HIGH,
      status: ReportStatus.ASSIGNED,
      latitude: 6.5244,
      longitude: 3.3792,
      address: 'Commercial Avenue, Yaba, Lagos',
      city: 'Lagos',
      state: 'Lagos',
      imageUrls: ['https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=800&q=80'],
    },
  });

  const report2 = await prisma.wasteReport.create({
    data: {
      reporterId: citizen.id,
      title: 'Discarded electronics near canal',
      description: 'Old monitors, batteries, and broken circuit boards dumped along the drainage canal.',
      wasteType: WasteType.ELECTRONIC,
      severity: WasteSeverity.CRITICAL,
      status: ReportStatus.IN_PROGRESS,
      latitude: 6.5956,
      longitude: 3.3444,
      address: 'Obafemi Awolowo Way, Ikeja, Lagos',
      city: 'Ikeja',
      state: 'Lagos',
      imageUrls: ['https://images.unsplash.com/photo-1605600659908-0ef719419d41?auto=format&fit=crop&w=800&q=80'],
    },
  });

  const report3 = await prisma.wasteReport.create({
    data: {
      reporterId: citizen.id,
      title: 'Construction rubble blocking alley',
      description: 'Broken concrete, cement bags, and tiles dumped after renovation work.',
      wasteType: WasteType.CONSTRUCTION,
      severity: WasteSeverity.MEDIUM,
      status: ReportStatus.PENDING,
      latitude: 6.4312,
      longitude: 3.4682,
      address: 'Admiralty Way, Lekki Phase 1, Lagos',
      city: 'Lekki',
      state: 'Lagos',
      imageUrls: ['https://images.unsplash.com/photo-1590674899484-d5640e854abe?auto=format&fit=crop&w=800&q=80'],
    },
  });

  const report4 = await prisma.wasteReport.create({
    data: {
      reporterId: citizen.id,
      title: 'Organic food market waste accumulation',
      description: 'Decomposing vegetable and fruit waste attracting pests near residential area.',
      wasteType: WasteType.ORGANIC,
      severity: WasteSeverity.HIGH,
      status: ReportStatus.RESOLVED,
      latitude: 6.4531,
      longitude: 3.3958,
      address: 'Marina Road, Lagos Island, Lagos',
      city: 'Lagos Island',
      state: 'Lagos',
      imageUrls: ['https://images.unsplash.com/photo-1528323273322-d81458248d40?auto=format&fit=crop&w=800&q=80'],
      resolvedAt: new Date(),
    },
  });

  console.log('✅ Created 4 sample waste reports');

  // 3. Seed Tasks
  console.log('🚛 Creating collection tasks...');

  await prisma.collectionTask.create({
    data: {
      reportId: report1.id,
      collectorId: collector1.id,
      status: TaskStatus.ASSIGNED,
      priority: 3,
      notes: 'Truck #4 dispatched for Yaba zone clearance.',
    },
  });

  await prisma.collectionTask.create({
    data: {
      reportId: report2.id,
      collectorId: collector2.id,
      status: TaskStatus.IN_PROGRESS,
      priority: 4,
      notes: 'Hazardous e-waste handling gear required.',
    },
  });

  console.log('✅ Created sample collection tasks');

  console.log('\n🎉 Database seeding finished successfully!');
  console.log('--------------------------------------------------');
  console.log('Test Accounts (Password for all: Password123!)');
  console.log('  Admin:     admin@wastewatch.ng');
  console.log('  Collector: collector1@wastewatch.ng');
  console.log('  Citizen:   citizen@example.com');
  console.log('--------------------------------------------------');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
