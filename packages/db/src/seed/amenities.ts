export interface SeedAmenity {
  slug: string;
  label: string;
  iconName: string;
  isTop: boolean;
  sortOrder: number;
}

export const AMENITIES: SeedAmenity[] = [
  { slug: 'wifi', label: 'WiFi', iconName: 'wifi', isTop: true, sortOrder: 1 },
  { slug: 'food', label: 'Food', iconName: 'utensils', isTop: true, sortOrder: 2 },
  { slug: 'ac', label: 'AC', iconName: 'air-vent', isTop: true, sortOrder: 3 },
  { slug: 'laundry', label: 'Laundry', iconName: 'washing-machine', isTop: true, sortOrder: 4 },
  { slug: 'cctv', label: 'CCTV', iconName: 'cctv', isTop: true, sortOrder: 5 },
  { slug: 'housekeeping', label: 'Housekeeping', iconName: 'sparkles', isTop: true, sortOrder: 6 },
  { slug: 'power-backup', label: 'Power Backup', iconName: 'zap', isTop: false, sortOrder: 7 },
  { slug: 'parking', label: 'Parking', iconName: 'car', isTop: false, sortOrder: 8 },
  { slug: 'gym', label: 'Gym', iconName: 'dumbbell', isTop: false, sortOrder: 9 },
  { slug: 'ro-water', label: 'RO Water', iconName: 'droplets', isTop: false, sortOrder: 10 },
  { slug: 'biometric', label: 'Biometric Entry', iconName: 'fingerprint', isTop: false, sortOrder: 11 },
  { slug: 'study-table', label: 'Study Table', iconName: 'lamp-desk', isTop: false, sortOrder: 12 },
];
