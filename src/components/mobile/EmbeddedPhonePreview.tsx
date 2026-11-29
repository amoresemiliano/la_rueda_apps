import React from 'react';

export interface AppVisualIdentity {
  areaLabel: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  accentText: string;
  accentSurface: string;
  topAccentBar: string;
}

interface EmbeddedPhonePreviewProps {
  id: string;
  identity: AppVisualIdentity;
  isHighlighted?: boolean;
  children: React.ReactNode;
}

export const EmbeddedPhonePreview: React.FC<EmbeddedPhonePreviewProps> = ({
  id,
  identity,
  isHighlighted = false,
  children,
}) => {
  const Icon = identity.icon;

  return (
    <article
      id={`phone-app-${id}`}
      className={`flex flex-col items-center gap-2.5 scroll-mt-20 min-w-0 w-full ${
        isHighlighted ? 'ring-2 ring-emerald-600/35 rounded-3xl p-2 -m-2 bg-emerald-50/30' : ''
      }`}
    >
      {/* Compact title + single-line description */}
      <div className="w-full max-w-[330px] space-y-0.5 px-1">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold tracking-tight text-slate-900 truncate">
            {identity.title}
          </h2>
          <span className={`text-[11px] font-semibold shrink-0 ${identity.accentText}`}>
            {identity.areaLabel}
          </span>
        </div>
        <p className="text-[11px] text-slate-500 leading-snug line-clamp-1">
          {identity.description}
        </p>
      </div>

      {/* Already-Open Interactive Smartphone Preview */}
      <div className="w-full max-w-[330px] rounded-[30px] border-[5px] border-[#16191D] bg-[#16191D] shadow-sm overflow-hidden">
        <div className="bg-[#16191D] py-1 flex items-center justify-center select-none">
          <div className="w-14 h-1 rounded-full bg-slate-700/80" />
        </div>

        <div className="h-[500px] bg-[#F8F9FA] rounded-[24px] overflow-hidden flex flex-col text-slate-900">
          <div className={`h-1 w-full shrink-0 ${identity.topAccentBar}`} />

          <header className="bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-2 shrink-0">
            <div
              className={`w-6 h-6 rounded-md inline-flex items-center justify-center shrink-0 ${identity.accentSurface} ${identity.accentText}`}
            >
              <Icon className="w-3.5 h-3.5" />
            </div>
            <div className="text-xs font-bold text-slate-900 truncate">
              {identity.title}
            </div>
          </header>

          <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scroll pb-4">
            {children}
          </div>
        </div>
      </div>
    </article>
  );
};
