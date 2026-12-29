import { formatINR } from '@oro/shared';
import { Heart, MapPin, Star } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { AmenityIcon } from '@/components/shared/AmenityIcon';
import { useWishlist } from '@/features/discovery/use-catalog';
import { cn } from '@/lib/cn';
import type { PgCardDto } from '@/lib/mock-catalog';

const BADGE_STYLE = {
  premium: 'bg-[#0F6B3E] text-white',
  popular: 'bg-[#15803D] text-white',
  new: 'bg-amber-500 text-slate-950',
  none: 'hidden',
};

export function PgCard({
  pg,
  onBookVisit,
  className,
}: {
  pg: PgCardDto;
  onBookVisit?: (pg: PgCardDto) => void;
  className?: string;
}) {
  const { has, toggle } = useWishlist();
  const wishlisted = has(pg.id);
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article
      className={cn(
        'group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_12px_rgba(15,107,62,0.06)] transition duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-[0_10px_28px_rgba(15,107,62,0.12)]',
        className,
      )}
    >
      {/* Fixed 16:10 image container — ZERO CLS */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br from-emerald-900 to-emerald-700">
        <Link to={`/pg/${pg.slug}`} className="block h-full w-full">
          {!imgFailed ? (
            <img
              src={pg.coverImageUrl}
              alt={`${pg.name} in ${pg.localityName}, Ahmedabad`}
              width={800}
              height={500}
              loading="lazy"
              decoding="async"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0F6B3E] via-[#15803D] to-[#0A4729] p-4 text-center text-white">
              <span className="font-display text-sm font-bold">{pg.name}</span>
            </div>
          )}
        </Link>

        {/* Status badge */}
        {pg.badge !== 'none' && (
          <span
            className={cn(
              'absolute top-2.5 left-2.5 rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase shadow-sm',
              BADGE_STYLE[pg.badge],
            )}
          >
            {pg.badge}
          </span>
        )}

        {/* Optimistic Wishlist Heart */}
        <button
          type="button"
          onClick={() => toggle(pg.id)}
          aria-label={wishlisted ? `Remove ${pg.name} from wishlist` : `Save ${pg.name} to wishlist`}
          aria-pressed={wishlisted}
          className="absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-slate-600 shadow-sm transition active:scale-90 hover:scale-105"
        >
          <Heart
            className={cn(
              'h-4 w-4 transition',
              wishlisted ? 'fill-rose-500 text-rose-500' : 'text-slate-600',
            )}
          />
        </button>

        {/* Rating pill */}
        <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-md bg-slate-950/75 px-2 py-0.5 text-xs font-semibold text-white backdrop-blur-xs">
          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
          {Number(pg.ratingAvg).toFixed(1)}
        </span>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <div>
          <Link
            to={`/pg/${pg.slug}`}
            className="line-clamp-1 font-display text-[15px] font-bold text-slate-900 transition hover:text-[#0F6B3E]"
          >
            {pg.name}
          </Link>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0F6B3E]" />
            <span className="truncate">{pg.localityName}, Ahmedabad</span>
          </p>
        </div>

        {/* Inline top 3 amenities */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-slate-600">
          {pg.amenities.slice(0, 3).map((am) => (
            <span key={am.slug} className="inline-flex items-center gap-1">
              <AmenityIcon name={am.iconName} className="h-3.5 w-3.5 text-[#0F6B3E]" />
              {am.label}
            </span>
          ))}
        </div>

        {/* Price + Book Visit CTA */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
          <div>
            <span className="font-display text-base font-extrabold text-[#0F6B3E]">
              {formatINR(pg.startingRentPaise)}
            </span>
            <span className="text-[11px] font-medium text-slate-500"> /month</span>
          </div>

          {onBookVisit ? (
            <button
              type="button"
              onClick={() => onBookVisit(pg)}
              className="rounded-lg border border-[#0F6B3E] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F6B3E] transition hover:bg-[#0F6B3E] hover:text-white active:scale-[0.98]"
            >
              Book Visit
            </button>
          ) : (
            <Link
              to={`/pg/${pg.slug}`}
              className="rounded-lg border border-[#0F6B3E] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F6B3E] transition hover:bg-[#0F6B3E] hover:text-white"
            >
              Book Visit
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export function PgCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white">
      <div className="aspect-[16/10] w-full skeleton-shimmer" />
      <div className="space-y-2.5 p-3.5">
        <div className="h-4 w-3/4 rounded skeleton-shimmer" />
        <div className="h-3 w-1/2 rounded skeleton-shimmer" />
        <div className="flex gap-2">
          <div className="h-3 w-12 rounded skeleton-shimmer" />
          <div className="h-3 w-12 rounded skeleton-shimmer" />
          <div className="h-3 w-10 rounded skeleton-shimmer" />
        </div>
        <div className="flex items-center justify-between pt-2">
          <div className="h-5 w-20 rounded skeleton-shimmer" />
          <div className="h-7 w-20 rounded-lg skeleton-shimmer" />
        </div>
      </div>
    </div>
  );
}
