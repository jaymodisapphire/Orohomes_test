import type { AhmedabadZone } from '@oro/shared';

export interface SeedLocality {
  slug: string;
  name: string;
  zone: AhmedabadZone;
  pincode: string;
  latitude: number;
  longitude: number;
  isPopular: boolean;
  displayOrder: number;
}

export const AHMEDABAD_LOCALITIES: SeedLocality[] = [
  { slug: 'navrangpura', name: 'Navrangpura', zone: 'West', pincode: '380009', latitude: 23.0365, longitude: 72.5611, isPopular: true, displayOrder: 1 },
  { slug: 'vastrapur', name: 'Vastrapur', zone: 'West', pincode: '380015', latitude: 23.0350, longitude: 72.5293, isPopular: true, displayOrder: 2 },
  { slug: 'satellite', name: 'Satellite', zone: 'West', pincode: '380015', latitude: 23.0277, longitude: 72.5175, isPopular: true, displayOrder: 3 },
  { slug: 'gota', name: 'Gota', zone: 'North-West', pincode: '382481', latitude: 23.1038, longitude: 72.5425, isPopular: true, displayOrder: 4 },
  { slug: 'thaltej', name: 'Thaltej', zone: 'West', pincode: '380054', latitude: 23.0504, longitude: 72.5015, isPopular: true, displayOrder: 5 },
  { slug: 'prahlad-nagar', name: 'Prahlad Nagar', zone: 'West', pincode: '380015', latitude: 23.0121, longitude: 72.5076, isPopular: true, displayOrder: 6 },
  { slug: 'sg-highway', name: 'SG Highway', zone: 'West', pincode: '380054', latitude: 23.0469, longitude: 72.5079, isPopular: true, displayOrder: 7 },
  { slug: 'bopal', name: 'Bopal', zone: 'West', pincode: '380058', latitude: 23.0338, longitude: 72.4633, isPopular: true, displayOrder: 8 },
  { slug: 'bodakdev', name: 'Bodakdev', zone: 'West', pincode: '380054', latitude: 23.0387, longitude: 72.5096, isPopular: false, displayOrder: 9 },
  { slug: 'paldi', name: 'Paldi', zone: 'Central', pincode: '380007', latitude: 23.0128, longitude: 72.5649, isPopular: false, displayOrder: 10 },
  { slug: 'ambawadi', name: 'Ambawadi', zone: 'West', pincode: '380006', latitude: 23.0217, longitude: 72.5471, isPopular: false, displayOrder: 11 },
  { slug: 'memnagar', name: 'Memnagar', zone: 'West', pincode: '380052', latitude: 23.0487, longitude: 72.5364, isPopular: false, displayOrder: 12 },
  { slug: 'science-city', name: 'Science City', zone: 'North-West', pincode: '380060', latitude: 23.0806, longitude: 72.4959, isPopular: false, displayOrder: 13 },
  { slug: 'naranpura', name: 'Naranpura', zone: 'West', pincode: '380013', latitude: 23.0588, longitude: 72.5562, isPopular: false, displayOrder: 14 },
  { slug: 'chandkheda', name: 'Chandkheda', zone: 'North', pincode: '382424', latitude: 23.1128, longitude: 72.5866, isPopular: false, displayOrder: 15 },
  { slug: 'maninagar', name: 'Maninagar', zone: 'South', pincode: '380008', latitude: 22.9964, longitude: 72.6033, isPopular: false, displayOrder: 16 },
];
