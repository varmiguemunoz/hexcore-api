export const appointmentTemplates = {
  'appointment.created': ({ title, date, startTime, endTime, providerName, patientName }) => ({
    subject: `New Appointment Scheduled — ${date}`,
    html: `
    <!DOCTYPE html>
    <html>
    <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
    <body style="margin:0; padding:0; background-color:#f0f4f8; font-family: Arial, sans-serif;">

      <div style="max-width:620px; margin:32px auto; padding:0 16px;">

        <!-- Header -->
        <div style="background: linear-gradient(135deg, #1e40af 0%, #2563eb 100%); border-radius:12px 12px 0 0; padding:32px 40px; text-align:center;">
          <h1 style="margin:0; color:#ffffff; font-size:28px; font-weight:700; letter-spacing:-0.5px;">Qliniq Clinical CRM</h1>
          <p style="margin:8px 0 0; color:#bfdbfe; font-size:16px; font-weight:500;">🗓️ New Appointment Scheduled</p>
        </div>

        <!-- Body -->
        <div style="background:#f8fafc; border-left:1px solid #e2e8f0; border-right:1px solid #e2e8f0; padding:40px;">

          <p style="margin:0 0 24px; font-size:18px; color:#1e293b; line-height:1.6;">
            Hello${patientName ? ` <strong>${patientName}</strong>` : ''},
          </p>

          <p style="margin:0 0 32px; font-size:17px; color:#334155; line-height:1.7;">
            Your appointment <strong style="color:#1e40af;">${title}</strong> has been successfully scheduled. Here are your details:
          </p>

          <!-- Date & Time Card -->
          <div style="background:#f0fdf4; border:1px solid #86efac; border-radius:10px; padding:24px; margin-bottom:16px; text-align:center;">
            <p style="margin:0 0 8px; font-size:13px; font-weight:700; color:#16a34a; text-transform:uppercase; letter-spacing:0.5px;">📅 Scheduled For</p>
            <p style="margin:0 0 4px; font-size:22px; font-weight:700; color:#14532d;">${date ?? 'TBD'}</p>
            <p style="margin:0; font-size:17px; color:#166534; font-weight:600;">${startTime ?? ''} – ${endTime ?? ''}</p>
          </div>

          <!-- Details Card -->
          <div style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:10px; padding:20px 24px; margin-bottom:32px;">
            <p style="margin:0 0 12px; font-size:14px; font-weight:700; color:#1e40af; text-transform:uppercase; letter-spacing:0.5px;">Appointment Details</p>
            <table style="width:100%; border-collapse:collapse;">
              <tr>
                <td style="padding:6px 0; font-size:15px; color:#64748b; width:40%;">Appointment</td>
                <td style="padding:6px 0; font-size:15px; color:#1e293b; font-weight:600;">${title}</td>
              </tr>
              ${
                providerName
                  ? `
              <tr>
                <td style="padding:6px 0; font-size:15px; color:#64748b;">Provider</td>
                <td style="padding:6px 0; font-size:15px; color:#1e293b; font-weight:600;">Dr. ${providerName}</td>
              </tr>`
                  : ''
              }
              <tr>
                <td style="padding:6px 0; font-size:15px; color:#64748b;">Date</td>
                <td style="padding:6px 0; font-size:15px; color:#1e293b; font-weight:600;">${date}</td>
              </tr>
              <tr>
                <td style="padding:6px 0; font-size:15px; color:#64748b;">Time</td>
                <td style="padding:6px 0; font-size:15px; color:#1e293b; font-weight:600;">${startTime} – ${endTime}</td>
              </tr>
            </table>
          </div>

          <!-- What's Next -->
          <div style="background:#fefce8; border:1px solid #fde68a; border-radius:10px; padding:20px 24px; margin-bottom:32px;">
            <p style="margin:0 0 12px; font-size:14px; font-weight:700; color:#92400e; text-transform:uppercase; letter-spacing:0.5px;">📋 What's Next?</p>
            <ul style="margin:0; padding-left:20px;">
              <li style="font-size:15px; color:#78350f; line-height:2;">Arrive 10 minutes before your appointment</li>
              <li style="font-size:15px; color:#78350f; line-height:2;">Bring any relevant medical documents</li>
              <li style="font-size:15px; color:#78350f; line-height:2;">Contact us if you need to reschedule</li>
            </ul>
          </div>

          <p style="margin:0; font-size:15px; color:#64748b; line-height:1.6;">
            If you have any questions about your appointment, please don't hesitate to contact us.
          </p>

        </div>

        <!-- Footer -->
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-top:none; border-radius:0 0 12px 12px; padding:24px 40px; text-align:center;">
          <p style="margin:0 0 8px; font-size:13px; color:#94a3b8; font-weight:600;">IMPORTANT</p>
          <p style="margin:0; font-size:14px; color:#94a3b8; line-height:1.6;">
            If you did not schedule this appointment, please contact your care team immediately.
          </p>
          <p style="margin:16px 0 0; font-size:13px; color:#cbd5e1;">
            © ${new Date().getFullYear()} Qliniq Clinical CRM · All rights reserved
          </p>
        </div>

      </div>
    </body>
    </html>
  `
  }),

  'appointment.rescheduled': ({
    title,
    previousDate,
    previousStart,
    previousEnd,
    newDate,
    newStartTime,
    newEndTime,
    providerName,
    patientName
  }) => ({
    subject: `Appointment Rescheduled — ${title}`,
    html: `
    <!DOCTYPE html>
    <html>
    <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
    <body style="margin:0; padding:0; background-color:#f0f4f8; font-family: Arial, sans-serif;">

      <div style="max-width:620px; margin:32px auto; padding:0 16px;">

        <!-- Header -->
        <div style="background: linear-gradient(135deg, #1e40af 0%, #2563eb 100%); border-radius:12px 12px 0 0; padding:32px 40px; text-align:center;">
          <h1 style="margin:0; color:#ffffff; font-size:28px; font-weight:700; letter-spacing:-0.5px;">Qliniq Clinical CRM</h1>
          <p style="margin:8px 0 0; color:#bfdbfe; font-size:16px; font-weight:500;">📅 Appointment Rescheduled</p>
        </div>

        <!-- Body -->
        <div style="background:#f8fafc; border-left:1px solid #e2e8f0; border-right:1px solid #e2e8f0; padding:40px;">

          <p style="margin:0 0 24px; font-size:18px; color:#1e293b; line-height:1.6;">
            Hello${patientName ? ` <strong>${patientName}</strong>` : ''},
          </p>

          <p style="margin:0 0 32px; font-size:17px; color:#334155; line-height:1.7;">
            Your appointment <strong style="color:#1e40af;">${title}</strong> has been rescheduled. Here are the updated details:
          </p>

          <!-- Previous Schedule -->
          <div style="background:#fef2f2; border:1px solid #fecaca; border-radius:10px; padding:20px 24px; margin-bottom:16px;">
            <p style="margin:0 0 8px; font-size:13px; font-weight:700; color:#dc2626; text-transform:uppercase; letter-spacing:0.5px;">❌ Previous Schedule</p>
            <p style="margin:0; font-size:16px; color:#7f1d1d; text-decoration:line-through;">
              ${previousDate ?? 'N/A'} &nbsp;·&nbsp; ${previousStart ?? ''} – ${previousEnd ?? ''}
            </p>
          </div>

          <!-- New Schedule -->
          <div style="background:#f0fdf4; border:1px solid #86efac; border-radius:10px; padding:20px 24px; margin-bottom:32px;">
            <p style="margin:0 0 8px; font-size:13px; font-weight:700; color:#16a34a; text-transform:uppercase; letter-spacing:0.5px;">✅ New Schedule</p>
            <p style="margin:0 0 4px; font-size:18px; font-weight:700; color:#14532d;">${newDate ?? 'TBD'}</p>
            <p style="margin:0; font-size:16px; color:#166534;">${newStartTime ?? ''} – ${newEndTime ?? ''}</p>
          </div>

          <!-- Details Card -->
          <div style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:10px; padding:20px 24px; margin-bottom:32px;">
            <p style="margin:0 0 12px; font-size:14px; font-weight:700; color:#1e40af; text-transform:uppercase; letter-spacing:0.5px;">Appointment Details</p>
            <table style="width:100%; border-collapse:collapse;">
              <tr>
                <td style="padding:6px 0; font-size:15px; color:#64748b; width:40%;">Appointment</td>
                <td style="padding:6px 0; font-size:15px; color:#1e293b; font-weight:600;">${title}</td>
              </tr>
              ${
                providerName
                  ? `
              <tr>
                <td style="padding:6px 0; font-size:15px; color:#64748b;">Provider</td>
                <td style="padding:6px 0; font-size:15px; color:#1e293b; font-weight:600;">Dr. ${providerName}</td>
              </tr>`
                  : ''
              }
            </table>
          </div>

          <p style="margin:0; font-size:15px; color:#64748b; line-height:1.6;">
            If you have any questions or need to make further changes, please contact us.
          </p>

        </div>

        <!-- Footer -->
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-top:none; border-radius:0 0 12px 12px; padding:24px 40px; text-align:center;">
          <p style="margin:0 0 8px; font-size:13px; color:#94a3b8; font-weight:600;">IMPORTANT</p>
          <p style="margin:0; font-size:14px; color:#94a3b8; line-height:1.6;">
            If you did not expect this change, please contact your care team immediately.
          </p>
          <p style="margin:16px 0 0; font-size:13px; color:#cbd5e1;">
            © ${new Date().getFullYear()} Qliniq Clinical CRM · All rights reserved
          </p>
        </div>

      </div>
    </body>
    </html>
  `
  }),

  'appointment.cancelled': ({ title, date, patientName }) => ({
    subject: `Appointment Cancelled — ${title}`,
    html: `
    <!DOCTYPE html>
    <html>
    <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
    <body style="margin:0; padding:0; background-color:#f0f4f8; font-family: Arial, sans-serif;">

      <div style="max-width:620px; margin:32px auto; padding:0 16px;">

        <!-- Header -->
        <div style="background: linear-gradient(135deg, #991b1b 0%, #dc2626 100%); border-radius:12px 12px 0 0; padding:32px 40px; text-align:center;">
          <h1 style="margin:0; color:#ffffff; font-size:28px; font-weight:700; letter-spacing:-0.5px;">Qliniq Clinical CRM</h1>
          <p style="margin:8px 0 0; color:#fecaca; font-size:16px; font-weight:500;">Appointment Cancelled</p>
        </div>

        <!-- Body -->
        <div style="background:#f8fafc; border-left:1px solid #e2e8f0; border-right:1px solid #e2e8f0; padding:40px;">

          <p style="margin:0 0 24px; font-size:18px; color:#1e293b; line-height:1.6;">
            Hello${patientName ? ` <strong>${patientName}</strong>` : ''},
          </p>

          <p style="margin:0 0 32px; font-size:17px; color:#334155; line-height:1.7;">
            Your appointment <strong style="color:#991b1b;">${title}</strong> scheduled for <strong>${date ?? 'TBD'}</strong> has been cancelled.
          </p>

          <p style="margin:0; font-size:15px; color:#64748b; line-height:1.6;">
            If you did not request this cancellation or would like to reschedule, please contact us.
          </p>

        </div>

        <!-- Footer -->
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-top:none; border-radius:0 0 12px 12px; padding:24px 40px; text-align:center;">
          <p style="margin:0; font-size:13px; color:#cbd5e1;">
            © ${new Date().getFullYear()} Qliniq Clinical CRM · All rights reserved
          </p>
        </div>

      </div>
    </body>
    </html>
  `
  })
};

