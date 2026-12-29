export const LOCKED_CITY = 'Ahmedabad' as const;
export const LOCKED_STATE = 'Gujarat' as const;
export const LOCKED_COUNTRY = 'India' as const;
export const LOCKED_CURRENCY = 'INR' as const;

export const AHMEDABAD_ZONES = ['West', 'North-West', 'East', 'North', 'Central', 'South'] as const;
export type AhmedabadZone = (typeof AHMEDABAD_ZONES)[number];

export const POPULAR_LOCALITY_SLUGS = [
  'navrangpura',
  'vastrapur',
  'satellite',
  'gota',
  'thaltej',
  'prahlad-nagar',
  'sg-highway',
  'bopal',
] as const;

export const BUDGET_BRACKETS = [
  { id: 'any', label: 'Any Budget', minPaise: null, maxPaise: null },
  { id: 'under-8k', label: 'Under ₹8,000', minPaise: 0, maxPaise: 800_000 },
  { id: '8k-12k', label: '₹8,000 – ₹12,000', minPaise: 800_000, maxPaise: 1_200_000 },
  { id: '12k-18k', label: '₹12,000 – ₹18,000', minPaise: 1_200_000, maxPaise: 1_800_000 },
  { id: 'above-18k', label: '₹18,000+', minPaise: 1_800_000, maxPaise: null },
] as const;

export type BudgetBracketId = (typeof BUDGET_BRACKETS)[number]['id'];
