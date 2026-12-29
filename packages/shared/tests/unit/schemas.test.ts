import { describe, expect, it } from 'vitest';
import { registerSchema } from '../../src/schemas/auth.ts';
import { createPgSchema, pgSearchQuerySchema } from '../../src/schemas/pg.ts';

describe('Zod validation schemas', () => {
  it('accepts Ahmedabad city and rejects any other city in search & PG create', () => {
    expect(pgSearchQuerySchema.safeParse({ city: 'Ahmedabad' }).success).toBe(true);
    expect(pgSearchQuerySchema.safeParse({ city: 'Mumbai' }).success).toBe(false);
    expect(pgSearchQuerySchema.safeParse({ city: 'Surat' }).success).toBe(false);

    const basePg = {
      localityId: '11111111-1111-4111-8111-111111111111',
      name: 'Urban Stay PG',
      description: 'Modern verified PG near CEPT University in Navrangpura.',
      addressLine: 'Near HL College Road, Navrangpura',
      pincode: '380009',
      genderPolicy: 'co_living',
    };
    expect(createPgSchema.safeParse({ ...basePg, city: 'Ahmedabad' }).success).toBe(true);
    expect(createPgSchema.safeParse({ ...basePg, city: 'Gandhinagar' }).success).toBe(false);
    expect(createPgSchema.safeParse({ ...basePg, pincode: '400001' }).success).toBe(false);
  });

  it('validates registration payload with strong password and Indian phone normalization', () => {
    const parsed = registerSchema.parse({
      fullName: 'Aarav Patel',
      email: '  AARAV@Example.COM ',
      phone: '9876543210',
      password: 'StrongPassword123',
    });
    expect(parsed.email).toBe('aarav@example.com');
    expect(parsed.phone).toBe('+919876543210');

    expect(
      registerSchema.safeParse({
        fullName: 'Weak',
        email: 'bad@example.com',
        phone: '12345',
        password: 'weak',
      }).success,
    ).toBe(false);
  });
});
