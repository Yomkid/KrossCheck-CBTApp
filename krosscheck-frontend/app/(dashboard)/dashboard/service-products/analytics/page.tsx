// src/app/(dashboard)/service-products/analytics/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ProductAnalytics } from '../components/ProductAnalytics';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { serviceProductsService } from '@/lib/services/service-products.service';
import { ServiceProduct } from '@/lib/services/service-products.service';
import { BarChart3, ArrowLeft, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AnalyticsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<ServiceProduct[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const data = await serviceProductsService.getAllProducts();
      setProducts(data);
    } catch (error) {
      console.error('Failed to fetch products:', error);
    } finally {
      setLoading(false);
    }
  };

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
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <BarChart3 className="h-6 w-6" />
              Service Analytics
            </h1>
            <p className="text-muted-foreground mt-2">
              Track performance and revenue metrics
            </p>
          </div>
        </div>
        
        <Select value={selectedProductId} onValueChange={setSelectedProductId}>
          <SelectTrigger className="w-[250px]">
            <SelectValue placeholder="Select product" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Products</SelectItem>
            {products.map(product => (
              <SelectItem key={product.id} value={product.id}>
                {product.name} ({product.code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Active Products</p>
                <p className="text-2xl font-bold">
                  {products.filter(p => p.isActive).length}
                </p>
              </div>
              <div className="p-2 bg-blue-100 rounded-full">
                <TrendingUp className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Variations</p>
                <p className="text-2xl font-bold">
                  {products.reduce((sum, p) => sum + (p.variations?.length || 0), 0)}
                </p>
              </div>
              <div className="p-2 bg-green-100 rounded-full">
                <BarChart3 className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Active Aggregators</p>
                <p className="text-2xl font-bold">
                  {new Set(products.map(p => p.activeAggregator)).size}
                </p>
              </div>
              <div className="p-2 bg-purple-100 rounded-full">
                <TrendingUp className="h-5 w-5 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Product Analytics */}
      <Card>
        <CardHeader>
          <CardTitle>
            {selectedProductId === 'all' 
              ? 'Overall Performance' 
              : products.find(p => p.id === selectedProductId)?.name + ' Analytics'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ProductAnalytics 
            productId={selectedProductId === 'all' ? undefined : selectedProductId}
          />
        </CardContent>
      </Card>
    </div>
  );
}