export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailAdapter {
  send(msg: EmailMessage): Promise<{ sent: boolean; provider: string }>;
}

/**
 * Sends transactional emails (OTP forgot-password, visit alerts) via Resend REST API
 * when RESEND_API_KEY is configured in Cloudflare Worker / server secrets.
 * Falls back to a safe no-op stub when unconfigured (never logs OTP codes in production).
 */
export class ResendEmailAdapter implements EmailAdapter {
  private readonly apiKey?: string;
  private readonly fromAddress: string;
  private readonly isProd: boolean;

  constructor(options: { apiKey?: string; fromAddress?: string; isProd?: boolean }) {
    this.apiKey = options.apiKey;
    this.fromAddress = options.fromAddress ?? 'ORO HOME <no-reply@orohome.in>';
    this.isProd = options.isProd ?? false;
  }

  async send(msg: EmailMessage): Promise<{ sent: boolean; provider: string }> {
    if (!this.apiKey) {
      if (!this.isProd) {
        // Safe non-prod diagnostic only
        console.log(JSON.stringify({ level: 'info', msg: 'email_stub_sent', to: msg.to, subject: msg.subject }));
      }
      return { sent: true, provider: 'stub' };
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: this.fromAddress,
        to: [msg.to],
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
      }),
    });

    if (!res.ok) {
      throw new Error(`Email provider rejected send (${res.status})`);
    }
    return { sent: true, provider: 'resend' };
  }
}
