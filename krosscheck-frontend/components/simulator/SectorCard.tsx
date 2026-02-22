'use client';

// components/simulator/SectorCard.tsx

import { Crown, BookOpen } from 'lucide-react';
import { Sector } from '@/types/sector';

interface SectorCardProps {
  sector: Sector;
  isSubscribed: boolean;
  imageUrl: string;
  onClick: () => void;
}

export function SectorCard({ sector, isSubscribed, imageUrl, onClick }: SectorCardProps) {
  const isPremium = sector.isPremium;

  return (
    <div
      onClick={sector.isActive ? onClick : undefined}
      className={`
        group relative flex h-[80px] overflow-hidden bg-white
        transition-all duration-200
        ${sector.isActive
          ? 'cursor-pointer hover:shadow-md'
          : 'cursor-not-allowed opacity-50'}
        ${isPremium
          ? 'border border-amber-300 hover:border-amber-500'
          : 'border border-slate-200 hover:border-slate-400'}
      `}
    >
      {/* LEFT: square image — same height as card */}
      <div className="relative flex-shrink-0 w-[80px] h-full overflow-hidden bg-slate-100">
        <img
          src={imageUrl}
          alt={sector.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          onError={(e) => {
            const t = e.currentTarget;
            t.style.display = 'none';
            const p = t.parentElement;
            if (p && !p.querySelector('.fb')) {
              const d = document.createElement('div');
              d.className = `fb w-full h-full flex items-center justify-center font-bold text-xl
                ${isPremium ? 'bg-amber-100 text-amber-600' : 'bg-slate-200 text-slate-500'}`;
              d.textContent = sector.name.charAt(0).toUpperCase();
              p.appendChild(d);
            }
          }}
        />
      </div>

      {/* CENTER: title + meta */}
      <div className="flex-1 flex flex-col justify-center px-3 py-2 min-w-0">
        <h3 className={`font-semibold text-sm leading-snug transition-colors
          ${sector.isActive ? 'text-slate-900 group-hover:text-blue-700' : 'text-slate-500'}`}>
          {sector.name}
        </h3>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-[11px] text-slate-400 font-mono">{sector.code}</span>
          {!!sector.examCount && (
            <>
              <span className="text-slate-200">·</span>
              <span className="flex items-center gap-0.5 text-[11px] text-slate-400">
                <BookOpen className="h-2.5 w-2.5" />{sector.examCount} exams
              </span>
            </>
          )}
        </div>
      </div>

      {/* TOP-RIGHT crown for premium */}
      {isPremium && (
        <div className="absolute top-0 right-0 w-7 h-7 bg-amber-400 flex items-center justify-center">
          <Crown className="h-3.5 w-3.5 text-white" />
        </div>
      )}
    </div>
  );
}