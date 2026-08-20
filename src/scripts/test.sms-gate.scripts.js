import 'dotenv/config';
import { prisma } from '../shared/infrastructure/database/prisma/prisma.client.js';
import { redisClient } from '../shared/infrastructure/redis/redis.client.js';
import { SmsProducer } from '../shared/infrastructure/queue/producers/sms.producer.js';
import { createSmsService } from '../shared/infrastructure/sms/sms.service.js';
import { A2pRegistrationEntity } from '../modules/communications/domain/entities/a2p-registration.entity.js';
import { CommunicationsRepository } from '../modules/communications/infrastructure/communications.repository.js';

const ORG_ID = 1;
const TO_PHONE = '+15551234567';
const EVENT_NAME = 'walkin.called';

const SCENARIOS = [
  {
    label: 'A — no registration',
    sql: `DELETE FROM comm_a2p_registrations WHERE organization_id = ${ORG_ID}`,
    expect: 'skip (no registration)'
  },
  {
    label: 'B — mock registration',
    sql: `
      DELETE FROM comm_a2p_registrations WHERE organization_id = ${ORG_ID};
      INSERT INTO comm_a2p_registrations
        (organization_id, status, brand_status, campaign_status, is_mock,
         messaging_service_sid, brand_sid, campaign_sid, created_at, updated_at)
      VALUES
        (${ORG_ID}, 'ACTIVE', 'APPROVED', 'VERIFIED', true,
         'MG-mock', 'BN-mock', 'QE-mock', NOW(), NOW());
    `,
    expect: 'skip (mock)'
  },
  {
    label: 'C — brand APPROVED, campaign PENDING_CAMPAIGN_VERIFICATION (the exact bypass scenario)',
    sql: `
      DELETE FROM comm_a2p_registrations WHERE organization_id = ${ORG_ID};
      INSERT INTO comm_a2p_registrations
        (organization_id, status, brand_status, campaign_status, is_mock,
         messaging_service_sid, brand_sid, campaign_sid, created_at, updated_at)
      VALUES
        (${ORG_ID}, 'ACTIVE', 'APPROVED', NULL, false,
         'MG-real', 'BN-real', 'QE-real', NOW(), NOW());
    `,
    expect: 'skip (campaign not VERIFIED)'
  },
  {
    label: 'D — fully approved',
    sql: `
      DELETE FROM comm_a2p_registrations WHERE organization_id = ${ORG_ID};
      INSERT INTO comm_a2p_registrations
        (organization_id, status, brand_status, campaign_status, is_mock,
         messaging_service_sid, brand_sid, campaign_sid, created_at, updated_at)
      VALUES
        (${ORG_ID}, 'ACTIVE', 'APPROVED', 'VERIFIED', false,
         'MG-real', 'BN-real', 'QE-real', NOW(), NOW());
    `,
    expect: 'enqueue'
  }
];

async function execSql(sql) {
  const statements = sql.split(';').map((s) => s.trim()).filter(Boolean);
  for (const stmt of statements) {
    await prisma.$executeRawUnsafe(stmt);
  }
}

async function run() {
  await prisma.$connect();
  await redisClient.connect().catch(() => {});

  const commRepo = new CommunicationsRepository({ prisma });
  const getA2pRegistration = (orgId) => commRepo.getA2pRegistration({ organizationId: orgId });

  const canSendSms = async (organizationId) => {
    let registration;
    try {
      registration = await getA2pRegistration(organizationId);
    } catch (err) {
      return { ok: false, reason: `A2P registration lookup failed: ${err.message}` };
    }
    try {
      A2pRegistrationEntity.assertCanSendSms(registration);
    } catch (err) {
      return { ok: false, reason: err.message };
    }
    return { ok: true, messagingServiceSid: registration.messagingServiceSid };
  };

  const smsProducer = new SmsProducer();
  let enqueuedJobs = 0;
  smsProducer.add = async (payload) => {
    enqueuedJobs += 1;
    console.log(`  → smsQueue.add called with:`, payload);
    return { id: `test-${enqueuedJobs}` };
  };

  const smsService = createSmsService({
    smsQueue: smsProducer,
    canSendSms,
    getDndStatus: async () => false
  });

  const results = [];

  for (const scenario of SCENARIOS) {
    console.log('\n' + '='.repeat(70));
    console.log(`SCENARIO ${scenario.label}`);
    console.log(`Expect: ${scenario.expect}`);
    console.log('='.repeat(70));

    await execSql(scenario.sql);
    const before = enqueuedJobs;

    await smsService.send({
      to: TO_PHONE,
      eventName: EVENT_NAME,
      payload: { organizationId: ORG_ID, recipientName: 'Test Patient', recipientPhone: TO_PHONE }
    });

    const enqueued = enqueuedJobs > before;
    const gate = await canSendSms(ORG_ID);
    results.push({
      label: scenario.label,
      expect: scenario.expect,
      enqueued,
      gateOk: gate.ok,
      gateReason: gate.reason ?? null
    });

    console.log(`Gate result: ok=${gate.ok}${gate.reason ? `, reason="${gate.reason}"` : ''}`);
    console.log(`Enqueued: ${enqueued}`);
  }

  console.log('\n' + '='.repeat(70));
  console.log('SUMMARY');
  console.log('='.repeat(70));
  console.table(results);

  await execSql(`DELETE FROM comm_a2p_registrations WHERE organization_id = ${ORG_ID}`);
  await smsProducer.close();
  await prisma.$disconnect();
  await redisClient.quit().catch(() => {});
  process.exit(0);
}

run().catch(async (err) => {
  console.error('Test script failed:', err);
  await prisma.$disconnect().catch(() => {});
  await redisClient.quit().catch(() => {});
  process.exit(1);
});
