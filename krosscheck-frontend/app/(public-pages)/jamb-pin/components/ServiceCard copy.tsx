// src/app/(dashboard)/services/components/ServiceCard.tsx - FIXED
'use client';

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  ShoppingCart, 
  Zap, 
  Shield, 
  Clock,
  ChevronRight,
  TrendingUp,
  Package as PackageIcon
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Import your types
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
  
  // Determine service-specific features
  const isJAMB = service.code === 'JAMB';
  const isWAEC = service.code === 'WAEC';
  const isNECO = service.code === 'NECO';
  const isAirtime = service.code === 'AIRTIME';
  const isData = service.code === 'DATA';

  // Service-specific description
  const getServiceDescription = () => {
    if (isJAMB) return 'JAMB UTME/DE PIN purchase with profile verification';
    if (isWAEC) return 'WAEC Direct PIN purchase with instant delivery';
    if (isNECO) return 'NECO Token purchase for result checking';
    if (isAirtime) return 'Airtime recharge for all Nigerian networks';
    if (isData) return 'Data bundle purchase for all networks';
    return service.description || 'Instant PIN purchase and delivery service';
  };

  if (viewMode === 'list') {
    return (
      <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={onClick}>
        <div className="flex items-start p-4">
          <div className="mr-4 text-3xl">{service.icon || '🛒'}</div>
          <div className="flex-1">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-lg">{service.name}</h3>
                <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                  {getServiceDescription()}
                </p>
              </div>
              <div className="text-right">
                <div className="font-bold text-lg">
                  {isSinglePrice ? (
                    `₦${minPrice.toLocaleString()}`
                  ) : (
                    <span>₦{minPrice.toLocaleString()} - ₦{maxPrice.toLocaleString()}</span>
                  )}
                </div>
                <p className="text-sm text-gray-500">per PIN</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4 mt-3">
              <div className="flex items-center gap-2 text-sm">
                <Zap className="h-3 w-3 text-green-500" />
                <span>Instant</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Shield className="h-3 w-3 text-blue-500" />
                <span>Secure</span>
              </div>
              {service.mostPopular && (
                <Badge variant="outline" className="bg-yellow-50">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  Popular
                </Badge>
              )}
              {service.variations && (
                <Badge variant="secondary">
                  {service.variations.length} option{service.variations.length !== 1 ? 's' : ''}
                </Badge>
              )}
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-gray-400 ml-4" />
        </div>
      </Card>
    );
  }

  // Grid view (default)
  return (
    <Card className={cn(
      "hover:shadow-lg transition-shadow cursor-pointer h-full flex flex-col",
      featured && "border-primary/30 border-2",
      !service.isActive && "opacity-60 cursor-not-allowed"
    )} onClick={service.isActive ? onClick : undefined}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className={cn(
              "text-2xl",
              featured && "text-3xl"
            )}>
              {service.icon || '🛒'}
            </div>
            <div>
              <CardTitle className="text-lg">{service.name}</CardTitle>
              {featured && service.mostPopular && (
                <Badge variant="outline" className="mt-1 bg-yellow-50">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  Most Popular
                </Badge>
              )}
            </div>
          </div>
          {service.mostPopular && !featured && (
            <Badge variant="outline" className="bg-yellow-50">
              <TrendingUp className="h-3 w-3 mr-1" />
              Popular
            </Badge>
          )}
        </div>
        <CardDescription className="line-clamp-2 mt-2">
          {getServiceDescription()}
        </CardDescription>
      </CardHeader>
      
      <CardContent className="flex-1 pb-3">
        <div className="space-y-4">
          {/* Price */}
          <div className="space-y-1">
            <p className="text-sm text-gray-500">Starting from</p>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold">
                ₦{minPrice.toLocaleString()}
              </span>
              {!isSinglePrice && (
                <span className="text-sm text-gray-500">
                  - ₦{maxPrice.toLocaleString()}
                </span>
              )}
            </div>
            {!isSinglePrice && (
              <p className="text-xs text-gray-500">
                Multiple pricing options available
              </p>
            )}
          </div>

          {/* Features */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Zap className="h-4 w-4 text-green-500 flex-shrink-0" />
              <span>Instant Delivery</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Shield className="h-4 w-4 text-blue-500 flex-shrink-0" />
              <span>100% Secure</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-orange-500 flex-shrink-0" />
              <span>24/7 Support</span>
            </div>
          </div>

          {/* Service-specific badges */}
          <div className="flex flex-wrap gap-2">
            {isJAMB && (
              <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                Profile Verification
              </Badge>
            )}
            {(isWAEC || isNECO) && (
              <Badge variant="secondary" className="bg-green-100 text-green-800">
                Multiple PINs
              </Badge>
            )}
            {(isAirtime || isData) && (
              <Badge variant="secondary" className="bg-purple-100 text-purple-800">
                All Networks
              </Badge>
            )}
          </div>
        </div>
      </CardContent>
      
      <CardFooter className="pt-3 border-t">
        <Button
          className="w-full"
          onClick={(e) => {
            e.stopPropagation();
            if (service.isActive) onClick();
          }}
          disabled={!service.isActive || !hasVariations}
          size={featured ? "default" : "sm"}
        >
          <ShoppingCart className="h-4 w-4 mr-2" />
          {!service.isActive ? 'Unavailable' : 
           !hasVariations ? 'No Options' : 'Purchase Now'}
        </Button>
      </CardFooter>
    </Card>
  );
}