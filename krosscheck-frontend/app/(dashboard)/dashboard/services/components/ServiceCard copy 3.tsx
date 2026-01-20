// src/app/(dashboard)/services/components/ServiceCard.tsx - CLEANED UP
'use client';

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ServiceIcon } from '@/components/services/ServiceIcon';
import { 
  ShoppingCart, 
  Zap, 
  Shield, 
  Clock,
  ChevronRight,
  TrendingUp
} from 'lucide-react';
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
  const minPrice = service.cheapestPrice || 0;
  const maxPrice = service.variations 
    ? Math.max(...service.variations.map(v => v.sellingPrice))
    : minPrice;
  const isSinglePrice = minPrice === maxPrice;

  if (viewMode === 'list') {
    return (
      <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={onClick}>
        <div className="flex items-start p-4 gap-4">
          {/* Icon with ServiceIcon component */}
          <ServiceIcon 
            serviceCode={service.icon || service.code}
            size="lg"
            className="flex-shrink-0"
          />
          
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h3 className="font-semibold text-lg">{service.name}</h3>
                {service.description && (
                  <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                    {service.description}
                  </p>
                )}
              </div>
              
              <div className="text-right flex-shrink-0">
                <div className="font-bold text-lg">
                  {isSinglePrice ? (
                    `₦${minPrice.toLocaleString()}`
                  ) : (
                    <span>₦{minPrice.toLocaleString()} - ₦{maxPrice.toLocaleString()}</span>
                  )}
                </div>
                <p className="text-sm text-gray-500">
                  {hasVariations && service.variations!.length > 1 
                    ? `${service.variations!.length} options` 
                    : 'per PIN'
                  }
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 mt-3 flex-wrap">
              <div className="flex items-center gap-1.5 text-sm text-gray-600">
                <Zap className="h-3.5 w-3.5 text-green-600" />
                <span>Instant</span>
              </div>
              <div className="flex items-center gap-1.5 text-sm text-gray-600">
                <Shield className="h-3.5 w-3.5 text-blue-600" />
                <span>Secure</span>
              </div>
              {service.mostPopular && (
                <Badge variant="secondary" className="bg-yellow-50 text-yellow-800">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  Popular
                </Badge>
              )}
              {service.category && (
                <Badge variant="outline" className="capitalize">
                  {service.category}
                </Badge>
              )}
            </div>
          </div>
          
          <ChevronRight className="h-5 w-5 text-gray-400 flex-shrink-0" />
        </div>
      </Card>
    );
  }

  // Grid view (default)
  return (
    <Card className={cn(
      "hover:shadow-lg transition-all cursor-pointer h-full flex flex-col group",
      featured && "border-primary/50 border-2",
      !service.isActive && "opacity-60 cursor-not-allowed"
    )} onClick={service.isActive ? onClick : undefined}>
      
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between mb-3">
          {/* Icon with ServiceIcon component */}
          <ServiceIcon 
            serviceCode={service.icon || service.code}
            size="lg"
            className="group-hover:scale-110 transition-transform"
          />
          
          {service.mostPopular && (
            <Badge variant="secondary" className="bg-yellow-50 text-yellow-800">
              <TrendingUp className="h-3 w-3 mr-1" />
              Popular
            </Badge>
          )}
        </div>
        
        <CardTitle className="text-lg group-hover:text-primary transition-colors">
          {service.name}
        </CardTitle>
        
        {service.description && (
          <CardDescription className="line-clamp-2 mt-2">
            {service.description}
          </CardDescription>
        )}
      </CardHeader>
      
      <CardContent className="flex-1 pb-3 space-y-4">
        {/* Price */}
        <div>
          <p className="text-sm text-gray-500 mb-1">Starting from</p>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-gray-900">
              ₦{minPrice.toLocaleString()}
            </span>
            {!isSinglePrice && (
              <span className="text-sm text-gray-500">
                - ₦{maxPrice.toLocaleString()}
              </span>
            )}
          </div>
          {hasVariations && service.variations!.length > 1 && (
            <p className="text-xs text-gray-500 mt-1">
              {service.variations!.length} pricing options
            </p>
          )}
        </div>

        {/* Features */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Zap className="h-4 w-4 text-green-600 flex-shrink-0" />
            <span>Instant Delivery</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Shield className="h-4 w-4 text-blue-600 flex-shrink-0" />
            <span>100% Secure</span>
          </div>
          {service.metadata?.deliveryTime && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Clock className="h-4 w-4 text-orange-600 flex-shrink-0" />
              <span>{service.metadata.deliveryTime}</span>
            </div>
          )}
        </div>

        {/* Category Badge */}
        {service.category && (
          <Badge variant="outline" className="capitalize">
            {service.category}
          </Badge>
        )}
      </CardContent>
      
      <CardFooter className="pt-3 border-t">
        <Button
          className="w-full group-hover:bg-primary group-hover:text-white transition-colors"
          variant={featured ? "default" : "outline"}
          onClick={(e) => {
            e.stopPropagation();
            if (service.isActive) onClick();
          }}
          disabled={!service.isActive || !hasVariations}
        >
          <ShoppingCart className="h-4 w-4 mr-2" />
          {!service.isActive ? 'Unavailable' : 
           !hasVariations ? 'No Options' : 'Purchase Now'}
        </Button>
      </CardFooter>
      
      {featured && (
        <div className="absolute -top-3 -right-3 bg-primary text-white px-3 py-1 rounded-full text-xs font-bold shadow-md">
          Featured
        </div>
      )}
    </Card>
  );
}