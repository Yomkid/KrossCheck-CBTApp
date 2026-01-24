// src/app/(dashboard)/service-products/[id]/variations/page.tsx
'use client';

import { useState, useEffect, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { serviceProductsService } from '@/lib/services/service-products.service';
import { ServiceProduct, ServiceVariation } from '@/lib/services/service-products.service';
import {
  ArrowLeft,
  PlusCircle,
  Edit,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Copy,
  DollarSign,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { VariationForm } from '../../components/VariationForm';
import { BulkPriceModal } from '../../components/BulkPriceModal';
import { CommissionModal } from '../../components/CommissionModal';
import { cn } from '@/lib/utils';

function VariationsManagementContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const productId = params.id as string;
  
  const [product, setProduct] = useState<ServiceProduct | null>(null);
  const [variations, setVariations] = useState<ServiceVariation[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingVariation, setEditingVariation] = useState<string | null>(null);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showCommissionModal, setShowCommissionModal] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [productData, allProducts] = await Promise.all([
        serviceProductsService.getProduct(productId),
        serviceProductsService.getAllProducts(),
      ]);
      
      setProduct(productData);
      const productFromList = allProducts.find(p => p.id === productId);
      setVariations(productFromList?.variations || []);
    } catch (error) {
      console.error('Failed to fetch product:', error);
      toast.error('Product not found');
      router.push('/dashboard/service-products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    
    // Check if editing a variation from URL
    const editId = searchParams.get('edit');
    if (editId) {
      setEditingVariation(editId);
    }
  }, [productId, searchParams]);

  const handleToggleVariation = async (variationId: string, isActive: boolean) => {
    try {
      await serviceProductsService.toggleVariation(variationId, !isActive);
      toast.success(`Variation ${!isActive ? 'activated' : 'deactivated'}`);
      fetchData();
    } catch (error) {
      toast.error('Failed to update variation status');
    }
  };

  const handleDeleteVariation = async (variationId: string) => {
    if (!confirm('Are you sure you want to delete this variation? This action cannot be undone.')) {
      return;
    }

    try {
      await serviceProductsService.deleteVariation(variationId);
      toast.success('Variation deleted successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete variation');
    }
  };

  const handleDuplicateVariation = async (variation: ServiceVariation) => {
    try {
      const duplicateData = {
        variationCode: `${variation.variationCode}_COPY`,
        name: `${variation.name} (Copy)`,
        aggregatorPrice: variation.aggregatorPrice,
        sellingPrice: variation.sellingPrice,
        fixedPrice: variation.fixedPrice,
      };
      
      await serviceProductsService.addVariation(productId, duplicateData);
      toast.success('Variation duplicated successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to duplicate variation');
    }
  };

  const handleFormSuccess = () => {
    setShowAddForm(false);
    setEditingVariation(null);
    fetchData();
  };

  const handleBulkUpdateSuccess = () => {
    setShowBulkModal(false);
    fetchData();
  };

  const handleCommissionUpdateSuccess = () => {
    setShowCommissionModal(null);
    fetchData();
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!product) {
    return null;
  }

  const activeVariation = variations.find(v => v.id === editingVariation);

  return (
    <div className="container mx-auto p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => router.push(`/dashboard/service-products/${productId}`)}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{product.name} - Variations</h1>
            <p className="text-muted-foreground mt-2">
              Manage pricing variations for this product
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={() => setShowBulkModal(true)}
            disabled={variations.length === 0}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Bulk Update
          </Button>
          
          <Button onClick={() => setShowAddForm(true)}>
            <PlusCircle className="h-4 w-4 mr-2" />
            Add Variation
          </Button>
        </div>
      </div>

      {/* Add/Edit Form */}
      {(showAddForm || editingVariation) && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>
              {editingVariation ? 'Edit Variation' : 'Add New Variation'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <VariationForm
              productId={productId}
              variation={activeVariation}
              onSuccess={handleFormSuccess}
              onCancel={() => {
                setShowAddForm(false);
                setEditingVariation(null);
              }}
            />
          </CardContent>
        </Card>
      )}

      {/* Variations Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Variations ({variations.length})</CardTitle>
            <div className="text-sm text-gray-500">
              {variations.filter(v => v.isActive).length} active
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {variations.length === 0 ? (
            <div className="text-center py-12">
              <DollarSign className="h-12 w-12 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium mb-2">No variations yet</h3>
              <p className="text-muted-foreground mb-4">
                Add pricing variations for this product
              </p>
              <Button onClick={() => setShowAddForm(true)}>
                Add First Variation
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Variation</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Cost</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Profit</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Commission</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {variations.map((variation) => {
                  const profit = serviceProductsService.calculateProfit(variation);
                  const commission = serviceProductsService.calculateCommission(variation);
                  
                  return (
                    <TableRow key={variation.id} className="hover:bg-gray-50">
                      <TableCell>
                        <div className="font-medium">{variation.name}</div>
                        {variation.fixedPrice && (
                          <Badge variant="secondary" className="mt-1">
                            Fixed Price
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                          {variation.variationCode}
                        </code>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-600">
                          {serviceProductsService.formatPrice(variation.aggregatorPrice)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">
                          {serviceProductsService.formatPrice(variation.sellingPrice)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className={cn(
                          'font-medium',
                          profit >= 0 ? 'text-green-600' : 'text-red-600'
                        )}>
                          {serviceProductsService.formatPrice(profit)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={variation.isActive ? 'default' : 'outline'}>
                          {variation.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {variation.commissionType ? (
                          <div className="text-sm">
                            <div>{variation.commissionType}</div>
                            <div className="text-gray-500">
                              {variation.commissionValue}
                              {variation.commissionType === 'PERCENTAGE' ? '%' : ''}
                            </div>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-400">Not set</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowCommissionModal(variation.id)}
                            title="Configure commission"
                          >
                            <DollarSign className="h-4 w-4" />
                          </Button>
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDuplicateVariation(variation)}
                            title="Duplicate"
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleVariation(variation.id, variation.isActive)}
                            title={variation.isActive ? 'Deactivate' : 'Activate'}
                          >
                            {variation.isActive ? (
                              <ToggleRight className="h-4 w-4 text-green-600" />
                            ) : (
                              <ToggleLeft className="h-4 w-4 text-gray-400" />
                            )}
                          </Button>
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingVariation(variation.id)}
                            title="Edit"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteVariation(variation.id)}
                            title="Delete"
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Commission Modal */}
      {showCommissionModal && (
        <CommissionModal
          variationId={showCommissionModal}
          onClose={() => setShowCommissionModal(null)}
          onSuccess={handleCommissionUpdateSuccess}
        />
      )}

      {/* Bulk Price Modal */}
      {showBulkModal && product && (
        <BulkPriceModal
          productId={product.id}
          productName={product.name}
          onClose={() => setShowBulkModal(false)}
          onSuccess={handleBulkUpdateSuccess}
        />
      )}
    </div>
  );
}

export default function VariationsManagementPage() {
  return (
    <Suspense fallback={
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    }>
      <VariationsManagementContent />
    </Suspense>
  );
}