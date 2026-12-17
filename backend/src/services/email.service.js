import { config } from '../config/env.js';

// TEMPORARY stub. Stage 11 replaces this with real Nodemailer + HTML templates.
export const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
  if (config.isProd) {
    console.warn(`[email] Email service not configured; reset mail for ${to} not sent`);
    return;
  }
  console.log(`\n[email:dev] Password reset for ${name} <${to}>\n  ${resetUrl}\n`);
};