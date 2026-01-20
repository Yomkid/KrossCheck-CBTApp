// components/ServiceCard.tsx - UPDATED to use ServiceIcon
'use client';

import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ServiceIcon } from '@/components/services/ServiceIcon';
import { Star, TrendingUp, Clock } from 'lucide-react';
import type { MarketplaceService } from '@/lib/types/services';

interface ServiceCardProps {
  service: MarketplaceService;
  onClick?: () => void;
  viewMode?: 'grid' | 'list';
  featured?: boolean;
}

export function ServiceCard({ 
  service, 
  onClick, 
  viewMode = 'grid',
  featured = false 
}: ServiceCardProps) {
  const cheapestVariation = service.variations?.[0];

  if (viewMode === 'list') {
    return (
      <Card 
        className="hover:shadow-lg transition-shadow cursor-pointer border-l-4 border-l-transparent hover:border-l-primary"
        onClick={onClick}
      >
        <CardContent className="p-6">
          <div className="flex items-center gap-6">
            {/* Icon - Uses ServiceIcon component */}
            <ServiceIcon 
              serviceCode={service.icon || service.code}
              size="lg"
              className="flex-shrink-0"
            />

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-4 mb-2">
                <div>
                  <h3 className="text-lg font-semibold mb-1">{service.name}</h3>
                  {service.description && (
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {service.description}
                    </p>
                  )}
                </div>
                
                <div className="text-right flex-shrink-0">
                  <p className="text-sm text-gray-500">Starting from</p>
                  <p className="text-2xl font-bold text-primary">
                    ₦{service.cheapestPrice?.toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Badges */}
              <div className="flex items-center gap-2 flex-wrap">
                {service.mostPopular && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    <TrendingUp className="h-3 w-3" />
                    Popular
                  </Badge>
                )}
                {service.category && (
                  <Badge variant="outline" className="capitalize">
                    {service.category}
                  </Badge>
                )}
                <Badge variant="outline" className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {service.metadata?.deliveryTime || 'Instant'}
                </Badge>
              </div>
            </div>

            {/* Action */}
            <Button onClick={onClick}>
              View Options
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Grid view
  return (
    <Card 
      className={`hover:shadow-xl transition-all cursor-pointer group ${
        featured ? 'border-2 border-primary' : ''
      }`}
      onClick={onClick}
    >
      <CardHeader className="pb-3">
        {/* Icon - Uses ServiceIcon component */}
        <div className="flex items-start justify-between mb-3">
          <ServiceIcon 
            serviceCode={service.icon || service.code}
            size="lg"
            className="group-hover:scale-110 transition-transform"
          />
          
          {service.mostPopular && (
            <Badge variant="secondary" className="flex items-center gap-1">
              <Star className="h-3 w-3 fill-current" />
              Popular
            </Badge>
          )}
        </div>

        <div>
          <h3 className="font-bold text-lg mb-1 group-hover:text-primary transition-colors">
            {service.name}
          </h3>
          {service.description && (
            <p className="text-sm text-gray-600 line-clamp-2">
              {service.description}
            </p>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {/* Pricing */}
        <div className="mb-4">
          <p className="text-xs text-gray-500 mb-1">Starting from</p>
          <p className="text-2xl font-bold text-primary">
            ₦{service.cheapestPrice?.toLocaleString()}
          </p>
          {service.variations && service.variations.length > 1 && (
            <p className="text-xs text-gray-500 mt-1">
              {service.variations.length} options available
            </p>
          )}
        </div>

        {/* Metadata */}
        <div className="space-y-2 mb-4">
          {service.category && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500">Category:</span>
              <Badge variant="outline" className="capitalize">
                {service.category}
              </Badge>
            </div>
          )}
          {service.metadata?.deliveryTime && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500">Delivery:</span>
              <span className="font-medium flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {service.metadata.deliveryTime}
              </span>
            </div>
          )}
        </div>

        {/* Action Button */}
        <Button 
          className="w-full group-hover:bg-primary group-hover:text-white transition-colors"
          variant="outline"
        >
          View Options
        </Button>
      </CardContent>

      {featured && (
        <div className="absolute -top-3 -right-3 bg-primary text-white px-3 py-1 rounded-full text-xs font-bold">
          Featured
        </div>
      )}
    </Card>
  );
}