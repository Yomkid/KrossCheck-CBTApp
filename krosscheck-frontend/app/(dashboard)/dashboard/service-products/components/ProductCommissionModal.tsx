// src/app/(dashboard)/service-products/components/ProductCommissionModal.tsx
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { serviceProductsService, CommissionType } from '@/lib/services/service-products.service';
import { ServiceProduct } from '@/lib/services/service-products.service';
import { Loader2, DollarSign, Percent, Info, Save } from 'lucide-react';
import { toast } from 'sonner';

interface ProductCommissionModalProps {
  product: ServiceProduct;
  onClose: () => void;
  onSuccess: () => void;
}

export function ProductCommissionModal({ product, onClose, onSuccess }: ProductCommissionModalProps) {
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    defaultCommissionType: CommissionType.PERCENTAGE,
    defaultCommissionValue: '100',
    defaultAgentCommissionRate: '33',
  });

  useEffect(() => {
    setFormData({
      defaultCommissionType: product.defaultCommissionType || CommissionType.PERCENTAGE,
      defaultCommissionValue: product.defaultCommissionValue?.toString() || '100',
      defaultAgentCommissionRate: product.defaultAgentCommissionRate?.toString() || '33',
    });
  }, [product]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const commissionValue = parseFloat(formData.defaultCommissionValue);
    const agentRate = parseFloat(formData.defaultAgentCommissionRate);
    
    if (isNaN(commissionValue) || commissionValue < 0) {
      toast.error('Please enter a valid commission value');
      return;
    }
    
    if (formData.defaultCommissionType === CommissionType.PERCENTAGE && (commissionValue < 0 || commissionValue > 100)) {
      toast.error('Percentage must be between 0 and 100');
      return;
    }
    
    if (isNaN(agentRate) || agentRate < 0 || agentRate > 100) {
      toast.error('Agent rate must be between 0 and 100');
      return;
    }

    setLoading(true);
    
    try {
      await serviceProductsService.updateProductDefaultCommission(product.id, {
        defaultCommissionType: formData.defaultCommissionType,
        defaultCommissionValue: commissionValue,
        defaultAgentCommissionRate: agentRate,
      });
      
      toast.success('Default commission settings updated');
      onSuccess();
    } catch (error: any) {
      console.error('Failed to update commission:', error);
      toast.error(error.response?.data?.message || 'Failed to update commission');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Configure Default Commission
          </DialogTitle>
          <DialogDescription>
            Set default commission rules for "{product.name}"
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Info Box */}
          <div className="p-4 bg-blue-50 rounded-lg">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="font-medium text-blue-800 mb-1">About Default Commissions</h4>
                <p className="text-sm text-blue-700">
                  These settings will be applied to all new variations created for this product. 
                  Existing variations will keep their current commission settings unless updated individually.
                </p>
              </div>
            </div>
          </div>

          {/* Commission Settings */}
          <div className="space-y-4">
            <div>
              <Label>Default Commission Type</Label>
              <RadioGroup
                value={formData.defaultCommissionType}
                onValueChange={(value) => 
                  setFormData({ ...formData, defaultCommissionType: value as CommissionType })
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
                <Label htmlFor="defaultCommissionValue">
                  {formData.defaultCommissionType === CommissionType.PERCENTAGE 
                    ? 'Default Commission Percentage' 
                    : 'Default Flat Commission'}
                </Label>
                <div className="relative">
                  <Input
                    id="defaultCommissionValue"
                    type="number"
                    step={formData.defaultCommissionType === CommissionType.PERCENTAGE ? "1" : "0.01"}
                    min="0"
                    max={formData.defaultCommissionType === CommissionType.PERCENTAGE ? "100" : undefined}
                    value={formData.defaultCommissionValue}
                    onChange={(e) => setFormData({ ...formData, defaultCommissionValue: e.target.value })}
                    className="pl-10"
                    disabled={loading}
                  />
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                    {formData.defaultCommissionType === CommissionType.PERCENTAGE ? '%' : '₦'}
                  </span>
                </div>
                <p className="text-sm text-gray-500">
                  {formData.defaultCommissionType === CommissionType.PERCENTAGE 
                    ? 'Default: 100% (all profit goes to commission pool)'
                    : 'Fixed amount to be deducted from profit'}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="defaultAgentCommissionRate">Default Agent Rate</Label>
                <div className="relative">
                  <Input
                    id="defaultAgentCommissionRate"
                    type="number"
                    step="1"
                    min="0"
                    max="100"
                    value={formData.defaultAgentCommissionRate}
                    onChange={(e) => setFormData({ ...formData, defaultAgentCommissionRate: e.target.value })}
                    className="pl-10"
                    disabled={loading}
                  />
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                    %
                  </span>
                </div>
                <p className="text-sm text-gray-500">
                  Default: 33% (agents get 33% of commission, system gets 67%)
                </p>
              </div>
            </div>
          </div>

          {/* Example Calculation */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium mb-3">Example with these settings:</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Selling Price:</span>
                <span className="font-medium">₦8,000</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Cost Price:</span>
                <span className="font-medium">₦7,700</span>
              </div>
              <div className="flex justify-between border-t pt-2">
                <span className="text-gray-600">Profit:</span>
                <span className="font-medium text-green-600">₦300</span>
              </div>
              
              {formData.defaultCommissionType === CommissionType.PERCENTAGE ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Commission ({formData.defaultCommissionValue}% of profit):</span>
                    <span className="font-medium">
                      ₦{((parseFloat(formData.defaultCommissionValue) / 100) * 300).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Agent gets ({formData.defaultAgentCommissionRate}%):</span>
                    <span className="font-medium text-blue-600">
                      ₦{(((parseFloat(formData.defaultCommissionValue) / 100) * 300) * (parseFloat(formData.defaultAgentCommissionRate) / 100)).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">System gets ({100 - parseFloat(formData.defaultAgentCommissionRate)}%):</span>
                    <span className="font-medium text-purple-600">
                      ₦{(((parseFloat(formData.defaultCommissionValue) / 100) * 300) * ((100 - parseFloat(formData.defaultAgentCommissionRate)) / 100)).toFixed(2)}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Commission (flat):</span>
                    <span className="font-medium">
                      ₦{Math.min(parseFloat(formData.defaultCommissionValue), 300).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Agent gets ({formData.defaultAgentCommissionRate}%):</span>
                    <span className="font-medium text-blue-600">
                      ₦{(Math.min(parseFloat(formData.defaultCommissionValue), 300) * (parseFloat(formData.defaultAgentCommissionRate) / 100)).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">System gets:</span>
                    <span className="font-medium text-purple-600">
                      ₦{(Math.min(parseFloat(formData.defaultCommissionValue), 300) * ((100 - parseFloat(formData.defaultAgentCommissionRate)) / 100)).toFixed(2)}
                    </span>
                  </div>
                </>
              )}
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
                  Save Default Settings
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}