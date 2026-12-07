import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  isMailerConfigured,
  sendMail,
  setMailerTransportForTests,
} from '../../src/lib/mailer.ts';

const message = {
  to: 'recipient@example.com',
  subject: 'Test subject',
  text: 'Test body',
};

afterEach(() => {
  setMailerTransportForTests(null);
});

const smtpConfigured = Boolean(process.env.SMTP_HOST);

describe('mailer', () => {
  it('reports whether SMTP is configured', () => {
    expect(isMailerConfigured()).toBe(smtpConfigured);
  });

  it.skipIf(smtpConfigured)('throws a descriptive error without SMTP_HOST', async () => {
    await expect(sendMail(message)).rejects.toThrow(/SMTP is not configured/);
  });

  it('sends through an injected transport', async () => {
    const send = vi.fn().mockResolvedValue({ messageId: 'test' });
    setMailerTransportForTests({ sendMail: send } as never);

    await sendMail(message);

    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({
      from: expect.stringContaining('PowerPlant360'),
      to: message.to,
      subject: message.subject,
      text: message.text,
    });
  });
});
