// components/simulator/SectorCard.tsx
'use client';

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Crown, Users, BookOpen, Lock, CheckCircle2 } from 'lucide-react';
import { Sector } from '@/types/sector';

interface SectorCardProps {
  sector: Sector;
  isSubscribed: boolean;
  imageUrl: string;
  onClick: () => void;
}

export function SectorCard({ sector, isSubscribed, imageUrl, onClick }: SectorCardProps) {
  const canAccess = !sector.isPremium || isSubscribed;

  return (
    <Card
      onClick={onClick}
      className={`
        group relative overflow-hidden cursor-pointer transition-all duration-300
        ${!sector.isActive ? 'opacity-60' : 'hover:shadow-2xl hover:-translate-y-1'}
        ${sector.isPremium && !isSubscribed 
          ? 'border-2 border-red-200 hover:border-red-400' 
          : 'border border-gray-200 hover:border-blue-500'
        }
      `}
    >
      {/* Image Section */}
      <div className="relative h-44 overflow-hidden bg-gradient-to-br from-gray-900 to-black">
        <img
          src={imageUrl}
          alt={sector.name}
          className={`
            w-full h-full object-cover transition-transform duration-500
            ${canAccess ? 'group-hover:scale-110' : 'group-hover:scale-105 opacity-70'}
          `}
        />
        
        {/* Dark Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
        
        {/* Premium Badge */}
        {sector.isPremium && (
          <div className="absolute top-3 right-3">
            <Badge className={`
              border-0 backdrop-blur-sm
              ${isSubscribed 
                ? 'bg-blue-600/90 text-white' 
                : 'bg-red-600/90 text-white'
              }
            `}>
              <Crown className="h-3 w-3 mr-1" />
              Premium
            </Badge>
          </div>
        )}

        {/* Lock Overlay for Unsubscribed Premium */}
        {sector.isPremium && !isSubscribed && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-[1px]">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center mx-auto mb-2">
                <Lock className="h-8 w-8 text-white" />
              </div>
              <p className="text-white text-sm font-medium">Subscribe to Access</p>
            </div>
          </div>
        )}

        {/* Sector Code Badge */}
        <div className="absolute bottom-3 left-3">
          <Badge className="bg-white/20 backdrop-blur-md text-white border border-white/30 font-semibold">
            {sector.code}
          </Badge>
        </div>
      </div>

      {/* Content Section */}
      <div className="p-4 space-y-3 bg-white">
        {/* Title */}
        <div>
          <h3 className="font-bold text-lg text-gray-900 line-clamp-1 group-hover:text-blue-600 transition-colors">
            {sector.name}
          </h3>
          <p className="text-sm text-gray-600 line-clamp-2 mt-1">
            {sector.description || `Practice for ${sector.code} exams`}
          </p>
        </div>

        {/* Stats */}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-1">
            <BookOpen className="h-3.5 w-3.5" />
            <span>{sector.examCount || 0} Exams</span>
          </div>
          {sector.subscriberCount !== undefined && (
            <div className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              <span>{sector.subscriberCount}</span>
            </div>
          )}
        </div>

        {/* Type Badge */}
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            {sector.type}
          </Badge>
          
          {/* Status */}
          {!sector.isActive ? (
            <Badge variant="outline" className="text-xs text-gray-500">
              Inactive
            </Badge>
          ) : sector.isPremium && !isSubscribed ? (
            <Badge className="text-xs bg-red-50 text-red-700 hover:bg-red-100 border-red-200">
              🔒 Locked
            </Badge>
          ) : sector.isPremium ? (
            <Badge className="text-xs bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200">
              <CheckCircle2 className="h-3 w-3 mr-1" />
              Active
            </Badge>
          ) : (
            <Badge className="text-xs bg-gray-50 text-gray-700 hover:bg-gray-100">
              Free
            </Badge>
          )}
        </div>
      </div>

      {/* Hover Indicator */}
      <div className={`
        absolute bottom-0 left-0 right-0 h-1 transform origin-left transition-transform duration-300
        ${sector.isPremium && !isSubscribed ? 'bg-red-600' : 'bg-blue-600'}
        ${canAccess ? 'scale-x-0 group-hover:scale-x-100' : 'scale-x-0'}
      `} />
    </Card>
  );
}