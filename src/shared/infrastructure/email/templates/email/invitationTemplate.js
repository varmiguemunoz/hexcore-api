export function invitationTemplate(firstName, invitationUrl, inviterName = 'an administrator') {
  return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to hexcore</title>
        <style>
            body {
                font-family: Arial, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
            }
            .header {
                background-color: #2563eb;
                color: white;
                padding: 20px;
                text-align: center;
                border-radius: 8px 8px 0 0;
            }
            .content {
                background-color: #f8fafc;
                padding: 30px;
                border-radius: 0 0 8px 8px;
            }
            .button {
                display: inline-block;
                background-color: #2563eb;
                color: white;
                padding: 12px 24px;
                text-decoration: none;
                border-radius: 6px;
                margin: 20px 0;
                font-weight: bold;
            }
            .footer {
                margin-top: 30px;
                padding-top: 20px;
                border-top: 1px solid #e2e8f0;
                font-size: 14px;
                color: #64748b;
            }
            .info {
                background-color: #e0f2fe;
                border: 1px solid #0284c7;
                padding: 15px;
                border-radius: 6px;
                margin: 20px 0;
            }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>Qliniq Clinical CRM</h1>
            <h2>Welcome! You've Been Invited</h2>
        </div>
        
        <div class="content">
            <p>Hello ${firstName},</p>
            
            <p>You've been invited by <strong>${inviterName}</strong> to join <strong>hexcore Clinical CRM</strong>. We're excited to have you on board! 🎉</p>
            
            <p>To get started, please click the button below to set up your account and create your password:</p>
            
            <div style="text-align: center;">
                <a href="${invitationUrl}" class="button">Accept Invitation & Set Password</a>
            </div>
            
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; background-color: #e2e8f0; padding: 10px; border-radius: 4px;">
                ${invitationUrl}
            </p>
            
            <div class="info">
                <strong>What's Next?</strong>
                <ul>
                    <li>Click the link above to accept your invitation</li>
                    <li>Set a secure password for your account</li>
                    <li>Start using hexcore to manage cases and workflows</li>
                </ul>
            </div>
            
            <div class="footer">
                <p><strong>Important:</strong> This invitation link will expire in 7 days for security reasons.</p>
                <p>If you didn't expect this invitation, please ignore this email or contact our support team.</p>
                <p>This email was sent from hexcore Clinical CRM. If you have any questions, please contact our support team.</p>
                <p><strong>Do not reply to this email.</strong> This mailbox is not monitored.</p>
            </div>
        </div>
    </body>
    </html>
    `;
}
