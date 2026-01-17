// src/components/service-products/BulkPriceModal.tsx
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { serviceProductsService } from '@/lib/services/service-products.service';
import { ServiceVariation } from '@/lib/services/service-products.service';
import { Loader2, Percent, DollarSign, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

interface BulkPriceModalProps {
  productId: string;
  productName: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function BulkPriceModal({ productId, productName, onClose, onSuccess }: BulkPriceModalProps) {
  const [loading, setLoading] = useState(false);
  const [variations, setVariations] = useState<ServiceVariation[]>([]);
  const [previewData, setPreviewData] = useState<any[]>([]);
  
  const [formData, setFormData] = useState({
    percentage: '10',
    isIncrease: true,
  });

  useEffect(() => {
    fetchVariations();
  }, []);

  useEffect(() => {
    generatePreview();
  }, [formData, variations]);

  const fetchVariations = async () => {
    try {
      const allProducts = await serviceProductsService.getAllProducts();
      const product = allProducts.find(p => p.id === productId);
      setVariations(product?.variations?.filter(v => !v.fixedPrice) || []);
    } catch (error) {
      console.error('Failed to fetch variations:', error);
    }
  };

  const generatePreview = () => {
    const percentage = parseFloat(formData.percentage) || 0;
    const isIncrease = formData.isIncrease;
    
    const preview = variations.map(variation => {
      const newPrice = serviceProductsService.calculateBulkPrice(
        variation.sellingPrice,
        percentage,
        isIncrease
      );
      
      return {
        id: variation.id,
        name: variation.name,
        currentPrice: variation.sellingPrice,
        newPrice,
        change: isIncrease ? newPrice - variation.sellingPrice : variation.sellingPrice - newPrice,
        percentage: percentage,
      };
    });
    
    setPreviewData(preview);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const percentage = parseFloat(formData.percentage);
    if (isNaN(percentage) || percentage < 0 || percentage > 100) {
      toast.error('Please enter a valid percentage (0-100)');
      return;
    }

    if (variations.length === 0) {
      toast.error('No variations available for bulk update');
      return;
    }

    if (!confirm(`Update prices for ${variations.length} variations? This action cannot be undone.`)) {
      return;
    }

    setLoading(true);
    
    try {
      await serviceProductsService.bulkUpdateSellingPrices(productId, {
        percentage,
        isIncrease: formData.isIncrease,
      });
      
      toast.success(`Updated ${variations.length} variation prices`);
      onSuccess();
    } catch (error: any) {
      console.error('Failed to update prices:', error);
      toast.error(error.response?.data?.message || 'Failed to update prices');
    } finally {
      setLoading(false);
    }
  };

  const totalIncrease = previewData.reduce((sum, item) => sum + (item.change > 0 ? item.change : 0), 0);
  const totalDecrease = previewData.reduce((sum, item) => sum + (item.change < 0 ? item.change : 0), 0);

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Percent className="h-5 w-5" />
            Bulk Price Update
          </DialogTitle>
          <DialogDescription>
            Update selling prices for all variations of "{productName}"
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Configuration */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4 bg-gray-50 rounded-lg">
            <div className="space-y-2">
              <Label>Update Type</Label>
              <RadioGroup
                value={formData.isIncrease ? 'increase' : 'decrease'}
                onValueChange={(value) => 
                  setFormData({ ...formData, isIncrease: value === 'increase' })
                }
                className="flex gap-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="increase" id="increase" />
                  <Label htmlFor="increase" className="cursor-pointer">
                    Increase Prices
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="decrease" id="decrease" />
                  <Label htmlFor="decrease" className="cursor-pointer">
                    Decrease Prices
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label htmlFor="percentage">
                Percentage {formData.isIncrease ? 'Increase' : 'Decrease'}
              </Label>
              <div className="relative">
                <Input
                  id="percentage"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={formData.percentage}
                  onChange={(e) => setFormData({ ...formData, percentage: e.target.value })}
                  className="pl-10"
                  disabled={loading}
                />
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                  %
                </span>
              </div>
              <p className="text-sm text-gray-500">Enter percentage value (0-100)</p>
            </div>

            <div className="space-y-2">
              <Label>Affected Variations</Label>
              <div className="p-3 bg-white rounded border">
                <div className="text-2xl font-bold">{variations.length}</div>
                <p className="text-sm text-gray-500">Flexible price variations</p>
              </div>
            </div>
          </div>

          {/* Preview */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Price Change Preview</Label>
              <div className="flex items-center gap-4">
                <div className="text-sm">
                  <span className="text-green-600 font-medium">
                    +{serviceProductsService.formatPrice(totalIncrease)}
                  </span>
                  {' '}total increase
                </div>
                <div className="text-sm">
                  <span className="text-red-600 font-medium">
                    {serviceProductsService.formatPrice(totalDecrease)}
                  </span>
                  {' '}total decrease
                </div>
              </div>
            </div>

            {previewData.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No variations available for bulk update
              </div>
            ) : (
              <div className="max-h-64 overflow-y-auto border rounded">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="p-3 text-left">Variation</th>
                      <th className="p-3 text-left">Current Price</th>
                      <th className="p-3 text-left">New Price</th>
                      <th className="p-3 text-left">Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.map((item) => (
                      <tr key={item.id} className="border-t hover:bg-gray-50">
                        <td className="p-3">{item.name}</td>
                        <td className="p-3">
                          {serviceProductsService.formatPrice(item.currentPrice)}
                        </td>
                        <td className="p-3 font-medium">
                          {serviceProductsService.formatPrice(item.newPrice)}
                        </td>
                        <td className="p-3">
                          <span className={item.change >= 0 ? 'text-green-600' : 'text-red-600'}>
                            {item.change >= 0 ? '+' : ''}
                            {serviceProductsService.formatPrice(item.change)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Warning */}
          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="font-medium text-yellow-800 mb-1">Important Notice</h4>
                <ul className="text-sm text-yellow-700 space-y-1">
                  <li>• This action will update {variations.length} variation prices</li>
                  <li>• Fixed price variations will not be affected</li>
                  <li>• Prices cannot be automatically reverted</li>
                  <li>• Review the preview carefully before proceeding</li>
                </ul>
              </div>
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
              disabled={loading || variations.length === 0}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating Prices...
                </>
              ) : (
                <>
                  <Percent className="mr-2 h-4 w-4" />
                  Update {variations.length} Prices
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}