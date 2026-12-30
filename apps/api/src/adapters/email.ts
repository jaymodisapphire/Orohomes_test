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
 * Formats sender header cleanly as `Orohomes <orohomesind@gmail.com>` unless caller supplies a full From header.
 */
function formatFromHeader(fromAddress: string, displayName = 'Orohomes'): string {
  const trimmed = fromAddress.trim();
  if (trimmed.includes('<') && trimmed.includes('>')) return trimmed;
  return `${displayName} <${trimmed}>`;
}

function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function dotStuff(body: string): string {
  return body.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..');
}

function sanitizeHeader(value: string): string {
  // Prevent CRLF email header injection
  return value.replace(/[\r\n]+/g, ' ').trim();
}

interface CfSocket {
  readable: ReadableStream<Uint8Array>;
  writable: WritableStream<Uint8Array>;
  close(): Promise<void>;
}

/**
 * Zero-dependency Gmail SMTPS (port 465 implicit TLS) adapter using Cloudflare Workers `cloudflare:sockets`.
 * Reads credentials strictly from server-only secrets (`GMAIL_USER` + `GMAIL_APP_PASSWORD`).
 */
export class GmailSmtpWorkersAdapter implements EmailAdapter {
  private readonly user: string;
  private readonly appPassword: string;
  private readonly fromHeader: string;

  constructor(options: { user: string; appPassword: string; fromAddress?: string }) {
    this.user = options.user.trim();
    this.appPassword = options.appPassword.replace(/\s+/g, '');
    this.fromHeader = formatFromHeader(options.fromAddress ?? this.user, 'Orohomes');
  }

  async send(msg: EmailMessage): Promise<{ sent: boolean; provider: string }> {
    const modName = 'cloudflare:sockets';
    // Dynamic import keeps Node.js TypeScript & Vitest builds clean while resolving natively on Workers
    const cfSockets = (await import(/* @vite-ignore */ modName)) as {
      connect: (
        address: { hostname: string; port: number },
        options?: { secureTransport?: 'on' | 'off' | 'starttls' },
      ) => CfSocket;
    };

    const socket = cfSockets.connect(
      { hostname: 'smtp.gmail.com', port: 465 },
      { secureTransport: 'on' },
    );

    const reader = socket.readable.getReader();
    const writer = socket.writable.getWriter();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    let buffer = '';

    const readReply = async (): Promise<string> => {
      while (true) {
        const idx = buffer.indexOf('\r\n');
        if (idx !== -1) {
          const line = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 2);
          // Multi-line SMTP replies have '-' after status code (e.g. `250-SIZE ...`); final line has space
          if (/^\d{3} /.test(line)) return line;
          continue;
        }
        const { value, done } = await reader.read();
        if (done) throw new Error('SMTP connection closed unexpectedly');
        buffer += decoder.decode(value, { stream: true });
      }
    };

    const sendCmd = async (cmd: string, expectedPrefix: string) => {
      await writer.write(encoder.encode(`${cmd}\r\n`));
      const reply = await readReply();
      if (!reply.startsWith(expectedPrefix)) {
        throw new Error(`SMTP error on command (got ${reply.slice(0, 3)})`);
      }
      return reply;
    };

    try {
      const greeting = await readReply();
      if (!greeting.startsWith('220')) {
        throw new Error(`SMTP greeting rejected (${greeting.slice(0, 3)})`);
      }

      await sendCmd('EHLO orohomes.workers.dev', '250');
      await sendCmd('AUTH LOGIN', '334');
      await sendCmd(toBase64Utf8(this.user), '334');
      await sendCmd(toBase64Utf8(this.appPassword), '235');

      const safeTo = sanitizeHeader(msg.to);
      const safeFrom = sanitizeHeader(this.fromHeader);
      const safeSubject = sanitizeHeader(msg.subject);
      const fromEmailMatch = /<([^>]+)>/.exec(safeFrom);
      const envelopeFrom = fromEmailMatch?.[1] ?? this.user;

      await sendCmd(`MAIL FROM:<${envelopeFrom}>`, '250');
      await sendCmd(`RCPT TO:<${safeTo}>`, '250');
      await sendCmd('DATA', '354');

      const boundary = `oro_${crypto.randomUUID().replace(/-/g, '')}`;
      const rfc822 = [
        `From: ${safeFrom}`,
        `To: <${safeTo}>`,
        `Subject: =?UTF-8?B?${toBase64Utf8(safeSubject)}?=`,
        `Date: ${new Date().toUTCString()}`,
        `MIME-Version: 1.0`,
        `Content-Type: multipart/alternative; boundary="${boundary}"`,
        '',
        `--${boundary}`,
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
        '',
        toBase64Utf8(msg.text),
        '',
        `--${boundary}`,
        'Content-Type: text/html; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
        '',
        toBase64Utf8(msg.html),
        '',
        `--${boundary}--`,
        '.',
      ].join('\r\n');

      await sendCmd(dotStuff(rfc822), '250');
      await writer.write(encoder.encode('QUIT\r\n')).catch(() => {});
      return { sent: true, provider: 'gmail_smtp' };
    } finally {
      reader.releaseLock();
      writer.releaseLock();
      await socket.close().catch(() => {});
    }
  }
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
    this.fromAddress = formatFromHeader(options.fromAddress ?? 'no-reply@orohome.in', 'Orohomes');
    this.isProd = options.isProd ?? false;
  }

  async send(msg: EmailMessage): Promise<{ sent: boolean; provider: string }> {
    if (!this.apiKey) {
      if (!this.isProd) {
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
