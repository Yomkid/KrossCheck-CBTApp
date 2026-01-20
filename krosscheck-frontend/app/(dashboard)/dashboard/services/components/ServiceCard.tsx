// src/app/(dashboard)/services/components/ServiceCard.tsx - HORIZONTAL LAYOUT
'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ServiceIcon } from '@/components/services/ServiceIcon';
import { TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { MarketplaceService } from '@/lib/types/services';

interface ServiceCardProps {
  service: MarketplaceService;
  onClick: () => void;
  viewMode?: 'grid' | 'list';
  featured?: boolean;
}

export function ServiceCard({ service, onClick, viewMode = 'grid', featured = false }: ServiceCardProps) {
  const hasVariations = service.variations && service.variations.length > 0;

  // Horizontal card layout (like the image)
  return (
    <Card 
      className={cn(
        "hover:shadow-lg hover:border-primary/50 transition-all cursor-pointer group relative overflow-hidden",
        !service.isActive && "opacity-60 cursor-not-allowed"
      )} 
      onClick={service.isActive ? onClick : undefined}
    >
      <CardContent className="p-0">
        <div className="flex items-center gap-4 p-4">
          {/* Left: Icon/Image */}
          <div className="relative flex-shrink-0">
            <ServiceIcon 
              serviceCode={service.icon || service.code}
              size="xl"
              showBackground={true}
              className="group-hover:scale-105 transition-transform"
            />
            
            {/* Popular badge on icon */}
            {service.mostPopular && (
              <div className="absolute -top-1 -right-1">
                <Badge 
                  variant="secondary" 
                  className="bg-yellow-400 text-yellow-900 text-[10px] px-1.5 py-0.5 shadow-sm"
                >
                  <TrendingUp className="h-2.5 w-2.5" />
                </Badge>
              </div>
            )}
          </div>

          {/* Right: Content */}
          <div className="flex-1 min-w-0">
            {/* Title */}
            <h3 className="font-semibold text-sm sm:text-base text-gray-900 group-hover:text-primary transition-colors truncate">
              {service.name}
            </h3>
            
            {/* Description */}
            <p className="text-xs sm:text-sm text-gray-600 mt-0.5 line-clamp-1">
              {service.description || `${service.name} service`}
            </p>

            {/* Metadata */}
            <div className="flex items-center gap-2 mt-2">
              {service.category && (
                <Badge 
                  variant="outline" 
                  className="text-[10px] sm:text-xs px-1.5 py-0 capitalize"
                >
                  {service.category}
                </Badge>
              )}
              
              {hasVariations && service.variations!.length > 1 && (
                <span className="text-[10px] sm:text-xs text-gray-500">
                  {service.variations!.length} options
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Bottom accent line on hover */}
        <div className="h-1 bg-primary transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
      </CardContent>

      {/* Featured indicator */}
      {featured && (
        <div className="absolute top-2 right-2">
          <Badge className="bg-primary text-white text-[10px] px-2 py-0.5 shadow-md">
            Featured
          </Badge>
        </div>
      )}
    </Card>
  );
}