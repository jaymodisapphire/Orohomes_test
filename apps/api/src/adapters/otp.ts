export interface OtpAdapter {
  sendOtp(phone: string, code: string): Promise<{ delivered: boolean; provider: string }>;
}

/**
 * Clean v1 stub for future SMS OTP login (MSG91 / Twilio / Firebase Auth).
 * Never logs actual OTP codes in production.
 */
export class StubOtpAdapter implements OtpAdapter {
  async sendOtp(_phone: string, _code: string) {
    return { delivered: true, provider: 'stub' };
  }
}
