// components/simulator/SimulatorStatsCard.tsx
'use client';

import { Card, CardContent } from '@/components/ui/card';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';

interface SimulatorStatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  iconColor: string;
  iconBgColor: string;
  valueColor?: string;
  progress?: number;
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

export function SimulatorStatsCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconColor,
  iconBgColor,
  valueColor = 'text-gray-900',
  progress,
  trend
}: SimulatorStatsCardProps) {
  return (
    <Card className="relative overflow-hidden border border-gray-100 shadow-xs hover:shadow-sm transition-all duration-200 bg-white group hover:border-gray-200">
      {/* Elegant accent line */}
      <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200" />
      
      {/* Subtle corner accent */}
      <div className="absolute bottom-0 right-0 w-16 h-16 opacity-5">
        <div className="absolute inset-0 bg-gradient-to-tl from-gray-900 to-transparent" />
      </div>
      
      <CardContent className="p-4 md:p-5 relative">
        <div className="flex items-start justify-between mb-3 md:mb-4">
          <div className="flex-1 min-w-0 pr-2">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1.5">
              {title}
            </p>
            <div className="flex items-baseline gap-2">
              <h3 className={`text-xl md:text-2xl font-bold ${valueColor} truncate font-sans`}>
                {value}
              </h3>
              {trend && (
                <div className={`inline-flex items-center gap-0.5 text-xs font-medium px-1.5 py-0.5 rounded ${
                  trend.isPositive 
                    ? 'text-emerald-700 bg-emerald-50' 
                    : 'text-rose-700 bg-rose-50'
                }`}>
                  {trend.isPositive ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  <span>{Math.abs(trend.value)}%</span>
                </div>
              )}
            </div>
          </div>
          
          {/* Icon container with subtle hover effect */}
          <div className={`${iconBgColor} rounded-lg p-2 flex-shrink-0 group-hover:scale-105 transition-transform duration-200`}>
            <Icon className={`h-4 w-4 md:h-5 md:w-5 ${iconColor}`} />
          </div>
        </div>
        
        {subtitle && (
          <p className="text-xs text-gray-600 truncate mb-3">
            {subtitle}
          </p>
        )}
        
        {progress !== undefined && (
          <div className="mt-3 md:mt-4">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-gray-600">Progress</span>
              <span className="font-medium text-gray-900">{progress}%</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-700 ${
                  progress >= 80 ? 'bg-emerald-500' :
                  progress >= 60 ? 'bg-blue-500' :
                  progress >= 40 ? 'bg-amber-500' :
                  'bg-rose-500'
                }`}
                style={{ width: `${Math.min(progress, 100)}%` }}
              />
            </div>
          </div>
        )}
        
        {/* Subtle hover effect indicator */}
        <div className="absolute inset-0 border border-transparent group-hover:border-gray-100 rounded-lg transition-all duration-200 pointer-events-none" />
      </CardContent>
    </Card>
  );
}