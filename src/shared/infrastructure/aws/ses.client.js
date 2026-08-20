import { SESClient, SendEmailCommand, SendRawEmailCommand } from '@aws-sdk/client-ses';
import { ENV } from '../config/env.js';
import { wrapBase64 } from '../../utils/utils.js';

const clientConfig = { region: ENV.AWS_REGION };
if (ENV.AWS_ACCESS_KEY_ID && ENV.AWS_SECRET_ACCESS_KEY) {
  clientConfig.credentials = {
    accessKeyId: ENV.AWS_ACCESS_KEY_ID,
    secretAccessKey: ENV.AWS_SECRET_ACCESS_KEY
  };
}

const sesClient = new SESClient(clientConfig);

export async function sendEmail({ to, subject, html, text }) {
  if (!to || !subject || !html) {
    console.warn('[SESClient] Missing required fields — email not sent');
    return;
  }

  await sesClient.send(
    new SendEmailCommand({
      Source: ENV.FROM_EMAIL,
      Destination: {
        ToAddresses: Array.isArray(to) ? to : [to]
      },
      Message: {
        Subject: { Data: subject, Charset: 'UTF-8' },
        Body: {
          Html: { Data: html, Charset: 'UTF-8' },
          Text: { Data: text || subject, Charset: 'UTF-8' }
        }
      }
    })
  );
}

function sanitizeHeader(value) {
  return String(value ?? '').replace(/[\r\n"\\]/g, '_');
}

export async function sendEmailWithAttachment({ to, cc, subject, html, attachments = [] }) {
  const toAddresses = Array.isArray(to) ? to : [to];
  const ccAddresses = cc ? (Array.isArray(cc) ? cc : [cc]) : [];
  const safeSubject = sanitizeHeader(subject);
  const boundary = `----=_Part_${Date.now()}_${Math.random().toString(36).slice(2)}`;

  const lines = [
    `From: ${sanitizeHeader(ENV.FROM_EMAIL)}`,
    `To: ${toAddresses.map(sanitizeHeader).join(', ')}`,
    ...(ccAddresses.length ? [`Cc: ${ccAddresses.map(sanitizeHeader).join(', ')}`] : []),
    `Subject: ${safeSubject}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    wrapBase64(Buffer.from(html, 'utf8').toString('base64')),
    ...attachments.flatMap(({ filename, content, contentType }) => {
      const safeFilename = sanitizeHeader(filename);
      const safeContentType = sanitizeHeader(contentType);
      return [
        `--${boundary}`,
        `Content-Type: ${safeContentType}; name="${safeFilename}"`,
        `Content-Disposition: attachment; filename="${safeFilename}"`,
        'Content-Transfer-Encoding: base64',
        '',
        wrapBase64((Buffer.isBuffer(content) ? content : Buffer.from(content)).toString('base64'))
      ];
    }),
    `--${boundary}--`
  ];

  await sesClient.send(
    new SendRawEmailCommand({
      Source: ENV.FROM_EMAIL,
      Destinations: [...toAddresses, ...ccAddresses],
      RawMessage: { Data: Buffer.from(lines.join('\r\n')) }
    })
  );
}