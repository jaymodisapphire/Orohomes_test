import {
  AirVent,
  Car,
  Cctv,
  Dumbbell,
  Fingerprint,
  LampDesk,
  Sparkles,
  Utensils,
  WashingMachine,
  Wifi,
  Zap,
  Droplets,
} from 'lucide-react';
import { cn } from '@/lib/cn';

const ICON_MAP = {
  wifi: Wifi,
  utensils: Utensils,
  'air-vent': AirVent,
  'washing-machine': WashingMachine,
  cctv: Cctv,
  sparkles: Sparkles,
  zap: Zap,
  car: Car,
  dumbbell: Dumbbell,
  droplets: Droplets,
  fingerprint: Fingerprint,
  'lamp-desk': LampDesk,
};

export function AmenityIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICON_MAP[name as keyof typeof ICON_MAP] ?? Sparkles;
  return <Icon className={cn('h-4 w-4', className)} aria-hidden="true" />;
}
