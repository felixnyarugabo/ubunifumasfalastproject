
import nodemailer from "nodemailer";

const createEmailTransporter = () => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_APP_PASSWORD) {
    throw new Error("Email service is not configured.");
  }

  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_APP_PASSWORD
    }
  });
};

export const sendPasswordResetEmail = async ({
  to,
  fullName,
  resetUrl
}) => {
  const transporter = createEmailTransporter();

  await transporter.sendMail({
    from: `"School Management System" <${process.env.EMAIL_USER}>`,
    to,
    subject: "Password Reset Request",
    text: `Hello ${fullName},

We received a request to reset your password.

Open this link to create a new password:

${resetUrl}

If you did not request this, you can ignore this email.`,
    html: `
      <h2>Password Reset</h2>
      <p>Hello ${fullName},</p>
      <p>We received a request to reset your password.</p>
      <p>
        <a href="${resetUrl}">Reset Your Password</a>
      </p>
      <p>If you did not request this, you can ignore this email.</p>
    `
  });
};
