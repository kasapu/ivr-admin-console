import { PrismaClient, MessageType, MessageStatus, Language, Channel, HooType, DayOfWeek, PhoneCategory } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create States
  const states = [
    { code: 'CA', name: 'California', timezone: 'America/Los_Angeles' },
    { code: 'TX', name: 'Texas', timezone: 'America/Chicago' },
    { code: 'NY', name: 'New York', timezone: 'America/New_York' },
    { code: 'FL', name: 'Florida', timezone: 'America/New_York' },
    { code: 'IL', name: 'Illinois', timezone: 'America/Chicago' },
    { code: 'OH', name: 'Ohio', timezone: 'America/New_York' },
    { code: 'GA', name: 'Georgia', timezone: 'America/New_York' },
    { code: 'NC', name: 'North Carolina', timezone: 'America/New_York' },
    { code: 'MI', name: 'Michigan', timezone: 'America/New_York' },
    { code: 'PA', name: 'Pennsylvania', timezone: 'America/New_York' },
  ];

  for (const state of states) {
    await prisma.state.upsert({
      where: { code: state.code },
      update: {},
      create: state,
    });
  }
  console.log('States seeded');

  // Create Queues
  const queues = [
    { name: 'Energy Assistance', description: 'Energy assistance program queue', state: null, timezone: 'America/New_York', createdBy: 'seed' },
    { name: 'Home Solutions', description: 'Home solutions support queue', state: null, timezone: 'America/New_York', createdBy: 'seed' },
    { name: 'Customer Service', description: 'General customer service', state: null, timezone: 'America/New_York', createdBy: 'seed' },
    { name: 'Emergency', description: 'Emergency outage queue', state: null, timezone: 'America/New_York', createdBy: 'seed' },
    { name: 'Billing', description: 'Billing support queue', state: null, timezone: 'America/New_York', createdBy: 'seed' },
    { name: 'Energy Assistance - CA', description: 'California Energy Assistance', state: 'CA', timezone: 'America/Los_Angeles', createdBy: 'seed' },
    { name: 'Energy Assistance - TX', description: 'Texas Energy Assistance', state: 'TX', timezone: 'America/Chicago', createdBy: 'seed' },
  ];

  const createdQueues: Record<string, string> = {};
  for (const queue of queues) {
    const q = await prisma.queue.upsert({
      where: { name_state: { name: queue.name, state: queue.state } },
      update: {},
      create: queue,
    });
    createdQueues[queue.name] = q.id;
  }
  console.log('Queues seeded');

  // Create Messages
  const messages = [
    {
      title: 'Winter Energy Assistance Broadcast',
      type: MessageType.BROADCAST,
      state: null,
      language: Language.EN,
      channel: Channel.IVR,
      content: 'We are currently experiencing high call volumes due to the winter storm. Energy assistance programs are available. Please stay on the line and a representative will assist you shortly.',
      priority: 10,
      status: MessageStatus.PROD,
      startDate: new Date('2024-11-01'),
      endDate: new Date('2025-03-31'),
      hoursStart: '08:00',
      hoursEnd: '18:00',
      timezone: 'America/New_York',
      tags: ['winter', 'energy', 'storm'],
      createdBy: 'admin@company.com',
    },
    {
      title: 'Energy Assistance - California State Message',
      type: MessageType.STATE_LOCAL,
      state: 'CA',
      language: Language.EN,
      channel: Channel.IVR,
      content: 'If you are a California resident and need help with your energy bill, California LIHEAP assistance may be available to you. Our team is ready to help.',
      priority: 5,
      status: MessageStatus.PROD,
      startDate: new Date('2024-10-01'),
      endDate: new Date('2025-09-30'),
      timezone: 'America/Los_Angeles',
      tags: ['california', 'liheap', 'energy-assistance'],
      createdBy: 'editor@company.com',
    },
    {
      title: 'Spanish Language Energy Message',
      type: MessageType.BROADCAST,
      state: null,
      language: Language.ES,
      channel: Channel.IVR,
      content: 'Si necesita asistencia con su factura de energía, tenemos representantes disponibles para ayudarle en español.',
      priority: 3,
      status: MessageStatus.PROD,
      tags: ['spanish', 'bilingual'],
      timezone: 'America/New_York',
      createdBy: 'admin@company.com',
    },
    {
      title: 'Holiday Hours Notification 2025',
      type: MessageType.BROADCAST,
      state: null,
      language: Language.EN,
      channel: Channel.IVR,
      content: 'Please note our offices will be closed on December 25th for Christmas. We will resume normal business hours on December 26th. For emergencies, please press 9.',
      priority: 8,
      status: MessageStatus.TEST,
      startDate: new Date('2025-12-20'),
      endDate: new Date('2026-01-02'),
      timezone: 'America/New_York',
      tags: ['holiday', 'christmas', '2025'],
      createdBy: 'editor@company.com',
    },
    {
      title: 'Texas Winter Storm Emergency Message',
      type: MessageType.STATE_LOCAL,
      state: 'TX',
      language: Language.EN,
      channel: Channel.IVR,
      content: 'Due to the winter storm affecting Texas, we have activated emergency response protocols. If you are experiencing a power outage, press 1. For heating assistance, press 2.',
      priority: 15,
      status: MessageStatus.DRAFT,
      timezone: 'America/Chicago',
      tags: ['texas', 'emergency', 'winter-storm'],
      createdBy: 'editor@company.com',
    },
    {
      title: 'Summer Energy Assistance Program',
      type: MessageType.BROADCAST,
      state: null,
      language: Language.EN,
      channel: Channel.IVR,
      content: 'Summer energy assistance programs are now available. If you need help managing your cooling costs, our energy specialists are ready to assist you Monday through Friday.',
      priority: 4,
      status: MessageStatus.DRAFT,
      startDate: new Date('2025-06-01'),
      endDate: new Date('2025-09-30'),
      timezone: 'America/New_York',
      tags: ['summer', 'cooling', 'assistance'],
      createdBy: 'admin@company.com',
    },
  ];

  const createdMessages: string[] = [];
  for (const msg of messages) {
    const m = await prisma.message.create({ data: msg });
    createdMessages.push(m.id);

    // Create initial version
    await prisma.messageVersion.create({
      data: {
        messageId: m.id,
        version: 1,
        snapshot: m as any,
        createdBy: msg.createdBy,
      },
    });
  }
  console.log('Messages seeded');

  // Create Hours of Operation
  const days = [DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY, DayOfWeek.THURSDAY, DayOfWeek.FRIDAY];
  const energyQueueId = createdQueues['Energy Assistance'];
  const homeQueueId = createdQueues['Home Solutions'];
  const csQueueId = createdQueues['Customer Service'];
  const billingQueueId = createdQueues['Billing'];

  for (const day of days) {
    await prisma.hoursOfOperation.create({
      data: {
        queueId: energyQueueId,
        dayOfWeek: day,
        openTime: '08:00',
        closeTime: '18:00',
        timezone: 'America/New_York',
        type: HooType.REGULAR,
        createdBy: 'seed',
      },
    });
    await prisma.hoursOfOperation.create({
      data: {
        queueId: homeQueueId,
        dayOfWeek: day,
        openTime: '09:00',
        closeTime: '17:00',
        timezone: 'America/New_York',
        type: HooType.REGULAR,
        createdBy: 'seed',
      },
    });
    await prisma.hoursOfOperation.create({
      data: {
        queueId: csQueueId,
        dayOfWeek: day,
        openTime: '07:00',
        closeTime: '20:00',
        timezone: 'America/New_York',
        type: HooType.REGULAR,
        createdBy: 'seed',
      },
    });
    await prisma.hoursOfOperation.create({
      data: {
        queueId: billingQueueId,
        dayOfWeek: day,
        openTime: '08:00',
        closeTime: '17:00',
        timezone: 'America/New_York',
        type: HooType.REGULAR,
        createdBy: 'seed',
      },
    });
  }

  // Saturday hours for CS
  await prisma.hoursOfOperation.create({
    data: {
      queueId: csQueueId,
      dayOfWeek: DayOfWeek.SATURDAY,
      openTime: '09:00',
      closeTime: '14:00',
      timezone: 'America/New_York',
      type: HooType.REGULAR,
      createdBy: 'seed',
    },
  });

  // Holiday exceptions
  await prisma.hoursOfOperation.create({
    data: {
      queueId: energyQueueId,
      type: HooType.HOLIDAY,
      effectiveDate: new Date('2025-12-25'),
      label: 'Christmas Day 2025',
      isClosed: true,
      timezone: 'America/New_York',
      createdBy: 'seed',
    },
  });

  await prisma.hoursOfOperation.create({
    data: {
      queueId: energyQueueId,
      type: HooType.HOLIDAY,
      effectiveDate: new Date('2025-01-01'),
      label: "New Year's Day 2025",
      isClosed: true,
      timezone: 'America/New_York',
      createdBy: 'seed',
    },
  });

  await prisma.hoursOfOperation.create({
    data: {
      queueId: energyQueueId,
      type: HooType.SPECIAL,
      effectiveDate: new Date('2025-11-28'),
      openTime: '08:00',
      closeTime: '13:00',
      label: 'Thanksgiving Day 2025 - Half Day',
      isClosed: false,
      timezone: 'America/New_York',
      createdBy: 'seed',
    },
  });

  console.log('Hours of Operation seeded');

  // Create Phone Numbers
  const phoneNumbers = [
    {
      number: '1-800-555-0100',
      label: 'Energy Assistance Main Line',
      category: PhoneCategory.ENERGY_ASSISTANCE,
      state: null,
      description: 'Main energy assistance hotline for all states',
      isReadToCustomer: true,
      notes: 'Available M-F 8am-6pm ET',
      createdBy: 'seed',
    },
    {
      number: '1-800-555-0101',
      label: 'Energy Assistance - California',
      category: PhoneCategory.ENERGY_ASSISTANCE,
      state: 'CA',
      description: 'California-specific energy assistance line',
      isReadToCustomer: true,
      notes: 'California LIHEAP program line',
      createdBy: 'seed',
    },
    {
      number: '1-800-555-0102',
      label: 'Energy Assistance - Texas',
      category: PhoneCategory.ENERGY_ASSISTANCE,
      state: 'TX',
      description: 'Texas energy assistance program line',
      isReadToCustomer: true,
      createdBy: 'seed',
    },
    {
      number: '1-800-555-0200',
      label: 'Home Solutions Main Line',
      category: PhoneCategory.HOME_SOLUTIONS,
      state: null,
      description: 'Home solutions and energy efficiency programs',
      isReadToCustomer: true,
      notes: 'Smart thermostat and insulation programs',
      createdBy: 'seed',
    },
    {
      number: '1-800-555-0300',
      label: 'Emergency Outage Hotline',
      category: PhoneCategory.EMERGENCY,
      state: null,
      description: '24/7 emergency outage reporting line',
      isReadToCustomer: true,
      notes: '24/7 availability',
      createdBy: 'seed',
    },
    {
      number: '1-800-555-0400',
      label: 'Billing Support',
      category: PhoneCategory.BILLING,
      state: null,
      description: 'General billing inquiries and payment arrangements',
      isReadToCustomer: true,
      createdBy: 'seed',
    },
    {
      number: '1-800-555-0500',
      label: 'Customer Service',
      category: PhoneCategory.CUSTOMER_SERVICE,
      state: null,
      description: 'General customer service line',
      isReadToCustomer: false,
      notes: 'Internal routing only',
      createdBy: 'seed',
    },
  ];

  for (const phone of phoneNumbers) {
    await prisma.phoneNumber.create({ data: phone });
  }
  console.log('Phone Numbers seeded');

  // Create Audit Logs
  await prisma.auditLog.create({
    data: {
      entityType: 'Message',
      entityId: createdMessages[0],
      action: 'CREATE',
      after: { title: 'Winter Energy Assistance Broadcast', status: 'DRAFT' },
      actor: 'admin@company.com',
      actorEmail: 'admin@company.com',
      actorIp: '192.168.1.1',
      environment: 'production',
      changeNote: 'Initial creation of winter broadcast message',
    },
  });

  await prisma.auditLog.create({
    data: {
      entityType: 'Message',
      entityId: createdMessages[0],
      action: 'PROMOTE',
      before: { status: 'DRAFT' },
      after: { status: 'TEST' },
      actor: 'editor@company.com',
      actorEmail: 'editor@company.com',
      actorIp: '192.168.1.2',
      environment: 'production',
      changeNote: 'Promoting to TEST for review',
    },
  });

  await prisma.auditLog.create({
    data: {
      entityType: 'Message',
      entityId: createdMessages[0],
      action: 'PROMOTE',
      before: { status: 'TEST' },
      after: { status: 'PROD' },
      actor: 'approver@company.com',
      actorEmail: 'approver@company.com',
      actorIp: '192.168.1.3',
      environment: 'production',
      changeNote: 'Approved for production - winter storm season begins Nov 1',
    },
  });

  console.log('Audit Logs seeded');

  // Create approval request
  await prisma.approvalRequest.create({
    data: {
      entityType: 'Message',
      entityId: createdMessages[3], // Holiday Hours message in TEST
      fromStatus: 'TEST',
      toStatus: 'PROD',
      requestedBy: 'editor@company.com',
      notes: 'Ready for production deployment. Holiday season message for 2025.',
      status: 'PENDING',
    },
  });

  console.log('Approval Requests seeded');
  console.log('Database seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
