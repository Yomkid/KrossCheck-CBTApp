// src/app/(dashboard)/service-products/[id]/page.tsx
'use client';

import { useState, useEffect, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { serviceProductsService } from '@/lib/services/service-products.service';
import { ServiceProduct, ServiceVariation } from '@/lib/services/service-products.service';
import {
  ArrowLeft,
  Edit,
  RefreshCw,
  PlusCircle,
  BarChart3,
  Settings,
  DollarSign,
  Package,
  Clock,
  Tag,
  Info,
  Copy,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { ProductForm } from '../components/ProductForm';
{/* Add this import at the top */ }
import { ProductCommissionModal } from '../components/ProductCommissionModal';
import { AlertTriangle } from 'lucide-react';

function ProductDetailsContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const productId = params.id as string;

  const [product, setProduct] = useState<ServiceProduct | null>(null);
  const [variations, setVariations] = useState<ServiceVariation[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [isEditing, setIsEditing] = useState(false);
  {/* Add this state at the top of the component */ }
  const [showProductCommissionModal, setShowProductCommissionModal] = useState(false);

  useEffect(() => {
    if (searchParams.get('edit') === 'true') {
      setIsEditing(true);
    }
  }, [searchParams]);

  const fetchProductData = async () => {
    try {
      setLoading(true);
      const [productData, allProducts] = await Promise.all([
        serviceProductsService.getProduct(productId),
        serviceProductsService.getAllProducts(),
      ]);

      setProduct(productData);
      // Find this product's variations from all products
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
    fetchProductData();
  }, [productId]);

  const handleToggleProduct = async () => {
    if (!product) return;

    try {
      await serviceProductsService.toggleProduct(product.id, !product.isActive);
      toast.success(`Product ${!product.isActive ? 'activated' : 'deactivated'}`);
      fetchProductData();
    } catch (error) {
      toast.error('Failed to update product status');
    }
  };

  const handleSyncPrices = async () => {
    if (!product) return;

    try {
      await serviceProductsService.syncAggregatorPrices(product.code);
      toast.success('Prices synced successfully');
      fetchProductData();
    } catch (error) {
      toast.error('Failed to sync prices');
    }
  };

  const handleEditComplete = () => {
    setIsEditing(false);
    fetchProductData();
  };

  const getProfitStats = () => {
    if (!variations.length) return { totalProfit: 0, avgProfit: 0 };

    const activeVariations = variations.filter(v => v.isActive);
    const totalProfit = activeVariations.reduce((sum, v) => {
      const profit = serviceProductsService.calculateProfit(v);
      return sum + profit;
    }, 0);

    return {
      totalProfit,
      avgProfit: activeVariations.length > 0 ? totalProfit / activeVariations.length : 0,
    };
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
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <Package className="h-12 w-12 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium mb-2">Product not found</h3>
          <Button onClick={() => router.push('/dashboard/service-products')}>
            Back to Products
          </Button>
        </div>
      </div>
    );
  }

  const statusInfo = serviceProductsService.getProductStatusInfo(product);
  const profitStats = getProfitStats();

  return (
    <div className="container mx-auto p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => router.push('/dashboard/service-products')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">{product.name}</h1>
              <Badge variant={statusInfo.color as any}>
                {statusInfo.label}
              </Badge>
            </div>
            <div className="flex items-center gap-3 mt-2">
              <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                {product.code}
              </code>
              <span className="text-sm text-gray-500">
                • {product.activeAggregator} aggregator
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={handleSyncPrices}
            disabled={!product.isActive}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Sync Prices
          </Button>

          <Button
            variant="outline"
            onClick={() => setIsEditing(true)}
          >
            <Edit className="h-4 w-4 mr-2" />
            Edit
          </Button>

          <Button
            variant={product.isActive ? 'outline' : 'default'}
            onClick={handleToggleProduct}
          >
            {product.isActive ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      </div>

      {isEditing ? (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Edit Product</CardTitle>
            <CardDescription>
              Update product information
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProductForm
              product={product}
              onSuccess={handleEditComplete}
              onCancel={() => setIsEditing(false)}
            />
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Variations</p>
                    <p className="text-2xl font-bold">
                      {variations.filter(v => v.isActive).length}/{variations.length}
                    </p>
                  </div>
                  <div className="p-2 bg-blue-100 rounded-full">
                    <Package className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Avg. Profit</p>
                    <p className="text-2xl font-bold text-green-600">
                      {serviceProductsService.formatPrice(profitStats.avgProfit)}
                    </p>
                  </div>
                  <div className="p-2 bg-green-100 rounded-full">
                    <DollarSign className="h-5 w-5 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Aggregator</p>
                    <p className="text-lg font-medium">
                      {product.activeAggregator}
                    </p>
                  </div>
                  <div className="p-2 bg-purple-100 rounded-full">
                    <Tag className="h-5 w-5 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Last Updated</p>
                    <p className="text-sm font-medium">
                      {new Date(product.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="p-2 bg-gray-100 rounded-full">
                    <Clock className="h-5 w-5 text-gray-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid grid-cols-4 mb-6">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="variations">Variations</TabsTrigger>
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2">
                  <CardHeader>
                    <CardTitle>Product Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="text-sm font-medium text-gray-500 mb-1">Description</h4>
                      <p className="text-gray-700">
                        {product.description || 'No description provided.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <h4 className="text-sm font-medium text-gray-500 mb-1">Default Commission</h4>
                        <p className="text-gray-700">
                          {product.defaultCommissionType
                            ? `${product.defaultCommissionType} (${product.defaultCommissionValue}%)`
                            : 'Not set'}
                        </p>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium text-gray-500 mb-1">Agent Rate</h4>
                        <p className="text-gray-700">
                          {product.defaultAgentCommissionRate
                            ? `${product.defaultAgentCommissionRate}%`
                            : 'Not set'}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Actions Card */}
                <Card>
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <Button
                        variant="outline"
                        className="w-full justify-start"
                        onClick={() => router.push(`/dashboard/service-products/${product.id}/variations`)}
                      >
                        <PlusCircle className="h-4 w-4 mr-2" />
                        Manage Variations
                      </Button>

                      <Button
                        variant="outline"
                        className="w-full justify-start"
                        onClick={() => router.push(`/dashboard/service-products/analytics?product=${product.id}`)}
                      >
                        <BarChart3 className="h-4 w-4 mr-2" />
                        View Analytics
                      </Button>

                      <Button
                        variant="outline"
                        className="w-full justify-start"
                        onClick={() => setActiveTab('settings')}
                      >
                        <Settings className="h-4 w-4 mr-2" />
                        Configure Commissions
                      </Button>

                      <Button
                        variant="outline"
                        className="w-full justify-start"
                        onClick={handleSyncPrices}
                      >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Sync Aggregator Prices
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Variations Tab */}
            <TabsContent value="variations">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Product Variations</CardTitle>
                    <CardDescription>
                      Different pricing options for this product
                    </CardDescription>
                  </div>
                  <Button onClick={() => router.push(`/dashboard/service-products/${product.id}/variations`)}>
                    <PlusCircle className="h-4 w-4 mr-2" />
                    Add Variation
                  </Button>
                </CardHeader>
                <CardContent>
                  {variations.length === 0 ? (
                    <div className="text-center py-8">
                      <Package className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                      <h3 className="text-lg font-medium mb-2">No variations yet</h3>
                      <p className="text-muted-foreground mb-4">
                        Add pricing variations for this product
                      </p>
                      <Button onClick={() => router.push(`/dashboard/service-products/${product.id}/variations`)}>
                        Add First Variation
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {variations.map((variation) => (
                        <div
                          key={variation.id}
                          className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h4 className="font-medium">{variation.name}</h4>
                              <Badge variant={variation.isActive ? 'default' : 'outline'}>
                                {variation.isActive ? 'Active' : 'Inactive'}
                              </Badge>
                              {variation.fixedPrice && (
                                <Badge variant="secondary">Fixed Price</Badge>
                              )}
                            </div>
                            <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                              <div>
                                <span className="text-gray-500">Code: </span>
                                <code>{variation.variationCode}</code>
                              </div>
                              <div>
                                <span className="text-gray-500">Cost: </span>
                                <span>{serviceProductsService.formatPrice(variation.aggregatorPrice)}</span>
                              </div>
                              <div>
                                <span className="text-gray-500">Price: </span>
                                <span className="font-medium">
                                  {serviceProductsService.formatPrice(variation.sellingPrice)}
                                </span>
                              </div>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.push(`/dashboard/service-products/${product.id}/variations?edit=${variation.id}`)}
                          >
                            Edit
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Analytics Tab */}
            <TabsContent value="analytics">
              <Card>
                <CardHeader>
                  <CardTitle>Product Analytics</CardTitle>
                  <CardDescription>
                    Performance metrics for this product
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-12">
                    <BarChart3 className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                    <h3 className="text-lg font-medium mb-2">Analytics Coming Soon</h3>
                    <p className="text-muted-foreground mb-4">
                      Product performance analytics will be available soon
                    </p>
                    <Button onClick={() => router.push('/dashboard/service-products/analytics')}>
                      View All Analytics
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Settings Tab */}
           // Add this to src/app/(dashboard)/service-products/[id]/page.tsx
            // Replace the Settings TabsContent section with this updated version

            {/* Settings Tab - UPDATED VERSION */}
            <TabsContent value="settings">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Commission Settings</CardTitle>
                      <CardDescription>
                        Configure default commissions for this product
                      </CardDescription>
                    </div>
                    <Button onClick={() => setShowProductCommissionModal(true)}>
                      <Settings className="h-4 w-4 mr-2" />
                      Edit Defaults
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <div className="flex items-start gap-3">
                        <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <h4 className="font-medium text-blue-800 mb-1">How Commissions Work</h4>
                          <p className="text-sm text-blue-700">
                            Commissions are calculated based on profit (Selling Price - Aggregator Price).
                            You can set default commissions here which will be applied to new variations,
                            or override them for individual variations.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-sm font-medium">Default Commission</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            <div>
                              <p className="text-sm text-gray-500 mb-1">Type</p>
                              <p className="font-medium">
                                {product.defaultCommissionType || (
                                  <span className="text-gray-400">Not set</span>
                                )}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-500 mb-1">Value</p>
                              <p className="font-medium">
                                {product.defaultCommissionValue
                                  ? product.defaultCommissionType === 'PERCENTAGE'
                                    ? `${product.defaultCommissionValue}%`
                                    : serviceProductsService.formatPrice(product.defaultCommissionValue)
                                  : <span className="text-gray-400">Not set</span>}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader>
                          <CardTitle className="text-sm font-medium">Default Agent Rate</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div>
                            <p className="text-sm text-gray-500 mb-1">Rate</p>
                            <p className="font-medium">
                              {product.defaultAgentCommissionRate
                                ? `${product.defaultAgentCommissionRate}%`
                                : <span className="text-gray-400">Not set</span>}
                            </p>
                            {product.defaultAgentCommissionRate && (
                              <div className="mt-3 text-sm text-gray-600">
                                <div className="flex justify-between py-1">
                                  <span>Agent gets:</span>
                                  <span className="font-medium">{product.defaultAgentCommissionRate}%</span>
                                </div>
                                <div className="flex justify-between py-1">
                                  <span>System gets:</span>
                                  <span className="font-medium">{100 - (product.defaultAgentCommissionRate || 0)}%</span>
                                </div>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Commission Examples */}
                    <div className="space-y-3">
                      <h4 className="font-medium flex items-center gap-2">
                        <Info className="h-4 w-4" />
                        Commission Examples
                      </h4>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {serviceProductsService.getCommissionExamples().map((example, index) => (
                          <div key={index} className="p-4 bg-gray-50 rounded-lg">
                            <h5 className="font-medium mb-2">{example.title}</h5>
                            <p className="text-sm text-gray-600 mb-3">{example.description}</p>

                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-gray-500">Selling Price:</span>
                                <span className="font-medium">
                                  {serviceProductsService.formatPrice(example.sellingPrice)}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">Cost:</span>
                                <span className="font-medium">
                                  {serviceProductsService.formatPrice(example.aggregatorPrice)}
                                </span>
                              </div>
                              <div className="flex justify-between border-t pt-2">
                                <span className="text-gray-500">Profit:</span>
                                <span className="font-medium text-green-600">
                                  {serviceProductsService.formatPrice(example.profit)}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">Commission Type:</span>
                                <span className="font-medium">{example.commissionType}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">Commission Value:</span>
                                <span className="font-medium">
                                  {example.commissionValue}
                                  {example.commissionType === 'PERCENTAGE' ? '%' : ''}
                                </span>
                              </div>
                              <div className="flex justify-between border-t pt-2">
                                <span className="text-gray-500">Total Commission:</span>
                                <span className="font-medium text-blue-600">
                                  {serviceProductsService.formatPrice(example.totalCommission)}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">Agent ({example.agentRate}%):</span>
                                <span className="font-medium">
                                  {serviceProductsService.formatPrice(example.agentCommission)}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">System:</span>
                                <span className="font-medium">
                                  {serviceProductsService.formatPrice(example.systemCommission)}
                                </span>
                              </div>
                              {example.remainingProfit !== undefined && example.remainingProfit > 0 && (
                                <div className="flex justify-between border-t pt-2">
                                  <span className="text-gray-500">Remaining Profit:</span>
                                  <span className="font-medium text-green-600">
                                    {serviceProductsService.formatPrice(example.remainingProfit)}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Apply to Variations */}
                    <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <div className="flex items-start gap-3">
                        <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <h4 className="font-medium text-yellow-800 mb-1">Note</h4>
                          <p className="text-sm text-yellow-700 mb-3">
                            These default settings only apply to <strong>new variations</strong>.
                            Existing variations will keep their current commission settings unless you update them individually.
                          </p>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => router.push(`/dashboard/service-products/${product.id}/variations`)}
                            className="bg-white"
                          >
                            Manage Individual Variations
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>


          </Tabs>
        </>
      )}
      {/* Add this modal before the closing div */}
      {showProductCommissionModal && product && (
        <ProductCommissionModal
          product={product}
          onClose={() => setShowProductCommissionModal(false)}
          onSuccess={() => {
            setShowProductCommissionModal(false);
            fetchProductData();
          }}
        />
      )}
    </div>
  );
}

export default function ProductDetailsPage() {
  return (
    <Suspense fallback={
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    }>
      <ProductDetailsContent />
    </Suspense>
  );
}