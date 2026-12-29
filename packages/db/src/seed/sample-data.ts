import type { GenderPolicy, PgBadge, PgCategoryTag, SharingType, VerificationStatus } from '@oro/shared';
import type { FoodMenuDay, NearbyLandmark } from '../schema/catalog.ts';

export interface SeedPgRoomSpec {
  name: string;
  sharingType: SharingType;
  monthlyRentPaise: number;
  securityDepositPaise: number;
  acIncluded: boolean;
  foodIncluded: boolean;
  bedCount: number;
  occupiedCount: number;
}

export interface SeedPgSpec {
  slug: string;
  name: string;
  localitySlug: string;
  ownerEmail: string;
  addressLine: string;
  pincode: string;
  genderPolicy: GenderPolicy;
  categoryTags: PgCategoryTag[];
  badge: PgBadge;
  description: string;
  verificationStatus: VerificationStatus;
  isFeatured: boolean;
  featuredRank: number;
  ratingAvg: string;
  reviewCount: number;
  amenitySlugs: string[];
  coverImageUrl: string;
  foodMenu: FoodMenuDay[];
  houseRules: string[];
  nearbyLandmarks: NearbyLandmark[];
  rooms: SeedPgRoomSpec[];
}

const GUJARATI_WEEK_MENU: FoodMenuDay[] = [
  { day: 'Mon', breakfast: 'Poha & Masala Chai', lunch: 'Gujarati Dal, Rotli, Bhindi, Rice', dinner: 'Khichdi, Kadhi, Aloo Sabji' },
  { day: 'Tue', breakfast: 'Thepla & Curd', lunch: 'Chana Masala, Rotli, Jeera Rice', dinner: 'Bhakri, Sev Tameta, Buttermilk' },
  { day: 'Wed', breakfast: 'Idli Sambhar', lunch: 'Rajma Chawal, Salad, Papad', dinner: 'Veg Pulao, Raita, Dal Fry' },
  { day: 'Thu', breakfast: 'Upma & Chai', lunch: 'Tuvar Dal, Rotli, Paneer Bhurji', dinner: 'Dal Tadka, Jeera Rice, Sabji' },
  { day: 'Fri', breakfast: 'Aloo Paratha', lunch: 'Undhiyu / Mix Veg, Puri, Rice', dinner: 'Punjabi Paneer, Naan/Rotli' },
  { day: 'Sat', breakfast: 'Khaman Dhokla', lunch: 'Gujarati Thali Special', dinner: 'Pav Bhaji / Dosa Night' },
  { day: 'Sun', breakfast: 'Chole Bhature', lunch: 'Special Sweet Thali', dinner: 'Light Khichdi & Soup' },
];

export const SEED_USERS = [
  { fullName: 'Jay Modi (Super Admin)', email: 'admin@orohome.in', phone: '+919825000001', role: 'super_admin' as const },
  { fullName: 'Neha Shah (Ops Admin)', email: 'ops@orohome.in', phone: '+919825000002', role: 'admin' as const },
  { fullName: 'Rajesh Patel', email: 'owner1@orohome.in', phone: '+919825000011', role: 'owner' as const, businessName: 'Patel Urban Living LLP' },
  { fullName: 'Meena Desai', email: 'owner2@orohome.in', phone: '+919825000012', role: 'owner' as const, businessName: 'Shreeji Stays Ahmedabad' },
  { fullName: 'Ramesh Solanki', email: 'caretaker1@orohome.in', phone: '+919825000021', role: 'caretaker' as const },
  { fullName: 'Aarav Mehta', email: 'student1@orohome.in', phone: '+919825000031', role: 'user' as const },
  { fullName: 'Diya Joshi', email: 'student2@orohome.in', phone: '+919825000032', role: 'user' as const },
];

