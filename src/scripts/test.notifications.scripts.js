import { ENV } from '../shared/infrastructure/config/env.js';
import { sendEmail } from '../shared/infrastructure/aws/ses.client.js';
import { sendSms } from '../shared/infrastructure/sms/twilio.client.js';

function parseArgs() {
  const args = {};
  for (const arg of process.argv.slice(2)) {
    const [key, value] = arg.replace(/^--/, '').split('=');
    if (key) args[key] = value ?? true;
  }
  return args;
}

function formatError(error) {
  return {
    name: error?.name,
    message: error?.message,
    code: error?.code ?? error?.Code,
    httpStatusCode: error?.$metadata?.httpStatusCode,
    requestId: error?.$metadata?.requestId
  };
}

function checkEmailConfig() {
  console.log('\n--- SES / Email config ---');
  console.log(`AWS_REGION: ${ENV.AWS_REGION ? ENV.AWS_REGION : 'MISSING'}`);
  console.log(
    `AWS credentials: ${ENV.AWS_ACCESS_KEY_ID && ENV.AWS_SECRET_ACCESS_KEY ? 'present (explicit keys)' : 'not set (relying on default AWS credential chain)'}`
  );
  console.log(`FROM_EMAIL: ${ENV.FROM_EMAIL ? ENV.FROM_EMAIL : 'MISSING'}`);
  if (!ENV.FROM_EMAIL) {
    console.log('  -> sendEmail will use Source=undefined, SES will reject this.');
  }
}

function checkSmsConfig() {
  console.log('\n--- Twilio / SMS config ---');
  console.log(`TWILIO_ACCOUNT_SID: ${ENV.TWILIO_ACCOUNT_SID ? 'present' : 'MISSING'}`);
  console.log(`TWILIO_AUTH_TOKEN: ${ENV.TWILIO_AUTH_TOKEN ? 'present' : 'MISSING'}`);
  console.log(`TWILIO_FROM_NUMBER: ${ENV.TWILIO_FROM_NUMBER ? ENV.TWILIO_FROM_NUMBER : 'MISSING'}`);
  if (!ENV.TWILIO_ACCOUNT_SID || !ENV.TWILIO_AUTH_TOKEN) {
    console.log('  -> sendSms will silently no-op, Twilio credentials are missing.');
  } else if (!ENV.TWILIO_FROM_NUMBER) {
    console.log('  -> sendSms will silently no-op unless a from number or messagingServiceSid is passed explicitly.');
  }
}

async function testEmail(to) {
  if (!to) {
    console.log('\n--- Email send skipped (no --to-email provided) ---');
    return;
  }

  console.log(`\n--- Sending test email to ${to} ---`);
  try {
    await sendEmail({
      to,
      subject: 'hexcore notification test',
      html: '<p>This is a test email sent from test.notifications.scripts.js</p>',
      text: 'This is a test email sent from test.notifications.scripts.js'
    });
    console.log('Email send call completed without throwing.');
  } catch (error) {
    console.error('Email send FAILED:', formatError(error));
  }
}

async function testSms(to) {
  if (!to) {
    console.log('\n--- SMS send skipped (no --to-phone provided) ---');
    return;
  }

  console.log(`\n--- Sending test SMS to ${to} ---`);
  try {
    const result = await sendSms({
      to,
      body: 'hexcore notification test from test.notifications.scripts.js'
    });
    if (result === undefined) {
      console.log('sendSms returned undefined: it no-opped on one of the config guards above, nothing was sent.');
    } else {
      console.log('SMS sent:', { sid: result.sid, status: result.status });
    }
  } catch (error) {
    console.error('SMS send FAILED:', formatError(error));
  }
}

async function main() {
  if (ENV.APP_ENV !== 'local') {
    console.error(`Refusing to run, APP_ENV is "${ENV.APP_ENV}", this script only runs when APP_ENV is "local".`);
    process.exitCode = 1;
    return;
  }

  const args = parseArgs();
  const toEmail = args['to-email'];
  const toPhone = args['to-phone'];

  if (!toEmail && !toPhone) {
    console.log('Usage: pnpm test:notifications -- --to-email=you@example.com --to-phone=+15551234567');
    console.log('You can pass either or both flags.');
  }

  checkEmailConfig();
  checkSmsConfig();

  await testEmail(toEmail);
  await testSms(toPhone);

  console.log('\n--- Done ---');
}

main().catch((error) => {
  console.error('Unexpected error while testing notifications.', error);
  process.exitCode = 1;
});
