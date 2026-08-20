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

export const orderTemplates = {
  'order.created': ({ id, orderType, patientDetails, createdAt }) => {
    const patientName = [patientDetails?.firstName, patientDetails?.lastName].filter(Boolean).join(' ') || 'Patient';
    const typeLabel = ORDER_TYPE_LABELS[orderType] ?? orderType ?? 'Medical Order';
    const dateStr = createdAt
      ? new Date(createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
      : '';

    return {
      subject: `Your Order Has Been Received — Order #${id}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1a1a2e;">
          <div style="background: #032D1F; padding: 24px 32px; border-radius: 8px 8px 0 0;">
            <h1 style="color: #ffffff; margin: 0; font-size: 22px;">QliniQ Medical Orders</h1>
          </div>
          <div style="background: #f9f9f9; padding: 32px; border: 1px solid #e0e0e0; border-radius: 0 0 8px 8px;">
            <h2 style="color: #032D1F; margin-top: 0;">Order Confirmation</h2>
            <p>Dear ${patientName},</p>
            <p>Your medical order has been received and is currently being processed.</p>
            <table style="width: 100%; border-collapse: collapse; margin: 24px 0;">
              <tr style="background: #f0f0f0;">
                <td style="padding: 10px 12px; font-weight: bold; width: 40%;">Order #</td>
                <td style="padding: 10px 12px;">${id}</td>
              </tr>
              <tr>
                <td style="padding: 10px 12px; font-weight: bold;">Order Type</td>
                <td style="padding: 10px 12px;">${typeLabel}</td>
              </tr>
              <tr style="background: #f0f0f0;">
                <td style="padding: 10px 12px; font-weight: bold;">Status</td>
                <td style="padding: 10px 12px; color: #2e7d32;">Pending</td>
              </tr>
              ${dateStr ? `
              <tr>
                <td style="padding: 10px 12px; font-weight: bold;">Submitted</td>
                <td style="padding: 10px 12px;">${dateStr}</td>
              </tr>` : ''}
            </table>
            <p>Our team will review your order and follow up with next steps shortly.</p>
            <p style="color: #888; font-size: 13px; margin-top: 32px; border-top: 1px solid #e0e0e0; padding-top: 16px;">
              This is an automated message. Please do not reply directly to this email.
            </p>
          </div>
        </div>
      `
    };
  }
};
