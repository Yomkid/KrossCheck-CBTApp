// src/components/service-products/CommissionModal.tsx
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { serviceProductsService, CommissionType } from '@/lib/services/service-products.service';
import { ServiceVariation } from '@/lib/services/service-products.service';
import { Loader2, DollarSign, Percent, Calculator, Info, Save } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface CommissionModalProps {
  variationId: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function CommissionModal({ variationId, onClose, onSuccess }: CommissionModalProps) {
  const [loading, setLoading] = useState(false);
  const [variation, setVariation] = useState<ServiceVariation | null>(null);
  const [calculations, setCalculations] = useState<any>(null);
  
  const [formData, setFormData] = useState({
    commissionType: CommissionType.PERCENTAGE,
    commissionValue: '',
    agentCommissionRate: '33',
  });

  useEffect(() => {
    fetchVariation();
  }, [variationId]);

  useEffect(() => {
    calculateCommissions();
  }, [formData, variation]);

  const fetchVariation = async () => {
    try {
      const allProducts = await serviceProductsService.getAllProducts();
      let foundVariation: ServiceVariation | null = null;
      
      for (const product of allProducts) {
        const variation = product.variations?.find(v => v.id === variationId);
        if (variation) {
          foundVariation = { ...variation, product };
          break;
        }
      }
      
      if (foundVariation) {
        setVariation(foundVariation);
        setFormData({
          commissionType: foundVariation.commissionType || CommissionType.PERCENTAGE,
          commissionValue: foundVariation.commissionValue?.toString() || '100',
          agentCommissionRate: foundVariation.agentCommissionRate?.toString() || '33',
        });
      }
    } catch (error) {
      console.error('Failed to fetch variation:', error);
    }
  };

  const calculateCommissions = () => {
    if (!variation) return;

    const profit = serviceProductsService.calculateProfit(variation);
    const commissionValue = parseFloat(formData.commissionValue) || 0;
    const agentRate = parseFloat(formData.agentCommissionRate) || 0;
    
    let totalCommission = 0;
    let remainingProfit = profit;
    
    if (formData.commissionType === CommissionType.FLAT) {
      totalCommission = Math.min(commissionValue, profit);
      remainingProfit = profit - totalCommission;
    } else if (formData.commissionType === CommissionType.PERCENTAGE) {
      totalCommission = profit * (commissionValue / 100);
      remainingProfit = profit - totalCommission;
    }
    
    const agentCommission = totalCommission * (agentRate / 100);
    const systemCommission = totalCommission - agentCommission;

    setCalculations({
      profit,
      totalCommission,
      agentCommission,
      systemCommission,
      remainingProfit,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const commissionValue = parseFloat(formData.commissionValue);
    const agentRate = parseFloat(formData.agentCommissionRate);
    
    if (isNaN(commissionValue) || commissionValue < 0) {
      toast.error('Please enter a valid commission value');
      return;
    }
    
    if (formData.commissionType === CommissionType.PERCENTAGE && (commissionValue < 0 || commissionValue > 100)) {
      toast.error('Percentage must be between 0 and 100');
      return;
    }
    
    if (isNaN(agentRate) || agentRate < 0 || agentRate > 100) {
      toast.error('Agent rate must be between 0 and 100');
      return;
    }

    setLoading(true);
    
    try {
      await serviceProductsService.updateVariationCommission(variationId, {
        commissionType: formData.commissionType,
        commissionValue,
        agentCommissionRate: agentRate,
      });
      
      toast.success('Commission settings updated');
      onSuccess();
    } catch (error: any) {
      console.error('Failed to update commission:', error);
      toast.error(error.response?.data?.message || 'Failed to update commission');
    } finally {
      setLoading(false);
    }
  };

  if (!variation) {
    return null;
  }

  const profit = serviceProductsService.calculateProfit(variation);
  const examples = serviceProductsService.getCommissionExamples();

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Configure Commission
          </DialogTitle>
          <DialogDescription>
            Set commission rules for "{variation.name}"
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Current Variation Info */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-gray-500">Selling Price</p>
                <p className="font-medium">
                  {serviceProductsService.formatPrice(variation.sellingPrice)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Cost Price</p>
                <p className="font-medium">
                  {serviceProductsService.formatPrice(variation.aggregatorPrice)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Profit</p>
                <p className={cn(
                  'font-medium',
                  profit >= 0 ? 'text-green-600' : 'text-red-600'
                )}>
                  {serviceProductsService.formatPrice(profit)}
                </p>
              </div>
            </div>
          </div>

          {/* Commission Settings */}
          <div className="space-y-4">
            <div>
              <Label>Commission Type</Label>
              <RadioGroup
                value={formData.commissionType}
                onValueChange={(value) => 
                  setFormData({ ...formData, commissionType: value as CommissionType })
                }
                className="flex gap-4 mt-2"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value={CommissionType.PERCENTAGE} id="percentage" />
                  <Label htmlFor="percentage" className="cursor-pointer flex items-center gap-2">
                    <Percent className="h-4 w-4" />
                    Percentage of Profit
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value={CommissionType.FLAT} id="flat" />
                  <Label htmlFor="flat" className="cursor-pointer flex items-center gap-2">
                    <DollarSign className="h-4 w-4" />
                    Flat Amount
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="commissionValue">
                  {formData.commissionType === CommissionType.PERCENTAGE 
                    ? 'Commission Percentage' 
                    : 'Flat Commission'}
                </Label>
                <div className="relative">
                  <Input
                    id="commissionValue"
                    type="number"
                    step={formData.commissionType === CommissionType.PERCENTAGE ? "1" : "0.01"}
                    min="0"
                    max={formData.commissionType === CommissionType.PERCENTAGE ? "100" : undefined}
                    value={formData.commissionValue}
                    onChange={(e) => setFormData({ ...formData, commissionValue: e.target.value })}
                    className="pl-10"
                    disabled={loading}
                  />
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                    {formData.commissionType === CommissionType.PERCENTAGE ? '%' : '₦'}
                  </span>
                </div>
                <p className="text-sm text-gray-500">
                  {formData.commissionType === CommissionType.PERCENTAGE 
                    ? 'Percentage of profit to share as commission (0-100%)'
                    : 'Fixed amount from profit to share as commission'}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="agentCommissionRate">Agent Commission Rate</Label>
                <div className="relative">
                  <Input
                    id="agentCommissionRate"
                    type="number"
                    step="1"
                    min="0"
                    max="100"
                    value={formData.agentCommissionRate}
                    onChange={(e) => setFormData({ ...formData, agentCommissionRate: e.target.value })}
                    className="pl-10"
                    disabled={loading}
                  />
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                    %
                  </span>
                </div>
                <p className="text-sm text-gray-500">
                  Percentage of total commission that goes to agent
                </p>
              </div>
            </div>
          </div>

          {/* Calculations Preview */}
          {calculations && (
            <div className="p-4 bg-blue-50 rounded-lg">
              <h4 className="font-medium text-blue-800 mb-3 flex items-center gap-2">
                <Calculator className="h-4 w-4" />
                Commission Breakdown
              </h4>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Total Commission</p>
                  <p className="text-lg font-bold text-blue-700">
                    {serviceProductsService.formatPrice(calculations.totalCommission)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Remaining Profit</p>
                  <p className="text-lg font-bold text-green-600">
                    {serviceProductsService.formatPrice(calculations.remainingProfit)}
                  </p>
                </div>
              </div>
              
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Agent Gets</p>
                  <p className="font-medium">
                    {serviceProductsService.formatPrice(calculations.agentCommission)}
                    <span className="text-sm text-gray-500 ml-2">
                      ({formData.agentCommissionRate}% of commission)
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">System Gets</p>
                  <p className="font-medium">
                    {serviceProductsService.formatPrice(calculations.systemCommission)}
                    <span className="text-sm text-gray-500 ml-2">
                      ({100 - parseFloat(formData.agentCommissionRate)}% of commission)
                    </span>
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Examples */}
          <div className="space-y-3">
            <h4 className="font-medium flex items-center gap-2">
              <Info className="h-4 w-4" />
              Commission Examples
            </h4>
            
            <div className="space-y-2">
              {examples.slice(0, 2).map((example, index) => (
                <div key={index} className="p-3 bg-gray-50 rounded text-sm">
                  <p className="font-medium mb-1">{example.title}</p>
                  <p className="text-gray-600 mb-2">{example.description}</p>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>Profit: {serviceProductsService.formatPrice(example.profit)}</div>
                    <div>Commission: {example.commissionValue}{example.commissionType === 'PERCENTAGE' ? '%' : ''}</div>
                    <div>Agent: {example.agentRate}%</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={loading}
            >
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
                  Save Commission Settings
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}