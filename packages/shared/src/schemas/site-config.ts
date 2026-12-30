import { z } from 'zod';

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Must be a valid 6-digit hex color (e.g. #0F6B3E)');

const safeHrefSchema = z
  .string()
  .trim()
  .max(240)
  .refine(
    (v) => v === '' || v.startsWith('/') || v.startsWith('https://') || v.startsWith('http://'),
    'Links must start with /, https://, or http://',
  );

export const siteStatItemSchema = z.object({
  value: z.string().trim().min(1).max(20),
  label: z.string().trim().min(1).max(40),
});

export const siteConfigSchema = z.object({
  brand: z.object({
    primaryWord: z.string().trim().min(1).max(20),
    secondaryWord: z.string().trim().max(20),
    tagline: z.string().trim().min(1).max(100),
    primaryColor: hexColorSchema,
    accentColor: hexColorSchema,
    footerBgColor: hexColorSchema,
    copyrightText: z.string().trim().min(1).max(140),
  }),
  hero: z.object({
    badge: z.string().trim().min(1).max(60),
    headlinePrefix: z.string().trim().min(1).max(60),
    headlineHighlight: z.string().trim().min(1).max(30),
    headlineSuffix: z.string().trim().max(60),
    bullets: z.array(z.string().trim().min(1).max(60)).min(1).max(5),
    mascotGreeting: z.string().trim().min(1).max(40),
    mascotSubtext: z.string().trim().min(1).max(50),
    backdropUrl: safeHrefSchema,
  }),
  search: z.object({
    locationLabel: z.string().trim().min(1).max(40),
    allAreasLabel: z.string().trim().min(1).max(30),
    ctaLabel: z.string().trim().min(1).max(40),
    popularLabel: z.string().trim().min(1).max(40),
    popularSlugs: z.array(z.string().trim().regex(/^[a-z0-9-]+$/)).min(1).max(12),
  }),
  stats: z.array(siteStatItemSchema).length(4),
  sections: z.object({
    categoriesTitle: z.string().trim().min(1).max(60),
    featuredTitle: z.string().trim().min(1).max(60),
    amenitiesTitle: z.string().trim().min(1).max(60),
    whyTitle: z.string().trim().min(1).max(80),
    whyPoints: z.array(z.string().trim().min(1).max(80)).min(2).max(8),
  }),
  promos: z.object({
    appTitle: z.string().trim().min(1).max(60),
    appDescription: z.string().trim().min(1).max(140),
    appCtaLabel: z.string().trim().min(1).max(40),
    ownerTitle: z.string().trim().min(1).max(60),
    ownerDescription: z.string().trim().min(1).max(140),
    ownerCtaLabel: z.string().trim().min(1).max(40),
    ownerImageUrl: safeHrefSchema,
  }),
  assistanceBanner: z.object({
    titleLine1: z.string().trim().min(1).max(60),
    titleLine2: z.string().trim().min(1).max(60),
    ctaLabel: z.string().trim().min(1).max(50),
    ctaHref: safeHrefSchema,
  }),
  footer: z.object({
    cityNotice: z.string().trim().min(1).max(80),
    col1Boys: z.string().trim().min(1).max(30),
    col1Girls: z.string().trim().min(1).max(30),
    col1Unisex: z.string().trim().min(1).max(30),
    col2Assist: z.string().trim().min(1).max(30),
    col2Owner: z.string().trim().min(1).max(30),
    col2Admin: z.string().trim().min(1).max(30),
  }),
});

export type SiteConfig = z.infer<typeof siteConfigSchema>;

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  brand: {
    primaryWord: 'ORO',
    secondaryWord: 'HOME',
    tagline: 'Your Home. Our Responsibility.',
    primaryColor: '#0F6B3E',
    accentColor: '#15803D',
    footerBgColor: '#0A4D2B',
    copyrightText: '© 2026 ORO HOME. All rights reserved. · Zero Brokerage PG Platform — Ahmedabad',
  },
  hero: {
    badge: 'Welcome to ORO HOME',
    headlinePrefix: 'Find Your Perfect',
    headlineHighlight: 'PG',
    headlineSuffix: 'in Minutes',
    bullets: ['Verified PGs', 'No Brokerage', 'Free Assistance'],
    mascotGreeting: "Hi! I'm ORU",
    mascotSubtext: 'Your PG Buddy 👋',
    backdropUrl:
      'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1400&q=80',
  },
  search: {
    locationLabel: 'Location · Ahmedabad',
    allAreasLabel: 'All Areas',
    ctaLabel: 'Search PGs',
    popularLabel: 'Popular Searches:',
    popularSlugs: [
      'navrangpura',
      'vastrapur',
      'satellite',
      'gota',
      'thaltej',
      'prahlad-nagar',
      'sg-highway',
      'bopal',
    ],
  },
  stats: [
    { value: '1000+', label: 'Verified PGs' },
    { value: '20K+', label: 'Students Helped' },
    { value: '50+', label: 'Locations' },
    { value: '4.6/5', label: 'Avg. Rating' },
  ],
  sections: {
    categoriesTitle: 'Find PG by Category',
    featuredTitle: 'Featured PGs in Ahmedabad',
    amenitiesTitle: 'Top Amenities',
    whyTitle: 'Why Choose ORO HOME?',
    whyPoints: [
      '100% Verified PGs',
      'Free Personal Assistance',
      'Best Price Guarantee',
      'Easy Booking & Secure Payments',
      'No Brokerage – Ever',
      '24×7 Customer Support',
    ],
  },
  promos: {
    appTitle: 'Download Our App',
    appDescription: 'Book, Pay & Manage PGs on the go. Coming soon on Android & iOS.',
    appCtaLabel: 'Download Now',
    ownerTitle: 'List Your PG',
    ownerDescription: 'Reach thousands of students & professionals in Ahmedabad every day.',
    ownerCtaLabel: 'List Your PG Now',
    ownerImageUrl:
      'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=600&q=80',
  },
  assistanceBanner: {
    titleLine1: "Can't Find the Right PG?",
    titleLine2: 'Let ORU Find One For You!',
    ctaLabel: 'Request Free Assistance',
    ctaHref: '/assistance',
  },
  footer: {
    cityNotice: 'Exclusively in Ahmedabad, Gujarat',
    col1Boys: 'PG for Boys',
    col1Girls: 'PG for Girls',
    col1Unisex: 'Unisex PG',
    col2Assist: 'Free Assistance',
    col2Owner: 'List Your PG',
    col2Admin: 'Admin Portal',
  },
};

export function formatGenderLabel(policy: string): string {
  if (policy === 'boys') return 'Boys';
  if (policy === 'girls') return 'Girls';
  if (policy === 'co_living' || policy === 'unisex') return 'Unisex';
  return policy;
}
