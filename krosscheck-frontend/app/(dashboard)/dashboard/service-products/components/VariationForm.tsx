// src/components/service-products/VariationForm.tsx
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/system/switch';
import { serviceProductsService } from '@/lib/services/service-products.service';
import { ServiceVariation } from '@/lib/services/service-products.service';
import { Loader2, Save, X, Calculator } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface VariationFormProps {
  productId: string;
  variation?: ServiceVariation | null;
  onSuccess: () => void;
  onCancel: () => void;
}

export function VariationForm({ productId, variation, onSuccess, onCancel }: VariationFormProps) {
  const isEditing = !!variation;
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    variationCode: '',
    name: '',
    aggregatorPrice: '',
    sellingPrice: '',
    fixedPrice: false,
    isActive: true,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [profit, setProfit] = useState(0);

  useEffect(() => {
    if (variation) {
      setFormData({
        variationCode: variation.variationCode,
        name: variation.name,
        aggregatorPrice: variation.aggregatorPrice.toString(),
        sellingPrice: variation.sellingPrice.toString(),
        fixedPrice: variation.fixedPrice,
        isActive: variation.isActive,
      });
      calculateProfit(variation.aggregatorPrice, variation.sellingPrice);
    }
  }, [variation]);

  useEffect(() => {
    const cost = parseFloat(formData.aggregatorPrice) || 0;
    const price = parseFloat(formData.sellingPrice) || 0;
    calculateProfit(cost, price);
  }, [formData.aggregatorPrice, formData.sellingPrice]);

  const calculateProfit = (cost: number, price: number) => {
    const profitValue = price - cost;
    setProfit(profitValue);
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    // Validate variation code
    const codeValidation = serviceProductsService.validateVariationCode(formData.variationCode);
    if (!codeValidation.isValid) {
      newErrors.variationCode = codeValidation.message!;
    }

    // Validate name
    if (!formData.name.trim()) {
      newErrors.name = 'Variation name is required';
    }

    // Validate prices
    const cost = parseFloat(formData.aggregatorPrice);
    const price = parseFloat(formData.sellingPrice);
    
    if (isNaN(cost) || cost < 0) {
      newErrors.aggregatorPrice = 'Valid cost price is required';
    }
    
    if (isNaN(price) || price < 0) {
      newErrors.sellingPrice = 'Valid selling price is required';
    }
    
    if (!isNaN(cost) && !isNaN(price) && price < cost) {
      newErrors.sellingPrice = 'Selling price must be greater than or equal to cost';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    
    try {
      const payload = {
        variationCode: formData.variationCode.toUpperCase(),
        name: formData.name,
        aggregatorPrice: parseFloat(formData.aggregatorPrice),
        sellingPrice: parseFloat(formData.sellingPrice),
        fixedPrice: formData.fixedPrice,
      };

      if (isEditing && variation) {
        await serviceProductsService.updateVariation(variation.id, {
          ...payload,
          isActive: formData.isActive,
        });
        toast.success('Variation updated successfully!');
      } else {
        await serviceProductsService.addVariation(productId, payload);
        toast.success('Variation created successfully!');
      }
      
      onSuccess();
    } catch (error: any) {
      console.error('Failed to save variation:', error);
      
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else if (error.response?.data?.errors) {
        const backendErrors = error.response.data.errors;
        setErrors(prev => ({
          ...prev,
          ...backendErrors,
        }));
      } else {
        toast.error(`Failed to ${isEditing ? 'update' : 'create'} variation`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCostChange = (value: string) => {
    const numValue = value === '' ? '' : parseFloat(value).toString();
    setFormData({ ...formData, aggregatorPrice: numValue });
  };

  const handlePriceChange = (value: string) => {
    const numValue = value === '' ? '' : parseFloat(value).toString();
    setFormData({ ...formData, sellingPrice: numValue });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Variation Code */}
        <div className="space-y-2">
          <Label htmlFor="variationCode">
            Variation Code <span className="text-red-500">*</span>
          </Label>
          <Input
            id="variationCode"
            placeholder="e.g., UTME-2024, WAEC-SCRATCH"
            value={formData.variationCode}
            onChange={(e) => setFormData({ ...formData, variationCode: e.target.value })}
            className={errors.variationCode ? 'border-red-500' : ''}
            disabled={loading || isEditing}
          />
          {errors.variationCode && (
            <p className="text-sm text-red-500">{errors.variationCode}</p>
          )}
          <p className="text-sm text-gray-500">
            Unique code (2-50 characters)
          </p>
        </div>

        {/* Variation Name */}
        <div className="space-y-2">
          <Label htmlFor="name">
            Variation Name <span className="text-red-500">*</span>
          </Label>
          <Input
            id="name"
            placeholder="e.g., JAMB UTME 2024, WAEC Result Checker"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className={errors.name ? 'border-red-500' : ''}
            disabled={loading}
          />
          {errors.name && (
            <p className="text-sm text-red-500">{errors.name}</p>
          )}
        </div>
      </div>

      {/* Price Information */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Aggregator Cost */}
        <div className="space-y-2">
          <Label htmlFor="aggregatorPrice">
            Cost Price (Aggregator) <span className="text-red-500">*</span>
          </Label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
              ₦
            </span>
            <Input
              id="aggregatorPrice"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={formData.aggregatorPrice}
              onChange={(e) => handleCostChange(e.target.value)}
              className={cn('pl-8', errors.aggregatorPrice && 'border-red-500')}
              disabled={loading}
            />
          </div>
          {errors.aggregatorPrice && (
            <p className="text-sm text-red-500">{errors.aggregatorPrice}</p>
          )}
          <p className="text-sm text-gray-500">Cost from aggregator</p>
        </div>

        {/* Selling Price */}
        <div className="space-y-2">
          <Label htmlFor="sellingPrice">
            Selling Price <span className="text-red-500">*</span>
          </Label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
              ₦
            </span>
            <Input
              id="sellingPrice"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={formData.sellingPrice}
              onChange={(e) => handlePriceChange(e.target.value)}
              className={cn('pl-8', errors.sellingPrice && 'border-red-500')}
              disabled={loading}
            />
          </div>
          {errors.sellingPrice && (
            <p className="text-sm text-red-500">{errors.sellingPrice}</p>
          )}
          <p className="text-sm text-gray-500">Price shown to users</p>
        </div>

        {/* Profit Display */}
        <div className="space-y-2">
          <Label>Profit Margin</Label>
          <div className={cn(
            'p-3 rounded-lg border',
            profit >= 0 ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
          )}>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Profit:</span>
              <span className={cn(
                'font-bold',
                profit >= 0 ? 'text-green-600' : 'text-red-600'
              )}>
                {serviceProductsService.formatPrice(profit)}
              </span>
            </div>
            {profit > 0 && (
              <div className="mt-2 text-sm text-gray-600">
                <div className="flex items-center justify-between">
                  <span>Margin:</span>
                  <span>
                    {((profit / parseFloat(formData.aggregatorPrice || '1')) * 100).toFixed(2)}%
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Fixed Price */}
        <div className="space-y-2">
          <Label htmlFor="fixedPrice">Price Settings</Label>
          <div className="flex items-center gap-3">
            <Switch
              id="fixedPrice"
              checked={formData.fixedPrice}
              onCheckedChange={(checked) => 
                setFormData({ ...formData, fixedPrice: checked })
              }
              disabled={loading}
            />
            <div>
              <span className="text-sm font-medium">
                {formData.fixedPrice ? 'Fixed Price' : 'Flexible Price'}
              </span>
              <p className="text-sm text-gray-500">
                {formData.fixedPrice 
                  ? 'Price cannot be modified during bulk updates'
                  : 'Price can be modified during bulk updates'}
              </p>
            </div>
          </div>
        </div>

        {/* Active Status */}
        {isEditing && (
          <div className="space-y-2">
            <Label htmlFor="isActive">Status</Label>
            <div className="flex items-center gap-3">
              <Switch
                id="isActive"
                checked={formData.isActive}
                onCheckedChange={(checked) => 
                  setFormData({ ...formData, isActive: checked })
                }
                disabled={loading}
              />
              <div>
                <span className="text-sm">
                  {formData.isActive ? 'Active' : 'Inactive'}
                </span>
                <p className="text-sm text-gray-500">
                  {formData.isActive 
                    ? 'Available for purchase'
                    : 'Hidden from users'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-6 border-t">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="flex-1"
          disabled={loading}
        >
          <X className="h-4 w-4 mr-2" />
          Cancel
        </Button>
        <Button
          type="submit"
          className="flex-1"
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              {isEditing ? 'Update Variation' : 'Create Variation'}
            </>
          )}
        </Button>
      </div>
    </form>
  );
}