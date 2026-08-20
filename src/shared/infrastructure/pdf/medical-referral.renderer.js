import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { getS3File } from '../storage/upload.service.js';

const LOGO_MAX_WIDTH = 120;
const LOGO_MAX_HEIGHT = 50;
const PAGE_MARGIN = 50;
const PAGE_WIDTH = 612; // US Letter
const PAGE_HEIGHT = 792;
const CONTENT_WIDTH = PAGE_WIDTH - PAGE_MARGIN * 2;

const COLOR_BLACK = rgb(0, 0, 0);
const COLOR_GRAY = rgb(0.4, 0.4, 0.4);
const COLOR_LIGHT_GRAY = rgb(0.85, 0.85, 0.85);
const COLOR_ACCENT = rgb(0.1, 0.3, 0.6);

const REFERRAL_TYPE_LABELS = {
  mri: 'MRI',
  xray: 'X-Ray',
  physical_therapy: 'Physical Therapy',
  ct_scan: 'CT Scan',
  ultrasound: 'Ultrasound',
  specialist: 'Specialist Referral',
  other: 'Other'
};

const URGENCY_LABELS = {
  routine: 'ROUTINE',
  urgent: 'URGENT',
  stat: 'STAT'
};

function sanitize(str) {
  return String(str || '')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/[^\x00-\xFF]/g, '?');
}

function formatDate(date) {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC'
  });
}

function drawHorizontalLine(page, y, color = COLOR_LIGHT_GRAY) {
  page.drawLine({
    start: { x: PAGE_MARGIN, y },
    end: { x: PAGE_WIDTH - PAGE_MARGIN, y },
    thickness: 1,
    color
  });
}

function drawSectionLabel(page, fonts, text, x, y) {
  page.drawText(text.toUpperCase(), {
    x,
    y,
    size: 7,
    font: fonts.bold,
    color: COLOR_GRAY
  });
}

function drawValue(page, fonts, text, x, y, size = 10) {
  page.drawText(sanitize(text) || '—', {
    x,
    y,
    size,
    font: fonts.regular,
    color: COLOR_BLACK
  });
}

function drawRow(page, fonts, label, value, x, y, labelWidth = 130) {
  drawSectionLabel(page, fonts, label, x, y);
  drawValue(page, fonts, value, x + labelWidth, y);
  return y - 16;
}

/**
 * Renders a Medical Referral Order PDF.
 *
 * @param {object} referral - MedicalReferral record with relations
 * @param {object} organization - Organization record (name, address, phone, logoS3Key)
 * @param {object} signedByUser - User record (firstName, lastName)
 * @param {object} patient - Patient record (firstName, lastName, dateOfBirth)
 * @returns {Promise<Buffer>} PDF as Buffer
 */