export const appointmentOwnerTemplates = {
  'appointment.created': ({ title, date, startTime, endTime, providerName, patientName }) => ({
    subject: `New Appointment Booked — ${patientName ?? 'a patient'}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width:600px; margin:0 auto; color:#1e293b;">
        <h2 style="color:#1e40af;">New Appointment Scheduled</h2>
        <p><strong>${patientName ?? 'A patient'}</strong> booked <strong>${title}</strong>${providerName ? ` with Dr. ${providerName}` : ''}.</p>
        <table style="width:100%; border-collapse:collapse; margin:16px 0;">
          <tr><td style="padding:6px 0; color:#64748b; width:40%;">Date</td><td style="padding:6px 0; font-weight:600;">${date ?? 'TBD'}</td></tr>
          <tr><td style="padding:6px 0; color:#64748b;">Time</td><td style="padding:6px 0; font-weight:600;">${startTime ?? ''} – ${endTime ?? ''}</td></tr>
        </table>
        <p style="color:#64748b; font-size:14px;">This is an automated notification from your Qliniq organization.</p>
      </div>
    `
  }),

  'appointment.rescheduled': ({
    title,
    previousDate,
    previousStart,
    previousEnd,
    newDate,
    newStartTime,
    newEndTime,
    providerName,
    patientName
  }) => ({
    subject: `Appointment Rescheduled — ${patientName ?? 'a patient'}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width:600px; margin:0 auto; color:#1e293b;">
        <h2 style="color:#1e40af;">Appointment Rescheduled</h2>
        <p><strong>${patientName ?? 'A patient'}</strong>'s appointment <strong>${title ?? ''}</strong>${providerName ? ` with Dr. ${providerName}` : ''} was rescheduled.</p>
        <p style="color:#7f1d1d; text-decoration:line-through;">${previousDate ?? 'N/A'} · ${previousStart ?? ''} – ${previousEnd ?? ''}</p>
        <p style="color:#166534; font-weight:600;">${newDate ?? 'TBD'} · ${newStartTime ?? ''} – ${newEndTime ?? ''}</p>
        <p style="color:#64748b; font-size:14px;">This is an automated notification from your Qliniq organization.</p>
      </div>
    `
  }),

  'appointment.cancelled': ({ title, date, patientName }) => ({
    subject: `Appointment Cancelled — ${patientName ?? 'a patient'}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width:600px; margin:0 auto; color:#1e293b;">
        <h2 style="color:#991b1b;">Appointment Cancelled</h2>
        <p><strong>${patientName ?? 'A patient'}</strong>'s appointment <strong>${title ?? ''}</strong> scheduled for <strong>${date ?? 'TBD'}</strong> was cancelled.</p>
        <p style="color:#64748b; font-size:14px;">This is an automated notification from your Qliniq organization.</p>
      </div>
    `
  })
};
