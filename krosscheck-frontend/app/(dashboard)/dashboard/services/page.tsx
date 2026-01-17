// src/app/(dashboard)/services/page.tsx - FIXED with your types
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ServiceCard } from './components/ServiceCard';
import { ServiceFilters } from './components/ServiceFilters';
import { ServiceSearch } from './components/ServiceSearch';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { servicesService } from '@/lib/services/services.service';
import {
  Search,
  Filter,
  Grid3X3,
  List,
  RefreshCw,
  TrendingUp,
  Zap,
  Package,
  Wallet,
  Users,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';

// Import your types
import type { PublicServiceProduct, MarketplaceService } from '@/lib/types/services';

export default function ServicesMarketplacePage() {
  const router = useRouter();
  const [services, setServices] = useState<MarketplaceService[]>([]);
  const [filteredServices, setFilteredServices] = useState<MarketplaceService[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activeTab, setActiveTab] = useState('all');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 100000]);

  // Fetch services with proper transformation
  const fetchServices = async () => {
    try {
      setLoading(true);

      // Get base services from API - use type assertion
      const products = await servicesService.getMarketplaceServices() as PublicServiceProduct[];

      // Transform to MarketplaceService with UI properties
      const marketplaceServices: MarketplaceService[] = products
        .filter(product => product.isActive)
        .map(product => {
          const activeVariations = product.variations || [];

          // Find cheapest variation for filtering
          const cheapestVariation = activeVariations.reduce((min, v) => 
            v.sellingPrice < (min?.sellingPrice || Infinity) ? v : min, 
            activeVariations[0] || null
          );

          // Get service icon and category from utility methods
          const icon = servicesService.getServiceIcon(product.code);
          const category = servicesService.getServiceCategory(product.code);

          // Determine if popular (has more than 2 variations)
          const mostPopular = activeVariations.length > 2;

          // Create MarketplaceService object
          return {
            ...product,
            variations: activeVariations,
            cheapestPrice: cheapestVariation?.sellingPrice || 0,
            mostPopular,
            icon,
            category,
            metadata: {
              deliveryTime: 'Instant',
              supportHours: '24/7',
              reliability: '99.9%',
            }
          } as MarketplaceService;
        })
        .filter(service => service.variations && service.variations.length > 0);

      setServices(marketplaceServices);
      setFilteredServices(marketplaceServices);
    } catch (error: any) {
      console.error('Failed to fetch services:', error);
      toast.error(error.message || 'Failed to load services');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  // Apply filters
  useEffect(() => {
    let filtered = services;

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(service =>
        service.name.toLowerCase().includes(query) ||
        service.code.toLowerCase().includes(query) ||
        service.description?.toLowerCase().includes(query) ||
        service.variations?.some(v =>
          v.name.toLowerCase().includes(query) ||
          v.variationCode.toLowerCase().includes(query)
        )
      );
    }

    // Apply price range filter
    filtered = filtered.filter(service =>
      service.cheapestPrice && service.cheapestPrice >= priceRange[0] &&
      service.cheapestPrice <= priceRange[1]
    );

    // Apply category/tab filter
    if (activeTab !== 'all') {
      switch (activeTab) {
        case 'popular':
          filtered = filtered.filter(service => service.mostPopular);
          break;
        case 'education':
          filtered = filtered.filter(service =>
            ['JAMB', 'WAEC', 'NECO', 'NABTEB', 'WAEC_REGISTRATION'].includes(service.code)
          );
          break;
        case 'telecom':
          filtered = filtered.filter(service =>
            ['AIRTIME', 'DATA'].includes(service.code)
          );
          break;
        case 'utilities':
          filtered = filtered.filter(service =>
            ['ELECTRICITY', 'TV'].includes(service.code)
          );
          break;
        default:
          // Filter by category if it matches
          filtered = filtered.filter(service => service.category === activeTab);
      }
    }

    setFilteredServices(filtered);
  }, [searchQuery, priceRange, activeTab, services]);

  const handleServiceClick = (service: MarketplaceService) => {
    // Navigate to purchase page with first variation
    if (service.variations && service.variations.length > 0) {
      router.push(`/dashboard/services/purchase/${service.id}?variation=${service.variations[0].variationCode}`);
    } else {
      toast.error('No pricing options available for this service');
    }
  };

  const getCategoryStats = () => {
    const categories: Record<string, number> = {};
    services.forEach(service => {
      const category = service.category || 'other';
      categories[category] = (categories[category] || 0) + 1;
    });
    return categories;
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading services...</p>
          </div>
        </div>
      </div>
    );
  }

  const categoryStats = getCategoryStats();
  const totalVariations = services.reduce((sum, s) => sum + (s.variations?.length || 0), 0);
  const minPrice = services.length > 0 ? Math.min(...services.map(s => s.cheapestPrice || 0)) : 0;

  return (
    <div className="container mx-auto p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Zap className="h-6 w-6" />
            Services Marketplace
          </h1>
          <p className="text-muted-foreground mt-2">
            Purchase examination PINs, airtime, data, and utility bills instantly
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-64">
            <ServiceSearch
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search services (JAMB, WAEC, Airtime...)"
            />
          </div>

          <Button
            variant="outline"
            onClick={fetchServices}
            disabled={loading}
            size="sm"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          <Button onClick={() => router.push('/dashboard/services/my-purchases')} size="sm">
            <Package className="h-4 w-4 mr-2" />
            My Purchases
          </Button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="mb-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="all" className="mb-1">
              All Services
              <Badge variant="secondary" className="ml-2 text-xs">
                {services.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="popular" className="mb-1">
              Most Popular
              <Badge variant="secondary" className="ml-2 text-xs">
                {services.filter(s => s.mostPopular).length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="education" className="mb-1">
              Education
              <Badge variant="secondary" className="ml-2 text-xs">
                {services.filter(s => 
                  ['JAMB', 'WAEC', 'NECO', 'NABTEB'].includes(s.code)
                ).length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="telecom" className="mb-1">
              Telecom
              <Badge variant="secondary" className="ml-2 text-xs">
                {services.filter(s => 
                  ['AIRTIME', 'DATA'].includes(s.code)
                ).length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="utilities" className="mb-1">
              Utilities
              <Badge variant="secondary" className="ml-2 text-xs">
                {services.filter(s => 
                  ['ELECTRICITY', 'TV'].includes(s.code)
                ).length}
              </Badge>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Available Services</p>
                <p className="text-2xl font-bold">
                  {services.length}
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
                <p className="text-sm text-gray-500">Pricing Options</p>
                <p className="text-2xl font-bold">
                  {totalVariations}
                </p>
              </div>
              <div className="p-2 bg-green-100 rounded-full">
                <List className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Starting From</p>
                <p className="text-2xl font-bold">
                  ₦{minPrice.toLocaleString()}
                </p>
              </div>
              <div className="p-2 bg-yellow-100 rounded-full">
                <Wallet className="h-5 w-5 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Instant Delivery</p>
                <p className="text-2xl font-bold">
                  {services.filter(s => s.isActive).length}
                </p>
              </div>
              <div className="p-2 bg-purple-100 rounded-full">
                <Zap className="h-5 w-5 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Filters Sidebar */}
        <div className="lg:w-1/4">
          <ServiceFilters
            priceRange={priceRange}
            onPriceRangeChange={setPriceRange}
            maxPrice={Math.max(...services.map(s => s.cheapestPrice || 0), 100000)}
            minPrice={minPrice}
          />
        </div>

        {/* Services Grid/List */}
        <div className="lg:w-3/4">
          {/* View Controls */}
          <div className="flex items-center justify-between mb-6">
            <div className="text-sm text-gray-500">
              Showing {filteredServices.length} of {services.length} services
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('grid')}
                className="flex items-center gap-2"
              >
                <Grid3X3 className="h-4 w-4" />
                Grid
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('list')}
                className="flex items-center gap-2"
              >
                <List className="h-4 w-4" />
                List
              </Button>
            </div>
          </div>

          {/* Services Display */}
          {filteredServices.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-16 text-center">
                <Search className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                <h3 className="text-lg font-medium mb-2">No services found</h3>
                <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                  No services match your search criteria. Try adjusting your filters or search term.
                </p>
                <div className="flex flex-wrap gap-3 justify-center">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearchQuery('');
                      setPriceRange([0, 100000]);
                      setActiveTab('all');
                    }}
                  >
                    Clear All Filters
                  </Button>
                  <Button onClick={fetchServices}>
                    Refresh Services
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredServices.map((service) => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  onClick={() => handleServiceClick(service)}
                  viewMode="grid"
                />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredServices.map((service) => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  onClick={() => handleServiceClick(service)}
                  viewMode="list"
                />
              ))}
            </div>
          )}

          {/* Featured/Popular Services */}
          {services.filter(s => s.mostPopular).length > 0 && (
            <div className="mt-8">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Most Popular Services
                </h3>
                <Badge variant="outline">
                  {services.filter(s => s.mostPopular).length} services
                </Badge>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {services
                  .filter(service => service.mostPopular)
                  .slice(0, 3)
                  .map((service) => (
                    <ServiceCard
                      key={service.id}
                      service={service}
                      onClick={() => handleServiceClick(service)}
                      featured
                    />
                  ))}
              </div>
            </div>
          )}

          {/* Category Breakdown */}
          {Object.keys(categoryStats).length > 0 && (
            <div className="mt-8">
              <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
                <Filter className="h-5 w-5" />
                Browse by Category
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {Object.entries(categoryStats).map(([category, count]) => {
                  const categoryServices = services.filter(s => s.category === category);
                  const categoryIcon = categoryServices[0]?.icon || '🛒';
                  
                  return (
                    <Card
                      key={category}
                      className={`cursor-pointer hover:shadow-md transition-shadow border ${
                        activeTab === category ? 'border-primary' : ''
                      }`}
                      onClick={() => setActiveTab(category)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium capitalize">{category}</p>
                            <p className="text-sm text-gray-500">
                              {count} service{count !== 1 ? 's' : ''}
                            </p>
                          </div>
                          <div className="text-2xl">
                            {categoryIcon}
                          </div>
                        </div>
                        {activeTab === category && (
                          <div className="mt-2 pt-2 border-t">
                            <p className="text-xs text-gray-500">
                              Click to view {category} services
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Need Help Section */}
      <Card className="mt-8 border-primary/20">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-medium mb-2">Need help choosing a service?</h3>
              <p className="text-gray-600">
                Our support team is available 24/7 to help you select the right service
                and answer any questions you may have.
              </p>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => router.push('/help/faq')}
              >
                View FAQ
              </Button>
              <Button onClick={() => router.push('/support')}>
                <Users className="h-4 w-4 mr-2" />
                Contact Support
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}