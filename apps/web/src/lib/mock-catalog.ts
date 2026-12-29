import type { GenderPolicy, PgBadge, PgCategoryTag, SharingType } from '@oro/shared';

export interface PgCardDto {
  id: string;
  slug: string;
  name: string;
  city: 'Ahmedabad';
  localityName: string;
  localitySlug: string;
  genderPolicy: GenderPolicy;
  categoryTags: PgCategoryTag[];
  badge: PgBadge;
  startingRentPaise: number;
  availableBedsCount: number;
  ratingAvg: string;
  reviewCount: number;
  isFeatured: boolean;
  amenities: { slug: string; label: string; iconName: string }[];
  coverImageUrl: string;
  description?: string;
  addressLine?: string;
  pincode?: string;
  houseRules?: string[];
  nearbyLandmarks?: { name: string; category: string; distanceKm: number }[];
  foodMenu?: { day: string; breakfast?: string; lunch?: string; dinner?: string }[];
  rooms?: {
    id: string;
    name: string;
    sharingType: SharingType;
    monthlyRentPaise: number;
    securityDepositPaise: number;
    acIncluded: boolean;
    foodIncluded: boolean;
    beds: { id: string; roomNumber: string; bedCode: string; status: 'available' | 'reserved' | 'occupied' | 'maintenance' }[];
  }[];
}

export interface LocalityOption {
  slug: string;
  name: string;
  zone: string;
  pincode: string;
  isPopular: boolean;
}

export const AHMEDABAD_LOCALITY_OPTIONS: LocalityOption[] = [
  { slug: 'navrangpura', name: 'Navrangpura', zone: 'West', pincode: '380009', isPopular: true },
  { slug: 'vastrapur', name: 'Vastrapur', zone: 'West', pincode: '380015', isPopular: true },
  { slug: 'satellite', name: 'Satellite', zone: 'West', pincode: '380015', isPopular: true },
  { slug: 'gota', name: 'Gota', zone: 'North-West', pincode: '382481', isPopular: true },
  { slug: 'thaltej', name: 'Thaltej', zone: 'West', pincode: '380054', isPopular: true },
  { slug: 'prahlad-nagar', name: 'Prahlad Nagar', zone: 'West', pincode: '380015', isPopular: true },
  { slug: 'sg-highway', name: 'SG Highway', zone: 'West', pincode: '380054', isPopular: true },
  { slug: 'bopal', name: 'Bopal', zone: 'West', pincode: '380058', isPopular: true },
  { slug: 'bodakdev', name: 'Bodakdev', zone: 'West', pincode: '380054', isPopular: false },
  { slug: 'paldi', name: 'Paldi', zone: 'Central', pincode: '380007', isPopular: false },
  { slug: 'ambawadi', name: 'Ambawadi', zone: 'West', pincode: '380006', isPopular: false },
  { slug: 'memnagar', name: 'Memnagar', zone: 'West', pincode: '380052', isPopular: false },
  { slug: 'science-city', name: 'Science City', zone: 'North-West', pincode: '380060', isPopular: false },
  { slug: 'naranpura', name: 'Naranpura', zone: 'West', pincode: '380013', isPopular: false },
  { slug: 'chandkheda', name: 'Chandkheda', zone: 'North', pincode: '382424', isPopular: false },
  { slug: 'maninagar', name: 'Maninagar', zone: 'South', pincode: '380008', isPopular: false },
];

const DEFAULT_FOOD_MENU = [
  { day: 'Mon', breakfast: 'Poha & Masala Chai', lunch: 'Gujarati Dal, Rotli, Bhindi, Rice', dinner: 'Khichdi, Kadhi, Aloo Sabji' },
  { day: 'Tue', breakfast: 'Thepla & Curd', lunch: 'Chana Masala, Rotli, Jeera Rice', dinner: 'Bhakri, Sev Tameta, Buttermilk' },
  { day: 'Wed', breakfast: 'Idli Sambhar', lunch: 'Rajma Chawal, Salad, Papad', dinner: 'Veg Pulao, Raita, Dal Fry' },
  { day: 'Thu', breakfast: 'Upma & Chai', lunch: 'Tuvar Dal, Rotli, Paneer Bhurji', dinner: 'Dal Tadka, Jeera Rice, Sabji' },
  { day: 'Fri', breakfast: 'Aloo Paratha', lunch: 'Mix Veg, Puri, Rice', dinner: 'Punjabi Paneer, Rotli' },
  { day: 'Sat', breakfast: 'Khaman Dhokla', lunch: 'Gujarati Thali Special', dinner: 'Pav Bhaji Night' },
  { day: 'Sun', breakfast: 'Chole Bhature', lunch: 'Special Sweet Thali', dinner: 'Light Khichdi & Soup' },
];