export async function renderMedicalReferralPdf(referral, organization, signedByUser, patient) {
  const pdfDoc = await PDFDocument.create();
  let page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);

  const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fonts = { regular: regularFont, bold: boldFont };

  let y = PAGE_HEIGHT - PAGE_MARGIN;

  function ensureSpace(needed) {
    if (y - needed < PAGE_MARGIN + 20) {
      page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      y = PAGE_HEIGHT - PAGE_MARGIN;
    }
  }

  // ── Header ───────────────────────────────────────────────────────────────
  let logoEmbedded = false;

  if (organization.logoS3Key) {
    try {
      const { body, contentType } = await getS3File(organization.logoS3Key);
      const chunks = [];
      for await (const chunk of body) chunks.push(chunk);
      const logoBytes = Buffer.concat(chunks);

      // Detect format from magic bytes; Content-Type can be 'application/octet-stream'
      const isPng = logoBytes[0] === 0x89 && logoBytes[1] === 0x50 && logoBytes[2] === 0x4e && logoBytes[3] === 0x47;
      let logoImage;
      if (isPng) {
        logoImage = await pdfDoc.embedPng(logoBytes);
      } else {
        logoImage = await pdfDoc.embedJpg(logoBytes);
      }

      const { width: origW, height: origH } = logoImage.size();
      const scale = Math.min(LOGO_MAX_WIDTH / origW, LOGO_MAX_HEIGHT / origH, 1);
      const logoW = origW * scale;
      const logoH = origH * scale;

      page.drawImage(logoImage, {
        x: PAGE_MARGIN,
        y: y - logoH,
        width: logoW,
        height: logoH
      });

      // Org name to the right of logo
      page.drawText(sanitize(organization.name || ''), {
        x: PAGE_MARGIN + logoW + 12,
        y: y - logoH / 2 + 5,
        size: 13,
        font: boldFont,
        color: COLOR_BLACK
      });

      y -= logoH + 8;
      logoEmbedded = true;
    } catch {
      // Fall through to text-only header
    }
  }

  if (!logoEmbedded) {
    // Text-only centered header
    const orgName = sanitize(organization.name || 'Medical Provider');
    const nameWidth = boldFont.widthOfTextAtSize(orgName, 16);
    page.drawText(orgName, {
      x: (PAGE_WIDTH - nameWidth) / 2,
      y,
      size: 16,
      font: boldFont,
      color: COLOR_BLACK
    });
    y -= 20;
  }

  // Org address + phone sub-header
  const addressParts = sanitize(
    [organization.address, organization.city, organization.state, organization.zipCode].filter(Boolean).join(', ')
  );
  if (addressParts) {
    const addrWidth = regularFont.widthOfTextAtSize(addressParts, 8);
    page.drawText(addressParts, {
      x: (PAGE_WIDTH - addrWidth) / 2,
      y,
      size: 8,
      font: regularFont,
      color: COLOR_GRAY
    });
    y -= 12;
  }
  if (organization.phone) {
    const safePhone = sanitize(organization.phone);
    const phoneWidth = regularFont.widthOfTextAtSize(safePhone, 8);
    page.drawText(safePhone, {
      x: (PAGE_WIDTH - phoneWidth) / 2,
      y,
      size: 8,
      font: regularFont,
      color: COLOR_GRAY
    });
    y -= 12;
  }

  y -= 6;
  drawHorizontalLine(page, y, COLOR_ACCENT);
  y -= 14;

  // ── Title ────────────────────────────────────────────────────────────────
  ensureSpace(70);
  const title = 'MEDICAL REFERRAL ORDER';
  const titleWidth = boldFont.widthOfTextAtSize(title, 14);
  page.drawText(title, {
    x: (PAGE_WIDTH - titleWidth) / 2,
    y,
    size: 14,
    font: boldFont,
    color: COLOR_ACCENT
  });
  y -= 8;

  // Urgency badge
  const urgencyLabel = URGENCY_LABELS[referral.urgency] || String(referral.urgency ?? 'routine').toUpperCase();
  const urgencyColor =
    referral.urgency === 'stat' ? rgb(0.8, 0.1, 0.1) : referral.urgency === 'urgent' ? rgb(0.85, 0.45, 0) : COLOR_GRAY;
  const urgencyWidth = boldFont.widthOfTextAtSize(urgencyLabel, 9) + 12;
  const urgencyX = (PAGE_WIDTH - urgencyWidth) / 2;
  page.drawRectangle({ x: urgencyX, y: y - 12, width: urgencyWidth, height: 14, color: urgencyColor, borderWidth: 0 });
  page.drawText(urgencyLabel, { x: urgencyX + 6, y: y - 9, size: 9, font: boldFont, color: rgb(1, 1, 1) });
  y -= 22;

  drawHorizontalLine(page, y);
  y -= 16;

  // ── Referral info ────────────────────────────────────────────────────────
  ensureSpace(110);
  page.drawText('REFERRAL INFORMATION', { x: PAGE_MARGIN, y, size: 9, font: boldFont, color: COLOR_ACCENT });
  y -= 14;

  const col1X = PAGE_MARGIN;
  const col2X = PAGE_MARGIN + CONTENT_WIDTH / 2;

  drawSectionLabel(page, fonts, 'Referral Type', col1X, y);
  drawSectionLabel(page, fonts, 'Order Date', col2X, y);
  y -= 12;
  drawValue(page, fonts, REFERRAL_TYPE_LABELS[referral.type] || referral.type, col1X, y);
  drawValue(page, fonts, formatDate(referral.createdAt), col2X, y);
  y -= 18;

  drawSectionLabel(page, fonts, 'Body Part / Region', col1X, y);
  drawSectionLabel(page, fonts, 'Referral #', col2X, y);
  y -= 12;
  drawValue(page, fonts, referral.bodyPart, col1X, y);
  drawValue(page, fonts, `REF-${String(referral.id).padStart(6, '0')}`, col2X, y);
  y -= 20;

  // ICD-10 codes (word-wrapped to handle long lists)
  if (referral.icdCodes?.length) {
    drawSectionLabel(page, fonts, 'Diagnosis Codes (ICD-10-CM)', col1X, y);
    y -= 12;
    let codeLine = '';
    for (const code of referral.icdCodes) {
      const testLine = codeLine ? `${codeLine}  ·  ${code}` : code;
      if (regularFont.widthOfTextAtSize(testLine, 10) > CONTENT_WIDTH && codeLine) {
        ensureSpace(15);
        page.drawText(codeLine, { x: col1X, y, size: 10, font: regularFont, color: COLOR_BLACK });
        y -= 15;
        codeLine = code;
      } else {
        codeLine = testLine;
      }
    }
    if (codeLine) {
      ensureSpace(15);
      page.drawText(codeLine, { x: col1X, y, size: 10, font: regularFont, color: COLOR_BLACK });
      y -= 15;
    }
    y -= 5;
  }

  drawHorizontalLine(page, y);
  y -= 16;

  // ── Patient info ─────────────────────────────────────────────────────────
  ensureSpace(80);
  page.drawText('PATIENT INFORMATION', { x: PAGE_MARGIN, y, size: 9, font: boldFont, color: COLOR_ACCENT });
  y -= 14;

  const patientName = [patient?.firstName, patient?.lastName].filter(Boolean).join(' ') || '—';
  drawSectionLabel(page, fonts, 'Patient Name', col1X, y);
  drawSectionLabel(page, fonts, 'Date of Birth', col2X, y);
  y -= 12;
  drawValue(page, fonts, patientName, col1X, y);
  drawValue(page, fonts, formatDate(patient?.dateOfBirth), col2X, y);
  y -= 20;

  drawHorizontalLine(page, y);
  y -= 16;

  // ── Receiving provider ───────────────────────────────────────────────────
  ensureSpace(100);
  page.drawText('RECEIVING PROVIDER', { x: PAGE_MARGIN, y, size: 9, font: boldFont, color: COLOR_ACCENT });
  y -= 14;

  drawSectionLabel(page, fonts, 'Provider / Facility', col1X, y);
  drawSectionLabel(page, fonts, 'Phone', col2X, y);
  y -= 12;
  drawValue(page, fonts, referral.receivingProviderName, col1X, y);
  drawValue(page, fonts, referral.receivingProviderPhone, col2X, y);
  y -= 18;

  drawSectionLabel(page, fonts, 'Email', col1X, y);
  drawSectionLabel(page, fonts, 'Fax', col2X, y);
  y -= 12;
  drawValue(page, fonts, referral.receivingProviderEmail, col1X, y);
  drawValue(page, fonts, referral.receivingProviderFax, col2X, y);
  y -= 20;

  drawHorizontalLine(page, y);
  y -= 16;

  // ── Clinical notes ───────────────────────────────────────────────────────
  if (referral.clinicalNotes) {
    ensureSpace(40);
    page.drawText('CLINICAL NOTES', { x: PAGE_MARGIN, y, size: 9, font: boldFont, color: COLOR_ACCENT });
    y -= 14;

    // Word-wrap clinical notes
    const words = sanitize(referral.clinicalNotes).split(/\s+/).filter(Boolean);
    let line = '';
    for (const word of words) {
      const testLine = line ? `${line} ${word}` : word;
      const testWidth = regularFont.widthOfTextAtSize(testLine, 9);
      if (testWidth > CONTENT_WIDTH && line) {
        ensureSpace(13);
        page.drawText(line, { x: PAGE_MARGIN, y, size: 9, font: regularFont, color: COLOR_BLACK });
        y -= 13;
        line = word;
      } else {
        line = testLine;
      }
      // Hard-break tokens that are wider than CONTENT_WIDTH on their own (e.g. long URLs)
      while (regularFont.widthOfTextAtSize(line, 9) > CONTENT_WIDTH) {
        let chunk = '';
        for (const char of line) {
          if (regularFont.widthOfTextAtSize(chunk + char, 9) > CONTENT_WIDTH) break;
          chunk += char;
        }
        if (!chunk) {
          line = line.slice(1);
          continue;
        }
        ensureSpace(13);
        page.drawText(chunk, { x: PAGE_MARGIN, y, size: 9, font: regularFont, color: COLOR_BLACK });
        y -= 13;
        line = line.slice(chunk.length);
      }
    }
    if (line) {
      ensureSpace(13);
      page.drawText(line, { x: PAGE_MARGIN, y, size: 9, font: regularFont, color: COLOR_BLACK });
      y -= 13;
    }
    y -= 8;
    drawHorizontalLine(page, y);
    y -= 16;
  }

  // ── Signature stamp ──────────────────────────────────────────────────────
  ensureSpace(100);
  if (referral.signedAt) {
    const fullName = signedByUser ? `${signedByUser.firstName || ''} ${signedByUser.lastName || ''}`.trim() : '';
    const signerName = sanitize(
      fullName || (referral.signedByUserId ? `User #${referral.signedByUserId}` : 'Authorized Signatory')
    );

    page.drawText('AUTHORIZED SIGNATURE', { x: PAGE_MARGIN, y, size: 9, font: boldFont, color: COLOR_ACCENT });
    y -= 14;

    page.drawRectangle({
      x: PAGE_MARGIN,
      y: y - 28,
      width: CONTENT_WIDTH,
      height: 36,
      color: rgb(0.97, 0.97, 0.97),
      borderColor: COLOR_ACCENT,
      borderWidth: 1
    });

    page.drawText(`Electronically signed by: ${signerName}`, {
      x: PAGE_MARGIN + 10,
      y: y - 12,
      size: 10,
      font: boldFont,
      color: COLOR_BLACK
    });
    page.drawText(`Date: ${formatDate(referral.signedAt)}  ·  Version: ${referral.version}`, {
      x: PAGE_MARGIN + 10,
      y: y - 26,
      size: 8,
      font: regularFont,
      color: COLOR_GRAY
    });

    y -= 46;
  }

  // ── Footer — drawn on every page so PHI docs are marked throughout ───────
  const footerY = PAGE_MARGIN;
  const generatedText = `Generated by hexcore  ·  ${new Date().toISOString()}`;
  for (const p of pdfDoc.getPages()) {
    drawHorizontalLine(p, footerY + 12, COLOR_LIGHT_GRAY);
    p.drawText('This document is confidential and intended solely for the recipient named above.', {
      x: PAGE_MARGIN,
      y: footerY,
      size: 7,
      font: regularFont,
      color: COLOR_GRAY
    });
    p.drawText(generatedText, {
      x: PAGE_WIDTH - PAGE_MARGIN - regularFont.widthOfTextAtSize(generatedText, 7),
      y: footerY,
      size: 7,
      font: regularFont,
      color: COLOR_GRAY
    });
  }

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}
