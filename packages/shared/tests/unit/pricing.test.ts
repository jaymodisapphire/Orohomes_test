import { describe, expect, it } from 'vitest';
import {
  applyBps,
  calculateBookingQuote,
  calculateOwnerPayout,
  calculateProRataRent,
  formatINR,
  paiseToRupees,
  rupeesToPaise,
} from '../../src/domain/pricing.ts';

describe('pricing domain (integer paise math)', () => {
  it('converts rupees <-> paise cleanly without float drift', () => {
    expect(rupeesToPaise(12500)).toBe(1_250_000);
    expect(rupeesToPaise(199.99)).toBe(19_999);
    expect(paiseToRupees(1_250_000)).toBe(12500);
    expect(() => rupeesToPaise(-10)).toThrow(RangeError);
  });

  it('formats INR amounts correctly', () => {
    expect(formatINR(1_250_000)).toBe('₹12,500');
    expect(formatINR(1_000_050)).toBe('₹10,000.50');
  });

  it('calculates basis points accurately', () => {
    expect(applyBps(1_000_000, 1000)).toBe(100_000); // 10%
    expect(applyBps(1_250_000, 100)).toBe(12_500); // 1%
    expect(() => applyBps(100, 15_000)).toThrow(RangeError);
  });

  it('calculates pro-rata rent for mid-month check-in and leap February', () => {
    const jan = calculateProRataRent({ monthlyRentPaise: 1_240_000, checkInDate: '2026-01-17' });
    expect(jan.daysInMonth).toBe(31);
    expect(jan.billableDays).toBe(15);
    expect(jan.proRataRentPaise).toBe(600_000);

    const leap = calculateProRataRent({ monthlyRentPaise: 2_900_000, checkInDate: '2024-02-29' });
    expect(leap.daysInMonth).toBe(29);
    expect(leap.billableDays).toBe(1);
    expect(leap.proRataRentPaise).toBe(100_000);

    expect(() =>
      calculateProRataRent({ monthlyRentPaise: 1_000_000, checkInDate: '2026-02-30' }),
    ).toThrow(RangeError);
  });

  it('calculates booking quote with reservation token and balance on check-in', () => {
    const quote = calculateBookingQuote({
      monthlyRentPaise: 1_250_000, // ₹12,500
      securityDepositPaise: 1_250_000, // ₹12,500
      discountPaise: 50_000, // ₹500
    });
    expect(quote.firstMonthPayablePaise).toBe(1_200_000);
    expect(quote.totalMoveInPaise).toBe(2_450_000);
    expect(quote.reservationTokenPaise).toBe(240_000); // 20% of ₹12,000
    expect(quote.balanceOnCheckInPaise).toBe(2_210_000);
    expect(quote.reservationTokenPaise + quote.balanceOnCheckInPaise).toBe(quote.totalMoveInPaise);
  });

  it('enforces minimum ₹1,000 reservation token', () => {
    const quote = calculateBookingQuote({
      monthlyRentPaise: 300_000, // ₹3,000 (20% = ₹600 -> raised to ₹1,000)
      securityDepositPaise: 300_000,
    });
    expect(quote.reservationTokenPaise).toBe(100_000);
  });

  it('calculates owner payout with commission, TDS & adjustments', () => {
    const payout = calculateOwnerPayout({
      grossPaise: 10_000_000, // ₹1,00,000
      commissionBps: 1000, // 10% = ₹10,000
      tdsBps: 100, // 1% = ₹1,000
      adjustmentsPaise: -200_000, // -₹2,000 refund adjustment
    });
    expect(payout.commissionPaise).toBe(1_000_000);
    expect(payout.tdsPaise).toBe(100_000);
    expect(payout.netPaise).toBe(8_700_000);
  });

  it('rejects payout resulting in negative net amount', () => {
    expect(() =>
      calculateOwnerPayout({ grossPaise: 100_000, adjustmentsPaise: -200_000 }),
    ).toThrow(RangeError);
  });
});