/**
 * Curated Ahmedabad catalog fallback so the SPA previews instantaneously on Vercel / local dev
 * even before a live PostgreSQL instance is wired to VITE_API_BASE_URL.
 */
export const CATALOG_FALLBACK_PGS: PgCardDto[] = [
  {
    id: 'pg-urban-stay',
    slug: 'urban-stay-pg-navrangpura',
    name: 'Urban Stay PG',
    city: 'Ahmedabad',
    localityName: 'Navrangpura',
    localitySlug: 'navrangpura',
    genderPolicy: 'co_living',
    categoryTags: ['co_living', 'luxury'],
    badge: 'premium',
    startingRentPaise: 1_250_000,
    availableBedsCount: 5,
    ratingAvg: '4.7',
    reviewCount: 48,
    isFeatured: true,
    coverImageUrl: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=800&q=80',
    description: 'Thoughtfully designed co-living residence in the heart of Navrangpura, walking distance from CEPT, Gujarat University, and HL College. High-speed fiber WiFi, homestyle Gujarati/North-Indian meals, and biometric security.',
    addressLine: 'Near HL College Road, Off CG Road, Navrangpura',
    pincode: '380009',
    amenities: [
      { slug: 'wifi', label: 'WiFi', iconName: 'wifi' },
      { slug: 'food', label: 'Food', iconName: 'utensils' },
      { slug: 'ac', label: 'AC', iconName: 'air-vent' },
      { slug: 'laundry', label: 'Laundry', iconName: 'washing-machine' },
      { slug: 'cctv', label: 'CCTV', iconName: 'cctv' },
      { slug: 'housekeeping', label: 'Housekeeping', iconName: 'sparkles' },
    ],
    houseRules: ['No smoking indoors', 'Quiet hours 11:00 PM – 6:30 AM', 'Biometric entry after 10:30 PM', 'Guests allowed in lounge till 8 PM'],
    nearbyLandmarks: [
      { name: 'HL College of Commerce', category: 'college', distanceKm: 0.4 },
      { name: 'CEPT University', category: 'college', distanceKm: 0.9 },
      { name: 'Navrangpura Metro', category: 'metro', distanceKm: 1.1 },
    ],
    foodMenu: DEFAULT_FOOD_MENU,
    rooms: [
      {
        id: 'rm-us-single',
        name: 'Deluxe Single AC',
        sharingType: 'single',
        monthlyRentPaise: 1_850_000,
        securityDepositPaise: 1_850_000,
        acIncluded: true,
        foodIncluded: true,
        beds: [
          { id: 'b-us-101a', roomNumber: '101', bedCode: 'A', status: 'available' },
          { id: 'b-us-102a', roomNumber: '102', bedCode: 'A', status: 'occupied' },
        ],
      },
      {
        id: 'rm-us-double',
        name: 'Twin Sharing AC',
        sharingType: 'double',
        monthlyRentPaise: 1_250_000,
        securityDepositPaise: 1_250_000,
        acIncluded: true,
        foodIncluded: true,
        beds: [
          { id: 'b-us-201a', roomNumber: '201', bedCode: 'A', status: 'available' },
          { id: 'b-us-201b', roomNumber: '201', bedCode: 'B', status: 'available' },
          { id: 'b-us-202a', roomNumber: '202', bedCode: 'A', status: 'reserved' },
          { id: 'b-us-202b', roomNumber: '202', bedCode: 'B', status: 'occupied' },
        ],
      },
    ],
  },
  {
    id: 'pg-sunrise-boys',
    slug: 'sunrise-boys-pg-thaltej',
    name: 'Sunrise Boys PG',
    city: 'Ahmedabad',
    localityName: 'Thaltej',
    localitySlug: 'thaltej',
    genderPolicy: 'boys',
    categoryTags: ['boys'],
    badge: 'popular',
    startingRentPaise: 1_000_000,
    availableBedsCount: 7,
    ratingAvg: '4.5',
    reviewCount: 34,
    isFeatured: true,
    coverImageUrl: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80',
    description: 'Bright, airy boys PG near Thaltej Metro and SG Highway IT offices. Spacious twin and triple rooms with home-cooked meals, laundry machines, and bike parking.',
    addressLine: 'Near Thaltej Cross Road, SG Highway Service Lane',
    pincode: '380054',
    amenities: [
      { slug: 'wifi', label: 'WiFi', iconName: 'wifi' },
      { slug: 'food', label: 'Food', iconName: 'utensils' },
      { slug: 'laundry', label: 'Laundry', iconName: 'washing-machine' },
      { slug: 'cctv', label: 'CCTV', iconName: 'cctv' },
      { slug: 'parking', label: 'Parking', iconName: 'car' },
    ],
    houseRules: ['Gate closes 11:30 PM (late pass available)', 'No alcohol on premises', 'Keep dining area clean'],
    nearbyLandmarks: [
      { name: 'Thaltej Metro Station', category: 'metro', distanceKm: 0.6 },
      { name: 'Mondeal Heights IT Park', category: 'it_park', distanceKm: 1.4 },
    ],
    foodMenu: DEFAULT_FOOD_MENU,
    rooms: [
      {
        id: 'rm-sb-double',
        name: 'Standard Twin',
        sharingType: 'double',
        monthlyRentPaise: 1_000_000,
        securityDepositPaise: 1_000_000,
        acIncluded: false,
        foodIncluded: true,
        beds: [
          { id: 'b-sb-101a', roomNumber: '101', bedCode: 'A', status: 'available' },
          { id: 'b-sb-101b', roomNumber: '101', bedCode: 'B', status: 'available' },
        ],
      },
      {
        id: 'rm-sb-triple',
        name: 'Value Triple',
        sharingType: 'triple',
        monthlyRentPaise: 780_000,
        securityDepositPaise: 780_000,
        acIncluded: false,
        foodIncluded: true,
        beds: [
          { id: 'b-sb-201a', roomNumber: '201', bedCode: 'A', status: 'available' },
          { id: 'b-sb-201b', roomNumber: '201', bedCode: 'B', status: 'occupied' },
        ],
      },
    ],
  },
  {
    id: 'pg-aashiana-girls',
    slug: 'aashiana-girls-pg-vastrapur',
    name: 'Aashiana Girls Residency',
    city: 'Ahmedabad',
    localityName: 'Vastrapur',
    localitySlug: 'vastrapur',
    genderPolicy: 'girls',
    categoryTags: ['girls', 'luxury'],
    badge: 'premium',
    startingRentPaise: 1_150_000,
    availableBedsCount: 6,
    ratingAvg: '4.8',
    reviewCount: 62,
    isFeatured: true,
    coverImageUrl: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80',
    description: 'Safe, female-managed residency steps from Vastrapur Lake and IIM-A. 24×7 CCTV, biometric gate, hygienic sattvik meals, and quiet study zones.',
    addressLine: 'Opposite Vastrapur Lake East Gate, Vastrapur',
    pincode: '380015',
    amenities: [
      { slug: 'wifi', label: 'WiFi', iconName: 'wifi' },
      { slug: 'food', label: 'Food', iconName: 'utensils' },
      { slug: 'ac', label: 'AC', iconName: 'air-vent' },
      { slug: 'cctv', label: 'CCTV', iconName: 'cctv' },
      { slug: 'housekeeping', label: 'Housekeeping', iconName: 'sparkles' },
    ],
    houseRules: ['Female residents & visitors only', 'Biometric check-in mandatory', '10:30 PM gate timing'],
    nearbyLandmarks: [
      { name: 'IIM Ahmedabad', category: 'college', distanceKm: 0.8 },
      { name: 'Vastrapur Lake', category: 'market', distanceKm: 0.2 },
    ],
    foodMenu: DEFAULT_FOOD_MENU,
    rooms: [
      {
        id: 'rm-ag-double',
        name: 'Double Sharing AC',
        sharingType: 'double',
        monthlyRentPaise: 1_150_000,
        securityDepositPaise: 1_150_000,
        acIncluded: true,
        foodIncluded: true,
        beds: [{ id: 'b-ag-101a', roomNumber: '101', bedCode: 'A', status: 'available' }],
      },
    ],
  },
  {
    id: 'pg-harmony-girls',
    slug: 'harmony-girls-pg-satellite',
    name: 'Harmony Girls PG',
    city: 'Ahmedabad',
    localityName: 'Satellite',
    localitySlug: 'satellite',
    genderPolicy: 'girls',
    categoryTags: ['girls'],
    badge: 'popular',
    startingRentPaise: 750_000,
    availableBedsCount: 7,
    ratingAvg: '4.6',
    reviewCount: 29,
    isFeatured: true,
    coverImageUrl: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80',
    description: 'Warm, homely PG in Satellite ideal for working women and college students. Close to BRTS corridor, ISRO, and Star Bazaar.',
    addressLine: 'Near Jodhpur Cross Road, Satellite',
    pincode: '380015',
    amenities: [
      { slug: 'wifi', label: 'WiFi', iconName: 'wifi' },
      { slug: 'food', label: 'Food', iconName: 'utensils' },
      { slug: 'ac', label: 'AC', iconName: 'air-vent' },
      { slug: 'laundry', label: 'Laundry', iconName: 'washing-machine' },
    ],
    houseRules: ['No smoking or alcohol', 'Inform warden before overnight travel'],
    nearbyLandmarks: [{ name: 'Jodhpur BRTS', category: 'bus_stop', distanceKm: 0.3 }],
    foodMenu: DEFAULT_FOOD_MENU,
    rooms: [
      {
        id: 'rm-hg-triple',
        name: 'Triple Non-AC',
        sharingType: 'triple',
        monthlyRentPaise: 750_000,
        securityDepositPaise: 750_000,
        acIncluded: false,
        foodIncluded: true,
        beds: [{ id: 'b-hg-101a', roomNumber: '101', bedCode: 'A', status: 'available' }],
      },
    ],
  },
  {
    id: 'pg-campus-hub',
    slug: 'campus-hub-boys-pg-gota',
    name: 'Campus Hub Boys PG',
    city: 'Ahmedabad',
    localityName: 'Gota',
    localitySlug: 'gota',
    genderPolicy: 'boys',
    categoryTags: ['boys', 'short_stay'],
    badge: 'new',
    startingRentPaise: 550_000,
    availableBedsCount: 7,
    ratingAvg: '4.4',
    reviewCount: 19,
    isFeatured: true,
    coverImageUrl: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80',
    description: 'Budget-friendly boys PG in Gota with easy access to Nirma University and SG Highway. Monthly and short-stay exam plans available.',
    addressLine: 'Near Gota Cross Road, Opposite Vandematram',
    pincode: '382481',
    amenities: [
      { slug: 'wifi', label: 'WiFi', iconName: 'wifi' },
      { slug: 'food', label: 'Food', iconName: 'utensils' },
      { slug: 'laundry', label: 'Laundry', iconName: 'washing-machine' },
      { slug: 'cctv', label: 'CCTV', iconName: 'cctv' },
    ],
    houseRules: ['Quiet study hours after 10 PM'],
    nearbyLandmarks: [{ name: 'Nirma University', category: 'college', distanceKm: 3.1 }],
    foodMenu: DEFAULT_FOOD_MENU,
    rooms: [
      {
        id: 'rm-ch-dorm',
        name: 'Smart Dorm (4-bed)',
        sharingType: 'dorm',
        monthlyRentPaise: 550_000,
        securityDepositPaise: 550_000,
        acIncluded: false,
        foodIncluded: true,
        beds: [{ id: 'b-ch-101a', roomNumber: '101', bedCode: 'A', status: 'available' }],
      },
    ],
  },
  {
    id: 'pg-emerald-coliving',
    slug: 'emerald-coliving-prahlad-nagar',
    name: 'Emerald Co-Living',
    city: 'Ahmedabad',
    localityName: 'Prahlad Nagar',
    localitySlug: 'prahlad-nagar',
    genderPolicy: 'co_living',
    categoryTags: ['co_living', 'luxury'],
    badge: 'premium',
    startingRentPaise: 1_450_000,
    availableBedsCount: 5,
    ratingAvg: '4.8',
    reviewCount: 41,
    isFeatured: true,
    coverImageUrl: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80',
    description: 'Upscale co-living suites tailored for young tech professionals along Prahlad Nagar Corporate Road. Gym, coworking lounge, and chef-curated menu.',
    addressLine: 'Corporate Road, Near Prahlad Nagar Garden',
    pincode: '380015',
    amenities: [
      { slug: 'wifi', label: 'WiFi', iconName: 'wifi' },
      { slug: 'food', label: 'Food', iconName: 'utensils' },
      { slug: 'ac', label: 'AC', iconName: 'air-vent' },
      { slug: 'housekeeping', label: 'Housekeeping', iconName: 'sparkles' },
      { slug: 'gym', label: 'Gym', iconName: 'dumbbell' },
    ],
    houseRules: ['No smoking in rooms', 'Co-working lounge open 24×7'],
    nearbyLandmarks: [{ name: 'Pinnacle Business Park', category: 'it_park', distanceKm: 0.5 }],
    foodMenu: DEFAULT_FOOD_MENU,
    rooms: [
      {
        id: 'rm-ec-single',
        name: 'Executive Single AC',
        sharingType: 'single',
        monthlyRentPaise: 2_100_000,
        securityDepositPaise: 2_100_000,
        acIncluded: true,
        foodIncluded: true,
        beds: [{ id: 'b-ec-101a', roomNumber: '101', bedCode: 'A', status: 'available' }],
      },
    ],
  },
];

export const HERO_BACKDROP_URL =
  'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1400&q=80';

export const PG_BUILDING_URL =
  'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=600&q=80';
