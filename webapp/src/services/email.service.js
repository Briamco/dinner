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
    throw new Error(error.message || "No se pudo enviar el correo con Resend.");
  }

  return {
    id: data?.id,
    from: mailConfig.from,
    to: recipients,
    data,
  };
}

export async function sendActivationEmail({ to, name, activationUrl }) {
  return sendMail({
    to,
    subject: "Activa tu cuenta en AppCenar",
    html: `
      <p>Hola ${name},</p>
      <p>Gracias por registrarte en AppCenar. Haz clic en el siguiente enlace para activar tu cuenta:</p>
      <p><a href="${activationUrl}">${activationUrl}</a></p>
    `,
    text: `Hola ${name}, activa tu cuenta en AppCenar visitando: ${activationUrl}`,
  });
}

export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  return sendMail({
    to,
    subject: "Restablecimiento de contraseña - AppCenar",
    html: `
      <p>Hola ${name},</p>
      <p>Has solicitado restablecer tu contraseña. Usa el siguiente enlace para continuar:</p>
      <p><a href="${resetUrl}">${resetUrl}</a></p>
    `,
    text: `Hola ${name}, restablece tu contraseña visitando: ${resetUrl}`,
  });
}
