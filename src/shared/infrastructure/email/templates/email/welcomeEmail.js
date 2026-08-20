export function welcomeTemplate(firstName, resetUrl) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to QliniQ</title>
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
        </style>
    </head>
    <body>
        <div class="header">
            <h1>Welcome to QliniQ</h1>
        </div>
        
        <div class="content">
            <p>Hello ${firstName},</p>
  
            <p>Welcome to <strong>QliniQ Clinical CRM</strong>! 🎉</p>
  
            <p>
                Your account has been successfully created.  
                You can now log in and start using the CRM to manage cases, patients, and workflows efficiently.
            </p>
  
            <p>
                If you have any questions or need support at any time, we’re here to help!
            </p>
  
            <div style="text-align: center;">
                <a href="${resetUrl}" class="button">Access CRM</a>
            </div>
  
            <p>
                If the button above doesn't work, copy and paste this link into your browser:
            </p>
  
            <p style="word-break: break-all; background-color: #e2e8f0; padding: 10px; border-radius: 4px;">
            ${resetUrl}
            </p>
  
            <div class="footer">
                <p>This email was sent from QliniQ Clinical CRM. For help, contact our support team.</p>
                <p><strong>Please do not reply to this email.</strong></p>
            </div>
        </div>
    </body>
    </html>
    `;
}