export const SEED_PGS: SeedPgSpec[] = [
  {
    slug: 'urban-stay-pg-navrangpura',
    name: 'Urban Stay PG',
    localitySlug: 'navrangpura',
    ownerEmail: 'owner1@orohome.in',
    addressLine: 'Near HL College Road, Off CG Road, Navrangpura',
    pincode: '380009',
    genderPolicy: 'co_living',
    categoryTags: ['co_living', 'luxury'],
    badge: 'premium',
    description: 'Thoughtfully designed co-living residence in the heart of Navrangpura, walking distance from CEPT, Gujarat University, and HL College. High-speed fiber WiFi, homestyle Gujarati/North-Indian meals, and biometric security.',
    verificationStatus: 'verified',
    isFeatured: true,
    featuredRank: 1,
    ratingAvg: '4.70',
    reviewCount: 48,
    amenitySlugs: ['wifi', 'food', 'ac', 'laundry', 'cctv', 'housekeeping', 'biometric', 'study-table'],
    coverImageUrl: '/assets/pg-urban-stay.webp',
    foodMenu: GUJARATI_WEEK_MENU,
    houseRules: ['No smoking indoors', 'Quiet hours 11:00 PM – 6:30 AM', 'Biometric entry after 10:30 PM', 'Guests allowed in common lounge till 8 PM'],
    nearbyLandmarks: [
      { name: 'HL College of Commerce', category: 'college', distanceKm: 0.4 },
      { name: 'CEPT University', category: 'college', distanceKm: 0.9 },
      { name: 'Navrangpura Metro', category: 'metro', distanceKm: 1.1 },
    ],
    rooms: [
      { name: 'Deluxe Single AC', sharingType: 'single', monthlyRentPaise: 1_850_000, securityDepositPaise: 1_850_000, acIncluded: true, foodIncluded: true, bedCount: 4, occupiedCount: 2 },
      { name: 'Twin Sharing AC', sharingType: 'double', monthlyRentPaise: 1_250_000, securityDepositPaise: 1_250_000, acIncluded: true, foodIncluded: true, bedCount: 6, occupiedCount: 3 },
    ],
  },
  {
    slug: 'sunrise-boys-pg-thaltej',
    name: 'Sunrise Boys PG',
    localitySlug: 'thaltej',
    ownerEmail: 'owner1@orohome.in',
    addressLine: 'Near Thaltej Cross Road, SG Highway Service Lane',
    pincode: '380054',
    genderPolicy: 'boys',
    categoryTags: ['boys'],
    badge: 'popular',
    description: 'Bright, airy boys PG near Thaltej Metro and SG Highway IT offices. Spacious twin and triple rooms with home-cooked meals, laundry machines, and dedicated bike parking.',
    verificationStatus: 'verified',
    isFeatured: true,
    featuredRank: 2,
    ratingAvg: '4.50',
    reviewCount: 34,
    amenitySlugs: ['wifi', 'food', 'laundry', 'cctv', 'housekeeping', 'parking', 'ro-water'],
    coverImageUrl: '/assets/pg-sunrise-boys.webp',
    foodMenu: GUJARATI_WEEK_MENU,
    houseRules: ['Gate closes 11:30 PM (late pass available)', 'No alcohol on premises', 'Keep dining area clean'],
    nearbyLandmarks: [
      { name: 'Thaltej Metro Station', category: 'metro', distanceKm: 0.6 },
      { name: 'Mondeal Heights IT Park', category: 'it_park', distanceKm: 1.4 },
    ],
    rooms: [
      { name: 'Standard Twin', sharingType: 'double', monthlyRentPaise: 1_000_000, securityDepositPaise: 1_000_000, acIncluded: false, foodIncluded: true, bedCount: 6, occupiedCount: 2 },
      { name: 'Value Triple', sharingType: 'triple', monthlyRentPaise: 780_000, securityDepositPaise: 780_000, acIncluded: false, foodIncluded: true, bedCount: 6, occupiedCount: 3 },
    ],
  },
  {
    slug: 'aashiana-girls-pg-vastrapur',
    name: 'Aashiana Girls Residency',
    localitySlug: 'vastrapur',
    ownerEmail: 'owner2@orohome.in',
    addressLine: 'Opposite Vastrapur Lake East Gate, Vastrapur',
    pincode: '380015',
    genderPolicy: 'girls',
    categoryTags: ['girls', 'luxury'],
    badge: 'premium',
    description: 'Safe, female-managed residency steps from Vastrapur Lake and IIM-A. 24×7 CCTV, biometric gate, hygienic sattvik meals, and quiet study zones.',
    verificationStatus: 'verified',
    isFeatured: true,
    featuredRank: 3,
    ratingAvg: '4.80',
    reviewCount: 62,
    amenitySlugs: ['wifi', 'food', 'ac', 'laundry', 'cctv', 'housekeeping', 'biometric', 'ro-water'],
    coverImageUrl: '/assets/pg-aashiana-girls.webp',
    foodMenu: GUJARATI_WEEK_MENU,
    houseRules: ['Female residents & visitors only', 'Biometric check-in mandatory', '10:30 PM gate timing'],
    nearbyLandmarks: [
      { name: 'IIM Ahmedabad', category: 'college', distanceKm: 0.8 },
      { name: 'Vastrapur Lake', category: 'market', distanceKm: 0.2 },
    ],
    rooms: [
      { name: 'Single Suite AC', sharingType: 'single', monthlyRentPaise: 1_650_000, securityDepositPaise: 1_650_000, acIncluded: true, foodIncluded: true, bedCount: 3, occupiedCount: 1 },
      { name: 'Double Sharing AC', sharingType: 'double', monthlyRentPaise: 1_150_000, securityDepositPaise: 1_150_000, acIncluded: true, foodIncluded: true, bedCount: 6, occupiedCount: 2 },
    ],
  },
  {
    slug: 'harmony-girls-pg-satellite',
    name: 'Harmony Girls PG',
    localitySlug: 'satellite',
    ownerEmail: 'owner2@orohome.in',
    addressLine: 'Near Jodhpur Cross Road, Satellite',
    pincode: '380015',
    genderPolicy: 'girls',
    categoryTags: ['girls'],
    badge: 'popular',
    description: 'Warm, homely PG in Satellite ideal for working women and college students. Close to BRTS corridor, ISRO, and Star Bazaar.',
    verificationStatus: 'verified',
    isFeatured: true,
    featuredRank: 4,
    ratingAvg: '4.60',
    reviewCount: 29,
    amenitySlugs: ['wifi', 'food', 'ac', 'laundry', 'cctv', 'power-backup'],
    coverImageUrl: '/assets/pg-harmony-girls.webp',
    foodMenu: GUJARATI_WEEK_MENU,
    houseRules: ['No smoking or alcohol', 'Inform warden before overnight travel'],
    nearbyLandmarks: [
      { name: 'Jodhpur BRTS', category: 'bus_stop', distanceKm: 0.3 },
      { name: 'ISRO Space Applications Centre', category: 'it_park', distanceKm: 1.5 },
    ],
    rooms: [
      { name: 'Twin AC Room', sharingType: 'double', monthlyRentPaise: 1_050_000, securityDepositPaise: 1_050_000, acIncluded: true, foodIncluded: true, bedCount: 4, occupiedCount: 1 },
      { name: 'Triple Non-AC', sharingType: 'triple', monthlyRentPaise: 750_000, securityDepositPaise: 750_000, acIncluded: false, foodIncluded: true, bedCount: 6, occupiedCount: 2 },
    ],
  },
  {
    slug: 'campus-hub-boys-pg-gota',
    name: 'Campus Hub Boys PG',
    localitySlug: 'gota',
    ownerEmail: 'owner1@orohome.in',
    addressLine: 'Near Gota Cross Road, Opposite Vandematram',
    pincode: '382481',
    genderPolicy: 'boys',
    categoryTags: ['boys', 'short_stay'],
    badge: 'new',
    description: 'Budget-friendly boys PG in Gota with easy access to Nirma University and SG Highway. Monthly & short-stay exam plans available.',
    verificationStatus: 'verified',
    isFeatured: true,
    featuredRank: 5,
    ratingAvg: '4.35',
    reviewCount: 19,
    amenitySlugs: ['wifi', 'food', 'laundry', 'cctv', 'parking', 'study-table'],
    coverImageUrl: '/assets/pg-campus-hub.webp',
    foodMenu: GUJARATI_WEEK_MENU,
    houseRules: ['Quiet study hours after 10 PM', 'Keep rooms tidy'],
    nearbyLandmarks: [
      { name: 'Nirma University', category: 'college', distanceKm: 3.1 },
      { name: 'Gota Cross Road BRTS', category: 'bus_stop', distanceKm: 0.4 },
    ],
    rooms: [
      { name: 'Triple Sharing', sharingType: 'triple', monthlyRentPaise: 680_000, securityDepositPaise: 680_000, acIncluded: false, foodIncluded: true, bedCount: 6, occupiedCount: 2 },
      { name: 'Smart Dorm (4-bed)', sharingType: 'dorm', monthlyRentPaise: 550_000, securityDepositPaise: 550_000, acIncluded: false, foodIncluded: true, bedCount: 4, occupiedCount: 1 },
    ],
  },
  {
    slug: 'emerald-coliving-prahlad-nagar',
    name: 'Emerald Co-Living',
    localitySlug: 'prahlad-nagar',
    ownerEmail: 'owner2@orohome.in',
    addressLine: 'Corporate Road, Near Prahlad Nagar Garden',
    pincode: '380015',
    genderPolicy: 'co_living',
    categoryTags: ['co_living', 'luxury'],
    badge: 'premium',
    description: 'Upscale co-living suites tailored for young tech professionals along Prahlad Nagar Corporate Road. Gym, coworking lounge, and chef-curated menu.',
    verificationStatus: 'verified',
    isFeatured: true,
    featuredRank: 6,
    ratingAvg: '4.75',
    reviewCount: 41,
    amenitySlugs: ['wifi', 'food', 'ac', 'laundry', 'cctv', 'housekeeping', 'gym', 'power-backup'],
    coverImageUrl: '/assets/pg-emerald-coliving.webp',
    foodMenu: GUJARATI_WEEK_MENU,
    houseRules: ['No smoking in rooms', 'Co-working lounge open 24×7'],
    nearbyLandmarks: [
      { name: 'Prahlad Nagar Garden', category: 'market', distanceKm: 0.3 },
      { name: 'Pinnacle Business Park', category: 'it_park', distanceKm: 0.5 },
    ],
    rooms: [
      { name: 'Executive Single AC', sharingType: 'single', monthlyRentPaise: 2_100_000, securityDepositPaise: 2_100_000, acIncluded: true, foodIncluded: true, bedCount: 4, occupiedCount: 2 },
      { name: 'Studio Twin AC', sharingType: 'double', monthlyRentPaise: 1_450_000, securityDepositPaise: 1_450_000, acIncluded: true, foodIncluded: true, bedCount: 4, occupiedCount: 1 },
    ],
  },
  {
    slug: 'skyline-boys-sg-highway',
    name: 'Skyline Residency Boys',
    localitySlug: 'sg-highway',
    ownerEmail: 'owner1@orohome.in',
    addressLine: 'Behind Rajpath Club, SG Highway',
    pincode: '380054',
    genderPolicy: 'boys',
    categoryTags: ['boys'],
    badge: 'popular',
    description: 'High-rise modern PG right behind Rajpath Club on SG Highway. Zero brokerage, instant check-in, and power backup.',
    verificationStatus: 'verified',
    isFeatured: false,
    featuredRank: 20,
    ratingAvg: '4.40',
    reviewCount: 23,
    amenitySlugs: ['wifi', 'food', 'ac', 'cctv', 'power-backup', 'parking'],
    coverImageUrl: '/assets/pg-skyline.webp',
    foodMenu: GUJARATI_WEEK_MENU,
    houseRules: ['ID proof mandatory at check-in', 'No pets'],
    nearbyLandmarks: [{ name: 'Rajpath Club', category: 'market', distanceKm: 0.4 }],
    rooms: [
      { name: 'Twin AC', sharingType: 'double', monthlyRentPaise: 1_100_000, securityDepositPaise: 1_100_000, acIncluded: true, foodIncluded: true, bedCount: 4, occupiedCount: 1 },
    ],
  },
  {
    slug: 'greenleaf-coliving-bopal',
    name: 'Greenleaf Co-Living',
    localitySlug: 'bopal',
    ownerEmail: 'owner2@orohome.in',
    addressLine: 'Near Vakil Saheb Bridge, South Bopal',
    pincode: '380058',
    genderPolicy: 'co_living',
    categoryTags: ['co_living', 'short_stay'],
    badge: 'new',
    description: 'Peaceful gated community PG in Bopal with green views, strong broadband, and flexible stay durations.',
    verificationStatus: 'verified',
    isFeatured: false,
    featuredRank: 25,
    ratingAvg: '4.45',
    reviewCount: 15,
    amenitySlugs: ['wifi', 'food', 'ac', 'laundry', 'housekeeping', 'parking'],
    coverImageUrl: '/assets/pg-greenleaf.webp',
    foodMenu: GUJARATI_WEEK_MENU,
    houseRules: ['Respect common kitchen timings', 'No loud music after 10:30 PM'],
    nearbyLandmarks: [{ name: 'Bopal Approach BRTS', category: 'bus_stop', distanceKm: 0.5 }],
    rooms: [
      { name: 'Single Non-AC', sharingType: 'single', monthlyRentPaise: 1_200_000, securityDepositPaise: 1_200_000, acIncluded: false, foodIncluded: true, bedCount: 3, occupiedCount: 1 },
      { name: 'Double AC', sharingType: 'double', monthlyRentPaise: 950_000, securityDepositPaise: 950_000, acIncluded: true, foodIncluded: true, bedCount: 4, occupiedCount: 2 },
    ],
  },
  {
    slug: 'bodakdev-luxe-suites',
    name: 'Bodakdev Luxe Suites',
    localitySlug: 'bodakdev',
    ownerEmail: 'owner1@orohome.in',
    addressLine: 'Judges Bungalow Road, Bodakdev',
    pincode: '380054',
    genderPolicy: 'co_living',
    categoryTags: ['luxury', 'co_living'],
    badge: 'premium',
    description: 'Pending admin verification — boutique luxury PG in Bodakdev with ensuite balconies and gym.',
    verificationStatus: 'pending',
    isFeatured: false,
    featuredRank: 90,
    ratingAvg: '0.00',
    reviewCount: 0,
    amenitySlugs: ['wifi', 'food', 'ac', 'laundry', 'cctv', 'housekeeping', 'gym'],
    coverImageUrl: '/assets/pg-urban-stay.webp',
    foodMenu: GUJARATI_WEEK_MENU,
    houseRules: ['Awaiting final verification'],
    nearbyLandmarks: [{ name: 'Alpha One Mall', category: 'market', distanceKm: 1.0 }],
    rooms: [
      { name: 'Luxury Single', sharingType: 'single', monthlyRentPaise: 2_300_000, securityDepositPaise: 2_300_000, acIncluded: true, foodIncluded: true, bedCount: 2, occupiedCount: 0 },
    ],
  },
];
