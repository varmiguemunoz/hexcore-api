/**
 * @typedef {Object} MailSendOptions
 * @property {string}          to          - Recipient email address.
 * @property {string}          subject     - Email subject line.
 * @property {string}          [html]      - HTML body (optional if text is provided).
 * @property {string}          [text]      - Plain-text body (optional if html is provided).
 * @property {string}          [from]      - Sender override; defaults to adapter config.
 * @property {string}          [replyTo]   - Reply-to address.
 * @property {MailAttachment[]} [attachments] - Optional file attachments.
 */

/**
 * @typedef {Object} MailAttachment
 * @property {string} filename  - Attachment file name shown in the email client.
 * @property {Buffer} content   - File content as a Buffer.
 * @property {string} [type]    - MIME type; adapter may infer from filename if omitted.
 */

export {};
