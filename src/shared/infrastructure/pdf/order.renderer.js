import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

const PAGE_MARGIN = 50;
const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const CONTENT_WIDTH = PAGE_WIDTH - PAGE_MARGIN * 2;

const COLOR_BLACK = rgb(0, 0, 0);
const COLOR_GRAY = rgb(0.4, 0.4, 0.4);
const COLOR_LIGHT_GRAY = rgb(0.85, 0.85, 0.85);
const COLOR_ACCENT = rgb(0.012, 0.176, 0.122); // #032D1F brand green

const ORDER_TYPE_LABELS = {
  mri: 'MRI Scan',
  pt: 'Physical Therapy',
  ct_scan: 'CT Scan',
  xray: 'X-Ray',
  ultrasound: 'Ultrasound',
  emg: 'EMG / NCS',
  chiropractic: 'Chiropractic',
  other: 'Other'
};

const CASE_TYPE_LABELS = {
  lop_attorney_lien: 'LOP / Attorney Lien',
  pip_med_day: 'PIP / Med-day',
  health_insurance: 'Health Insurance',
  self_pay: 'Self-Pay'
};

const MOI_LABELS = {
  mva: 'Motor Vehicle Accident (MVA)',
  slip_fall: 'Slip & Fall',
  work_injury: 'Work Injury',
  sports_injury: 'Sports Injury',
  assault: 'Assault',
  other: 'Other'
};

function sanitize(str) {
  return String(str || '')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/[^\x00-\xFF]/g, '?');
}

function formatDate(date) {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

function val(v) {
  return sanitize(v) || '—';
}

export async function generateOrderPdf(order) {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

  let y = PAGE_HEIGHT - PAGE_MARGIN;

  // ── Header ──────────────────────────────────────────────────────────
  page.drawText('QliniQ — Medical Order', {
    x: PAGE_MARGIN,
    y,
    size: 18,
    font: boldFont,
    color: COLOR_ACCENT
  });
  y -= 6;
  page.drawLine({
    start: { x: PAGE_MARGIN, y },
    end: { x: PAGE_WIDTH - PAGE_MARGIN, y },
    thickness: 2,
    color: COLOR_ACCENT
  });
  y -= 16;

  // Order meta row
  page.drawText(`Order #${order.id}`, { x: PAGE_MARGIN, y, size: 10, font: boldFont, color: COLOR_BLACK });
  const statusLabel = sanitize(order.status).toUpperCase();
  const typeLabel = sanitize(ORDER_TYPE_LABELS[order.orderType] || order.orderType);
  page.drawText(`${typeLabel}  |  ${statusLabel}`, {
    x: PAGE_MARGIN + 120,
    y,
    size: 10,
    font: regularFont,
    color: COLOR_GRAY
  });
  page.drawText(`Date: ${formatDate(order.createdAt)}`, {
    x: PAGE_WIDTH - PAGE_MARGIN - 130,
    y,
    size: 10,
    font: regularFont,
    color: COLOR_GRAY
  });
  y -= 20;

  // ── Section helper ──────────────────────────────────────────────────
  function drawSection(title) {
    y -= 4;
    page.drawRectangle({
      x: PAGE_MARGIN,
      y: y - 4,
      width: CONTENT_WIDTH,
      height: 16,
      color: COLOR_LIGHT_GRAY
    });
    page.drawText(sanitize(title), { x: PAGE_MARGIN + 4, y, size: 9, font: boldFont, color: COLOR_BLACK });
    y -= 16;
  }

  function drawField(label, value, col = 0, colCount = 2) {
    const colWidth = CONTENT_WIDTH / colCount;
    const x = PAGE_MARGIN + col * colWidth;
    page.drawText(`${sanitize(label)}:`, { x, y, size: 8, font: boldFont, color: COLOR_GRAY });
    page.drawText(val(value), { x, y: y - 11, size: 9, font: regularFont, color: COLOR_BLACK });
  }

  function drawRow(fields) {
    const count = fields.length;
    fields.forEach(([label, value], i) => drawField(label, value, i, count));
    y -= 28;
  }

  // ── Patient Information ──────────────────────────────────────────────
  drawSection('PATIENT INFORMATION');
  drawRow([['First Name', order.patientDetails?.firstName], ['Last Name', order.patientDetails?.lastName]]);
  drawRow([['Email', order.patientDetails?.email], ['Phone', order.patientDetails?.phone]]);
  drawRow([['Date of Birth', formatDate(order.patientDetails?.dateOfBirth)], ['Gender', order.patientDetails?.gender]]);
  drawRow([
    ['Address', order.patientDetails?.address],
    ['City', order.patientDetails?.city],
    ['State', order.patientDetails?.state],
    ['Zip', order.patientDetails?.zipCode]
  ]);

  // ── Case Information ─────────────────────────────────────────────────
  drawSection('CASE INFORMATION');
  drawRow([
    ['Date of Injury', formatDate(order.dateOfInjury)],
    ['Mechanism of Injury', MOI_LABELS[order.mechanismOfInjury] || order.mechanismOfInjury]
  ]);
  drawRow([['Case Type', CASE_TYPE_LABELS[order.caseType] || order.caseType], ['Claim #', order.claimNumber]]);

  if (order.caseType === 'lop_attorney_lien') {
    drawRow([['Attorney Firm', order.attorneyPartner?.organizationName || order.attorneyFirm], ['Attorney Name', order.attorneyName]]);
    drawRow([['Attorney Phone', order.attorneyPhone], ['Attorney Email', order.attorneyEmail]]);
  }

  // ── Order Type ───────────────────────────────────────────────────────
  drawSection('ORDER TYPE');
  drawRow([
    ['Order Type', ORDER_TYPE_LABELS[order.orderType] || order.orderType],
    ['Referring Doctor', order.referringDoctorName]
  ]);
  if (order.referringClinic) {
    drawRow([['Referring Clinic', order.referringClinic.locationName], ['', '']]);
  }

  // ── Referring Provider ───────────────────────────────────────────────
  drawSection('REFERRING PROVIDER');
  drawRow([['Provider Name', order.referringProviderName], ['NPI', order.referringNPI]]);
  drawRow([['License #', order.referringLicense], ['', '']]);

  // ── Footer ───────────────────────────────────────────────────────────
  page.drawLine({
    start: { x: PAGE_MARGIN, y: PAGE_MARGIN + 20 },
    end: { x: PAGE_WIDTH - PAGE_MARGIN, y: PAGE_MARGIN + 20 },
    thickness: 1,
    color: COLOR_LIGHT_GRAY
  });
  page.drawText('Generated by QliniQ — Confidential Medical Document', {
    x: PAGE_MARGIN,
    y: PAGE_MARGIN + 6,
    size: 7,
    font: regularFont,
    color: COLOR_GRAY
  });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}
