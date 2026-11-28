import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  tone?: 'dark' | 'light';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, tone = 'dark' }) => {
  const strokeColor = tone === 'light' ? '#F8FAFC' : '#14171A';
  const accentColor = '#15803D';

  return (
    <div className="flex items-center gap-2.5 shrink-0 select-none">
      <svg
        width={compact ? 26 : 32}
        height={compact ? 26 : 32}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle cx="18" cy="18" r="15" stroke={strokeColor} strokeWidth="2.2" />
        <circle cx="18" cy="18" r="9.5" stroke={strokeColor} strokeWidth="1.2" strokeOpacity="0.45" />
        <circle cx="18" cy="18" r="3.2" fill={accentColor} />
        <line x1="18" y1="3.5" x2="18" y2="14.5" stroke={strokeColor} strokeWidth="1.5" />
        <line x1="18" y1="21.5" x2="18" y2="32.5" stroke={strokeColor} strokeWidth="1.5" />
        <line x1="3.5" y1="18" x2="14.5" y2="18" stroke={strokeColor} strokeWidth="1.5" />
        <line x1="21.5" y1="18" x2="32.5" y2="18" stroke={strokeColor} strokeWidth="1.5" />
        <line x1="7.7" y1="7.7" x2="15.5" y2="15.5" stroke={strokeColor} strokeWidth="1.2" strokeOpacity="0.6" />
        <line x1="20.5" y1="20.5" x2="28.3" y2="28.3" stroke={strokeColor} strokeWidth="1.2" strokeOpacity="0.6" />
        <line x1="28.3" y1="7.7" x2="20.5" y2="15.5" stroke={strokeColor} strokeWidth="1.2" strokeOpacity="0.6" />
        <line x1="15.5" y1="20.5" x2="7.7" y2="28.3" stroke={strokeColor} strokeWidth="1.2" strokeOpacity="0.6" />
      </svg>
      <div className="leading-tight min-w-0">
        <div
          className={`font-bold tracking-tight whitespace-nowrap ${
            compact ? 'text-sm' : 'text-base'
          } ${tone === 'light' ? 'text-white' : 'text-slate-900'}`}
          style={{ fontFamily: 'var(--font-display)' }}
        >
          La Rueda 1975
        </div>
        {!compact && (
          <div
            className={`text-[11px] whitespace-nowrap ${
              tone === 'light' ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            Management Hub · VEGEN
          </div>
        )}
      </div>
    </div>
  );
};
