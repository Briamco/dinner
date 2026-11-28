import { mailConfig } from "../config/env.js";
import { resend } from "../config/mailer.js";

export async function sendMail({ to, subject, html, text, replyTo, client }) {
  const recipients = Array.isArray(to) ? to : [to];
  const activeClient = client || resend;

  if (!client && (mailConfig.mode === "mock" || !activeClient)) {
    return {
      id: `mock_${Date.now()}`,
      from: mailConfig.from,
      to: recipients,
      mocked: true,
    };
  }

  const payload = {
    from: mailConfig.from,
    to: recipients,
    subject,
    html,
    text,
    ...(replyTo ? { replyTo } : {}),
  };

  const { data, error } = await activeClient.emails.send(payload);
  if (error) {
    throw new Error(error.message || "Failed to send email via Resend");
  }

  return {
    id: data?.id,
    from: mailConfig.from,
    to: recipients,
    data,
  };
}

export async function sendActivationEmail({ to, name, token, activationUrl }) {
  return sendMail({
    to,
    subject: "Confirm your ApiCenar account",
    html: `
      <p>Hello ${name},</p>
      <p>Use the following token or link to confirm your account:</p>
      <p><strong>${token}</strong></p>
      ${activationUrl ? `<p><a href="${activationUrl}">${activationUrl}</a></p>` : ""}
    `,
    text: `Hello ${name}, confirm your account using token: ${token}${activationUrl ? ` (${activationUrl})` : ""}`,
  });
}

export async function sendPasswordResetEmail({ to, name, token, resetUrl }) {
  return sendMail({
    to,
    subject: "Reset your ApiCenar password",
    html: `
      <p>Hello ${name},</p>
      <p>Use the following token or link to reset your password:</p>
      <p><strong>${token}</strong></p>
      ${resetUrl ? `<p><a href="${resetUrl}">${resetUrl}</a></p>` : ""}
    `,
    text: `Hello ${name}, reset your password using token: ${token}${resetUrl ? ` (${resetUrl})` : ""}`,
  });
}
