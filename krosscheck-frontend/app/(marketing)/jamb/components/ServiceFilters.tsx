// src/components/services/ServiceFilters.tsx
'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/system/slider'; // Fixed import
import { Switch } from '@/components/system/switch'; // Fixed import
import { Button } from '@/components/ui/button';
import { Filter, RefreshCw } from 'lucide-react';

interface ServiceFiltersProps {
  priceRange: [number, number];
  onPriceRangeChange: (range: [number, number]) => void;
  maxPrice: number;
  minPrice?: number; // Make it optional
  onCategorySelect?: (category: string) => void; // Added prop for category selection
}

export function ServiceFilters({
  priceRange,
  onPriceRangeChange,
  maxPrice,
  onCategorySelect = () => {} // Default empty function
}: ServiceFiltersProps) {
  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const handlePriceChange = (values: number[]) => {
    onPriceRangeChange([values[0], values[1]]);
  };

  const handleResetFilters = () => {
    onPriceRangeChange([0, maxPrice]);
  };

  const handleCategoryClick = (category: string) => {
    if (onCategorySelect) {
      onCategorySelect(category);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Filter className="h-4 w-4" />
          Filters
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Price Range Filter */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label>Price Range</Label>
            <span className="text-sm font-medium">
              {formatPrice(priceRange[0])} - {formatPrice(priceRange[1])}
            </span>
          </div>
          
          <Slider
            defaultValue={[0, maxPrice]}
            value={[priceRange[0], priceRange[1]]}
            min={0}
            max={maxPrice}
            step={100}
            onValueChange={handlePriceChange}
            className="w-full"
          />
          
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>{formatPrice(0)}</span>
            <span>{formatPrice(maxPrice)}</span>
          </div>
        </div>

        {/* Quick Categories */}
        <div className="space-y-3">
          <Label>Quick Categories</Label>
          <div className="space-y-2">
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start"
              onClick={() => handleCategoryClick('education')}
            >
              🎓 Education Services
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start"
              onClick={() => handleCategoryClick('telecom')}
            >
              📱 Telecom Services
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start"
              onClick={() => handleCategoryClick('utilities')}
            >
              💡 Utilities
            </Button>
          </div>
        </div>

        {/* Reset Filters */}
        {(priceRange[0] > 0 || priceRange[1] < maxPrice) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleResetFilters}
            className="w-full"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Reset Filters
          </Button>
        )}

        {/* Help Text */}
        <div className="pt-4 border-t">
          <p className="text-xs text-gray-500">
            All services are delivered instantly after successful payment.
            Contact support if you need help choosing the right service.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}