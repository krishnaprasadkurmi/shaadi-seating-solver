import React from 'react';

interface BrandLogoProps {
  light?: boolean;
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ light = false, compact = false }) => {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* Glowing Heart + Couple Silhouette Emblem */}
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F472B6]/25 via-[#783CEB]/35 to-[#D9B66F]/25 ring-1 ring-white/30 backdrop-blur-md">
        <svg viewBox="0 0 40 40" className="h-7 w-7" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="ssHeart" x1="4" y1="6" x2="36" y2="34" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FF9EC9" />
              <stop offset="0.52" stopColor="#EC4899" />
              <stop offset="1" stopColor="#783CEB" />
            </linearGradient>
          </defs>
          <path
            d="M20 34.5s-12.5-7.6-15-15.4C3.2 13.4 6.8 8 12.6 8c3.2 0 5.8 1.8 7.4 4.2C21.6 9.8 24.2 8 27.4 8 33.2 8 36.8 13.4 35 19.1c-2.5 7.8-15 15.4-15 15.4Z"
            stroke="url(#ssHeart)"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="16.2" cy="17.2" r="2.7" fill="#FFF8F0" />
          <circle cx="23.8" cy="17.2" r="2.7" fill="#FFE0EF" />
          <path
            d="M12.2 26.8c.5-3.2 2.4-5 4.2-5 1.8 0 3 1.4 3.6 3.2.6-1.8 1.8-3.2 3.6-3.2 1.8 0 3.7 1.8 4.2 5"
            fill="#FFF8F0"
          />
        </svg>
      </div>
      {!compact && (
        <div className="leading-[1.08]">
          <div className={`text-sm font-bold tracking-tight ${light ? 'text-white' : 'text-[#21152E]'}`}>
            Shaadi
          </div>
          <div className={`text-sm font-semibold tracking-tight ${light ? 'text-white/95' : 'text-[#783CEB]'}`}>
            Seating Solver
          </div>
        </div>
      )}
    </div>
  );
};
