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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
  MoreVertical,
  Package,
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
      <div className="container mx-auto p-4 md:p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-3/4 md:w-1/4"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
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
    <div className="w-full">
      <div className="container mx-auto p-4 md:p-6 max-w-7xl">
        {/* Header */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push(`/dashboard/service-products/${productId}`)}
              className="shrink-0"
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              <span className="hidden sm:inline">Back</span>
            </Button>
        <div className="flex flex-col gap-4 mb-6">
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight truncate">
                {product.name}
              </h1>
              <p className="text-sm text-muted-foreground mt-1 truncate">
                Manage variations
              </p>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowBulkModal(true)}
              disabled={variations.length === 0}
              className="flex-1 sm:flex-none"
            >
              <RefreshCw className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Bulk Update</span>
              <span className="sm:hidden">Bulk</span>
            </Button>
            
            <Button 
              size="sm"
              onClick={() => setShowAddForm(true)}
              className="flex-1 sm:flex-none"
            >
              <PlusCircle className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Add Variation</span>
              <span className="sm:hidden">Add</span>
            </Button>
          </div>
        </div>

        {/* Add/Edit Form */}
        {(showAddForm || editingVariation) && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg sm:text-xl">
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

        {/* Variations List */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg sm:text-xl">
                Variations ({variations.length})
              </CardTitle>
              <div className="text-xs sm:text-sm text-gray-500">
                {variations.filter(v => v.isActive).length} active
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0 sm:p-6">
            {variations.length === 0 ? (
              <div className="text-center py-12 px-4">
                <DollarSign className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                <h3 className="text-base sm:text-lg font-medium mb-2">No variations yet</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Add pricing variations for this product
                </p>
                <Button onClick={() => setShowAddForm(true)} size="sm">
                  Add First Variation
                </Button>
              </div>
            ) : (
              <>
                {/* Desktop Table View */}
                <div className="hidden lg:block overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="min-w-[200px]">Variation</TableHead>
                        <TableHead className="min-w-[120px]">Code</TableHead>
                        <TableHead className="min-w-[100px]">Cost</TableHead>
                        <TableHead className="min-w-[100px]">Price</TableHead>
                        <TableHead className="min-w-[100px]">Profit</TableHead>
                        <TableHead className="min-w-[80px]">Status</TableHead>
                        <TableHead className="min-w-[120px]">Commission</TableHead>
                        <TableHead className="w-[80px] text-right">Actions</TableHead>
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
                              <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                                {variation.variationCode}
                              </code>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm text-gray-600">
                                {serviceProductsService.formatPrice(variation.aggregatorPrice)}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="font-medium text-sm">
                                {serviceProductsService.formatPrice(variation.sellingPrice)}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className={cn(
                                'font-medium text-sm',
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
                                <div className="text-xs">
                                  <div className="font-medium">{variation.commissionType}</div>
                                  <div className="text-gray-500">
                                    {variation.commissionValue}
                                    {variation.commissionType === 'PERCENTAGE' ? '%' : ''}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-xs text-gray-400">Not set</span>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-48">
                                  <DropdownMenuItem
                                    onClick={() => setShowCommissionModal(variation.id)}
                                  >
                                    <DollarSign className="h-4 w-4 mr-2" />
                                    Commission
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => setEditingVariation(variation.id)}
                                  >
                                    <Edit className="h-4 w-4 mr-2" />
                                    Edit
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => handleDuplicateVariation(variation)}
                                  >
                                    <Copy className="h-4 w-4 mr-2" />
                                    Duplicate
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => handleToggleVariation(variation.id, variation.isActive)}
                                  >
                                    {variation.isActive ? (
                                      <>
                                        <ToggleLeft className="h-4 w-4 mr-2" />
                                        Deactivate
                                      </>
                                    ) : (
                                      <>
                                        <ToggleRight className="h-4 w-4 mr-2" />
                                        Activate
                                      </>
                                    )}
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => handleDeleteVariation(variation.id)}
                                    className="text-red-600 focus:text-red-600"
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>

                {/* Mobile Card View */}
                <div className="lg:hidden space-y-3 p-4">
                  {variations.map((variation) => {
                    const profit = serviceProductsService.calculateProfit(variation);
                    
                    return (
                      <Card key={variation.id} className="overflow-hidden">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1 min-w-0 mr-2">
                              <h3 className="font-medium text-sm truncate">{variation.name}</h3>
                              <code className="text-xs bg-gray-100 px-2 py-0.5 rounded inline-block mt-1">
                                {variation.variationCode}
                              </code>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <Badge 
                                variant={variation.isActive ? 'default' : 'outline'}
                                className="text-xs"
                              >
                                {variation.isActive ? 'Active' : 'Inactive'}
                              </Badge>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-48">
                                  <DropdownMenuItem
                                    onClick={() => setShowCommissionModal(variation.id)}
                                  >
                                    <DollarSign className="h-4 w-4 mr-2" />
                                    Commission
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => setEditingVariation(variation.id)}
                                  >
                                    <Edit className="h-4 w-4 mr-2" />
                                    Edit
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => handleDuplicateVariation(variation)}
                                  >
                                    <Copy className="h-4 w-4 mr-2" />
                                    Duplicate
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => handleToggleVariation(variation.id, variation.isActive)}
                                  >
                                    {variation.isActive ? (
                                      <>
                                        <ToggleLeft className="h-4 w-4 mr-2" />
                                        Deactivate
                                      </>
                                    ) : (
                                      <>
                                        <ToggleRight className="h-4 w-4 mr-2" />
                                        Activate
                                      </>
                                    )}
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => handleDeleteVariation(variation.id)}
                                    className="text-red-600 focus:text-red-600"
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3 text-sm">
                            <div>
                              <p className="text-xs text-gray-500">Cost</p>
                              <p className="font-medium">
                                {serviceProductsService.formatPrice(variation.aggregatorPrice)}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Price</p>
                              <p className="font-medium">
                                {serviceProductsService.formatPrice(variation.sellingPrice)}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Profit</p>
                              <p className={cn(
                                'font-medium',
                                profit >= 0 ? 'text-green-600' : 'text-red-600'
                              )}>
                                {serviceProductsService.formatPrice(profit)}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Commission</p>
                              {variation.commissionType ? (
                                <p className="font-medium text-xs">
                                  {variation.commissionType}: {variation.commissionValue}
                                  {variation.commissionType === 'PERCENTAGE' ? '%' : ''}
                                </p>
                              ) : (
                                <p className="text-xs text-gray-400">Not set</p>
                              )}
                            </div>
                          </div>

                          {variation.fixedPrice && (
                            <Badge variant="secondary" className="mt-3 text-xs">
                              Fixed Price
                            </Badge>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Modals */}
        {showCommissionModal && (
          <CommissionModal
            variationId={showCommissionModal}
            onClose={() => setShowCommissionModal(null)}
            onSuccess={handleCommissionUpdateSuccess}
          />
        )}

        {showBulkModal && product && (
          <BulkPriceModal
            productId={product.id}
            productName={product.name}
            onClose={() => setShowBulkModal(false)}
            onSuccess={handleBulkUpdateSuccess}
          />
        )}
      </div>
    </div>
  );
}

export default function VariationsManagementPage() {
  return (
    <Suspense fallback={
      <div className="container mx-auto p-4 md:p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-3/4 md:w-1/4"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    }>
      <VariationsManagementContent />
    </Suspense>
  );
}