export function otpVerificationTemplate(firstName, otpCode, expiryMinutes = 20) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>OTP Verification - hexcore</title>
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
                text-align: center;
            }
            .otp-code {
                display: inline-block;
                font-size: 24px;
                font-weight: bold;
                letter-spacing: 4px;
                background-color: #e2e8f0;
                padding: 15px 25px;
                border-radius: 6px;
                margin: 20px 0;
            }
            .footer {
                margin-top: 30px;
                padding-top: 20px;
                border-top: 1px solid #e2e8f0;
                font-size: 14px;
                color: #64748b;
            }
            .warning {
                background-color: #fef3c7;
                border: 1px solid #f59e0b;
                padding: 15px;
                border-radius: 6px;
                margin: 20px 0;
            }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>Qliniq Clinical CRM</h1>
            <h2>OTP Verification</h2>
        </div>
        
        <div class="content">
            <p>Hello ${firstName},</p>
            
            <p>Use the following One-Time Password (OTP) to verify your login:</p>
            
            <div class="otp-code">${otpCode}</div>
            
            <p>This OTP is valid for <strong>${expiryMinutes} minutes</strong>. Please do not share it with anyone.</p>
            
            <div class="warning">
                <strong>Security Notice:</strong>
                <ul>
                    <li>If you didn't request this OTP, please ignore this email</li>
                    <li>Your account will remain secure and unchanged</li>
                </ul>
            </div>
            
            <div class="footer">
                <p>This email was sent from Qliniq Clinical CRM. If you have any questions, please contact our support team.</p>
                <p><strong>Do not reply to this email.</strong> This mailbox is not monitored.</p>
            </div>
        </div>
    </body>
    </html>
    `;
}
