/**
 * Pure monetary arithmetic in integer paise (₹1 = 100 paise).
 * Eliminates floating-point precision drift across booking, deposit, GST, commission & payout math.
 */

export const PAISE_PER_RUPEE = 100;
export const DEFAULT_COMMISSION_BPS = 1000; // 10%
export const DEFAULT_TDS_BPS = 100; // 1% u/s 194-O illustrative default
export const RESERVATION_TOKEN_BPS = 2000; // 20% of first month rent as booking hold token
export const MIN_RESERVATION_TOKEN_PAISE = 100_000; // ₹1,000 minimum

export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees) || rupees < 0) {
    throw new RangeError('Rupee amount must be a non-negative finite number');
  }
  return Math.round(rupees * PAISE_PER_RUPEE);
}

export function paiseToRupees(paise: number): number {
  if (!Number.isSafeInteger(paise)) {
    throw new RangeError('Paise amount must be a safe integer');
  }
  return paise / PAISE_PER_RUPEE;
}

export function formatINR(paise: number): string {
  const rupees = paiseToRupees(paise);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}

export function applyBps(amountPaise: number, bps: number): number {
  if (!Number.isSafeInteger(amountPaise) || amountPaise < 0) {
    throw new RangeError('amountPaise must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(bps) || bps < 0 || bps > 10_000) {
    throw new RangeError('bps must be an integer between 0 and 10000');
  }
  return Math.round((amountPaise * bps) / 10_000);
}

export interface ProRataRentInput {
  monthlyRentPaise: number;
  checkInDate: string; // YYYY-MM-DD
}

export interface ProRataRentResult {
  daysInMonth: number;
  billableDays: number;
  proRataRentPaise: number;
}

export function calculateProRataRent(input: ProRataRentInput): ProRataRentResult {
  if (!Number.isSafeInteger(input.monthlyRentPaise) || input.monthlyRentPaise <= 0) {
    throw new RangeError('monthlyRentPaise must be a positive safe integer');
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.checkInDate);
  if (!match) {
    throw new RangeError('checkInDate must be in YYYY-MM-DD format');
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth) {
    throw new RangeError('checkInDate is not a valid calendar date');
  }
  const billableDays = daysInMonth - day + 1;
  const proRataRentPaise = Math.round((input.monthlyRentPaise * billableDays) / daysInMonth);
  return { daysInMonth, billableDays, proRataRentPaise };
}

export interface BookingQuoteInput {
  monthlyRentPaise: number;
  securityDepositPaise: number;
  discountPaise?: number;
  checkInDate?: string;
}

export interface BookingQuote {
  monthlyRentPaise: number;
  securityDepositPaise: number;
  discountPaise: number;
  firstMonthPayablePaise: number;
  reservationTokenPaise: number;
  balanceOnCheckInPaise: number;
  totalMoveInPaise: number;
}

export function calculateBookingQuote(input: BookingQuoteInput): BookingQuote {
  const { monthlyRentPaise, securityDepositPaise } = input;
  const discountPaise = input.discountPaise ?? 0;

  if (!Number.isSafeInteger(monthlyRentPaise) || monthlyRentPaise <= 0) {
    throw new RangeError('monthlyRentPaise must be a positive integer');
  }
  if (!Number.isSafeInteger(securityDepositPaise) || securityDepositPaise < 0) {
    throw new RangeError('securityDepositPaise must be a non-negative integer');
  }
  if (!Number.isSafeInteger(discountPaise) || discountPaise < 0) {
    throw new RangeError('discountPaise must be a non-negative integer');
  }
  if (discountPaise > monthlyRentPaise) {
    throw new RangeError('discountPaise cannot exceed monthlyRentPaise');
  }

  const baseFirstMonth = input.checkInDate
    ? calculateProRataRent({ monthlyRentPaise, checkInDate: input.checkInDate }).proRataRentPaise
    : monthlyRentPaise;

  const firstMonthPayablePaise = Math.max(0, baseFirstMonth - discountPaise);
  const totalMoveInPaise = firstMonthPayablePaise + securityDepositPaise;
  const rawToken = Math.max(
    MIN_RESERVATION_TOKEN_PAISE,
    applyBps(firstMonthPayablePaise, RESERVATION_TOKEN_BPS),
  );
  const reservationTokenPaise = Math.min(rawToken, totalMoveInPaise);
  const balanceOnCheckInPaise = totalMoveInPaise - reservationTokenPaise;

  return {
    monthlyRentPaise,
    securityDepositPaise,
    discountPaise,
    firstMonthPayablePaise,
    reservationTokenPaise,
    balanceOnCheckInPaise,
    totalMoveInPaise,
  };
}

export interface PayoutCalculationInput {
  grossPaise: number;
  commissionBps?: number;
  tdsBps?: number;
  adjustmentsPaise?: number;
}

export interface PayoutCalculationResult {
  grossPaise: number;
  commissionPaise: number;
  tdsPaise: number;
  adjustmentsPaise: number;
  netPaise: number;
}

export function calculateOwnerPayout(input: PayoutCalculationInput): PayoutCalculationResult {
  const grossPaise = input.grossPaise;
  const commissionBps = input.commissionBps ?? DEFAULT_COMMISSION_BPS;
  const tdsBps = input.tdsBps ?? DEFAULT_TDS_BPS;
  const adjustmentsPaise = input.adjustmentsPaise ?? 0;

  if (!Number.isSafeInteger(grossPaise) || grossPaise < 0) {
    throw new RangeError('grossPaise must be a non-negative integer');
  }
  if (!Number.isSafeInteger(adjustmentsPaise)) {
    throw new RangeError('adjustmentsPaise must be a safe integer');
  }

  const commissionPaise = applyBps(grossPaise, commissionBps);
  const tdsPaise = applyBps(grossPaise, tdsBps);
  const netPaise = grossPaise - commissionPaise - tdsPaise + adjustmentsPaise;

  if (netPaise < 0) {
    throw new RangeError('Calculated net payout cannot be negative');
  }

  return { grossPaise, commissionPaise, tdsPaise, adjustmentsPaise, netPaise };
}
