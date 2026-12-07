import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.ts';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

let transport: Transporter | null = null;

export function isMailerConfigured(): boolean {
  return Boolean(env.SMTP_HOST);
}

function getTransport(): Transporter {
  if (transport) return transport;

  if (!env.SMTP_HOST) {
    throw new Error('SMTP is not configured (set SMTP_HOST to deliver email notifications)');
  }

  transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    ...(env.SMTP_USER ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS ?? '' } } : {}),
  });

  return transport;
}

export async function sendMail(message: MailMessage): Promise<void> {
  await getTransport().sendMail({
    from: env.SMTP_FROM,
    to: message.to,
    subject: message.subject,
    text: message.text,
  });
}

/** Test seam: replaces the SMTP transport without touching real infrastructure. */
export function setMailerTransportForTests(replacement: Transporter | null): void {
  transport = replacement;
}
