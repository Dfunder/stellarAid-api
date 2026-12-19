// Idempotent local-development seed (#1288).
// Run with `npm run db:seed` (or `npx prisma db seed`). Safe to rerun: every row
// uses a fixed id and is upserted, so a second run changes nothing.
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is required to run the seed command.');
  process.exit(1);
}

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const CAMPAIGN_ID = '00000000-0000-4000-8000-000000000001';
const EVENTS = [
  { id: '00000000-0000-4000-8000-000000000101', eventType: 'campaign_created' },
  { id: '00000000-0000-4000-8000-000000000102', eventType: 'campaign_viewed' },
  { id: '00000000-0000-4000-8000-000000000103', eventType: 'donation_created' },
];

async function main() {
  await prisma.campaign.upsert({
    where: { id: CAMPAIGN_ID },
    update: {},
    create: {
      id: CAMPAIGN_ID,
      title: 'Clean water for local schools',
      description: 'Sample campaign for local development.',
      goalAmount: '5000',
    },
  });
  for (const event of EVENTS) {
    await prisma.analyticsEvent.upsert({
      where: { id: event.id },
      update: {},
      create: { ...event, properties: { campaignId: CAMPAIGN_ID } },
    });
  }
  console.log(`Seeded 1 campaign and ${EVENTS.length} analytics events.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
