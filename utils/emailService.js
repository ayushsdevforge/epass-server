const nodemailer = require('nodemailer');

// Create transporter with Gmail (can be configured for other providers)
const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS, // Use App Password for Gmail
    },
  });
};

// Email templates
const emailTemplates = {
  // Email to TG when student submits a new request
  newRequestToTG: (tgName, studentName, enrollmentNumber, reason, ticketId) => ({
    subject: `📋 New Gatepass Request - ${ticketId}`,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #f8f9fa; padding: 20px;">
        <div style="background: linear-gradient(135deg, #1a1a1a, #333); padding: 30px; border-radius: 12px 12px 0 0;">
          <h1 style="color: #ffd700; margin: 0; font-size: 24px;">E-PASS</h1>
          <p style="color: #fff; margin: 5px 0 0 0; font-size: 14px;">Gatepass Management System</p>
        </div>
        <div style="background: #fff; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
          <h2 style="color: #1a1a1a; margin-top: 0;">New Gatepass Request</h2>
          <p style="color: #666;">Dear <strong>${tgName}</strong>,</p>
          <p style="color: #666;">A new gatepass request has been submitted and requires your review:</p>
          
          <div style="background: #f8f9fa; border-left: 4px solid #ffd700; padding: 15px; margin: 20px 0; border-radius: 0 8px 8px 0;">
            <p style="margin: 5px 0;"><strong>Ticket ID:</strong> ${ticketId}</p>
            <p style="margin: 5px 0;"><strong>Student:</strong> ${studentName}</p>
            <p style="margin: 5px 0;"><strong>Enrollment:</strong> ${enrollmentNumber}</p>
            <p style="margin: 5px 0;"><strong>Reason:</strong> ${reason}</p>
          </div>
          
          <p style="color: #666;">Please log in to the TG Dashboard to review and forward this request.</p>
          
          <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/tg" 
             style="display: inline-block; background: linear-gradient(135deg, #ffd700, #ffb400); color: #000; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; margin-top: 15px;">
            Open TG Dashboard
          </a>
        </div>
        <p style="text-align: center; color: #999; font-size: 12px; margin-top: 20px;">
          This is an automated email from E-PASS System
        </p>
      </div>
    `,
  }),

  // Email to HOD when TG forwards a request
  forwardedRequestToHOD: (hodName, studentName, enrollmentNumber, reason, tgName, ticketId) => ({
    subject: `🔔 Request Forwarded for Approval - ${ticketId}`,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #f8f9fa; padding: 20px;">
        <div style="background: linear-gradient(135deg, #1a1a1a, #333); padding: 30px; border-radius: 12px 12px 0 0;">
          <h1 style="color: #ffd700; margin: 0; font-size: 24px;">E-PASS</h1>
          <p style="color: #fff; margin: 5px 0 0 0; font-size: 14px;">Gatepass Management System</p>
        </div>
        <div style="background: #fff; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
          <h2 style="color: #1a1a1a; margin-top: 0;">Request Awaiting Approval</h2>
          <p style="color: #666;">Dear <strong>${hodName}</strong>,</p>
          <p style="color: #666;">A gatepass request has been forwarded to you for approval:</p>
          
          <div style="background: #f8f9fa; border-left: 4px solid #3b82f6; padding: 15px; margin: 20px 0; border-radius: 0 8px 8px 0;">
            <p style="margin: 5px 0;"><strong>Ticket ID:</strong> ${ticketId}</p>
            <p style="margin: 5px 0;"><strong>Student:</strong> ${studentName}</p>
            <p style="margin: 5px 0;"><strong>Enrollment:</strong> ${enrollmentNumber}</p>
            <p style="margin: 5px 0;"><strong>Reason:</strong> ${reason}</p>
            <p style="margin: 5px 0;"><strong>Forwarded by:</strong> ${tgName} (TG)</p>
          </div>
          
          <p style="color: #666;">Please log in to the HOD Dashboard to approve or reject this request.</p>
          
          <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/hod" 
             style="display: inline-block; background: linear-gradient(135deg, #3b82f6, #2563eb); color: #fff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; margin-top: 15px;">
            Open HOD Dashboard
          </a>
        </div>
        <p style="text-align: center; color: #999; font-size: 12px; margin-top: 20px;">
          This is an automated email from E-PASS System
        </p>
      </div>
    `,
  }),

  // Email to Student when request is approved
  requestApproved: (studentName, token, expiryDate, ticketId) => ({
    subject: `✅ Gatepass Approved - Token: ${token}`,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #f8f9fa; padding: 20px;">
        <div style="background: linear-gradient(135deg, #1a1a1a, #333); padding: 30px; border-radius: 12px 12px 0 0;">
          <h1 style="color: #ffd700; margin: 0; font-size: 24px;">E-PASS</h1>
          <p style="color: #fff; margin: 5px 0 0 0; font-size: 14px;">Gatepass Management System</p>
        </div>
        <div style="background: #fff; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
          <h2 style="color: #22c55e; margin-top: 0;">🎉 Your Gatepass is Approved!</h2>
          <p style="color: #666;">Dear <strong>${studentName}</strong>,</p>
          <p style="color: #666;">Great news! Your gatepass request (${ticketId}) has been approved.</p>
          
          <div style="background: linear-gradient(135deg, #22c55e, #16a34a); padding: 25px; margin: 20px 0; border-radius: 12px; text-align: center;">
            <p style="color: rgba(255,255,255,0.9); margin: 0 0 10px 0; font-size: 14px;">Your Gatepass Token</p>
            <h1 style="color: #fff; margin: 0; font-size: 48px; letter-spacing: 8px; font-weight: 800;">${token}</h1>
            <p style="color: rgba(255,255,255,0.8); margin: 10px 0 0 0; font-size: 12px;">
              Valid until: ${new Date(expiryDate).toLocaleString()}
            </p>
          </div>
          
          <p style="color: #666; font-size: 14px;">
            <strong>Important:</strong> Show this token at the gate to exit. The token is time-limited for security purposes.
          </p>
          
          <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" 
             style="display: inline-block; background: linear-gradient(135deg, #ffd700, #ffb400); color: #000; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; margin-top: 15px;">
            View My Requests
          </a>
        </div>
        <p style="text-align: center; color: #999; font-size: 12px; margin-top: 20px;">
          This is an automated email from E-PASS System
        </p>
      </div>
    `,
  }),

  // Email to Student when request is rejected
  requestRejected: (studentName, reason, ticketId) => ({
    subject: `❌ Gatepass Request Rejected - ${ticketId}`,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #f8f9fa; padding: 20px;">
        <div style="background: linear-gradient(135deg, #1a1a1a, #333); padding: 30px; border-radius: 12px 12px 0 0;">
          <h1 style="color: #ffd700; margin: 0; font-size: 24px;">E-PASS</h1>
          <p style="color: #fff; margin: 5px 0 0 0; font-size: 14px;">Gatepass Management System</p>
        </div>
        <div style="background: #fff; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
          <h2 style="color: #ef4444; margin-top: 0;">Request Rejected</h2>
          <p style="color: #666;">Dear <strong>${studentName}</strong>,</p>
          <p style="color: #666;">Unfortunately, your gatepass request (${ticketId}) has been rejected.</p>
          
          <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0; border-radius: 0 8px 8px 0;">
            <p style="margin: 5px 0; color: #666;"><strong>Request Reason:</strong> ${reason}</p>
          </div>
          
          <p style="color: #666;">You may submit a new request if needed. Please contact your TG for more information.</p>
          
          <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" 
             style="display: inline-block; background: linear-gradient(135deg, #ffd700, #ffb400); color: #000; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; margin-top: 15px;">
            Submit New Request
          </a>
        </div>
        <p style="text-align: center; color: #999; font-size: 12px; margin-top: 20px;">
          This is an automated email from E-PASS System
        </p>
      </div>
    `,
  }),

  // OTP Verification Email for Registration
  otpVerification: (fullName, otp) => ({
    subject: `🔐 Your E-PASS Verification Code: ${otp}`,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #f8f9fa; padding: 20px;">
        <div style="background: linear-gradient(135deg, #1a1a1a, #333); padding: 30px; border-radius: 12px 12px 0 0;">
          <h1 style="color: #ffd700; margin: 0; font-size: 24px;">E-PASS</h1>
          <p style="color: #fff; margin: 5px 0 0 0; font-size: 14px;">Gatepass Management System</p>
        </div>
        <div style="background: #fff; padding: 30px; border-radius: 0 0 12px 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
          <h2 style="color: #1a1a1a; margin-top: 0;">Verify Your Email</h2>
          <p style="color: #666;">Dear <strong>${fullName}</strong>,</p>
          <p style="color: #666;">Thank you for registering with E-PASS. Use this code to complete your registration:</p>
          
          <div style="background: linear-gradient(135deg, #ffd700, #ffb400); padding: 25px; margin: 20px 0; border-radius: 12px; text-align: center;">
            <p style="color: rgba(0,0,0,0.7); margin: 0 0 10px 0; font-size: 14px;">Your Verification Code</p>
            <h1 style="color: #000; margin: 0; font-size: 48px; letter-spacing: 12px; font-weight: 800;">${otp}</h1>
          </div>
          
          <p style="color: #666; font-size: 14px;"><strong>⏰ This code expires in 10 minutes.</strong></p>
          <p style="color: #666; font-size: 14px;">If you didn't request this, please ignore this email.</p>
        </div>
        <p style="text-align: center; color: #999; font-size: 12px; margin-top: 20px;">
          This is an automated email from E-PASS System
        </p>
      </div>
    `,
  }),
};

// Send email function
const sendEmail = async (to, template) => {
  try {
    // Check if email credentials are configured
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log('Email not configured. Skipping email notification.');
      console.log(`Would send to: ${to}, Subject: ${template.subject}`);
      return { success: true, skipped: true };
    }

    const transporter = createTransporter();

    const mailOptions = {
      from: `"E-PASS System" <${process.env.EMAIL_USER}>`,
      to,
      subject: template.subject,
      html: template.html,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Email sent successfully to ${to}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`Error sending email to ${to}:`, error.message);
    // Don't throw error, just log it - email should not block the main operation
    return { success: false, error: error.message };
  }
};

// Export functions
module.exports = {
  sendEmail,
  emailTemplates,
};
