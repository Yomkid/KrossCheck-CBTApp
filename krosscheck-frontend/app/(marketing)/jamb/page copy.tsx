// src/app/(dashboard)/services/page.tsx - MOBILE-FIRST RESPONSIVE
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
  Loader2,
  BookOpen,
  Smartphone,
  Home,
  X,
  ChevronDown,
  Star
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/system/sheet';

// Import your types
import type { PublicServiceProduct, MarketplaceService } from '@/lib/types/services';

// Category icon mapping
const getCategoryIcon = (category: string) => {
  const icons: Record<string, any> = {
    education: BookOpen,
    telecom: Smartphone,
    utilities: Home,
    other: Package,
  };
  return icons[category] || Package;
};

export default function ServicesMarketplacePage() {
  const router = useRouter();
  const [services, setServices] = useState<MarketplaceService[]>([]);
  const [filteredServices, setFilteredServices] = useState<MarketplaceService[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activeTab, setActiveTab] = useState('all');
  const [showFilters, setShowFilters] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 100000]);

  // Fetch services with proper transformation
  const fetchServices = async () => {
    try {
      setLoading(true);

      const products = await servicesService.getMarketplaceServices() as PublicServiceProduct[];

      // Transform to MarketplaceService with UI properties
      const marketplaceServices: MarketplaceService[] = products
        .filter(product => product.isActive)
        .map(product => {
          const activeVariations = product.variations || [];

          const cheapestVariation = activeVariations.reduce((min, v) => 
            v.sellingPrice < (min?.sellingPrice || Infinity) ? v : min, 
            activeVariations[0] || null
          );

          const icon = product.code;
          const category = servicesService.getServiceCategory(product.code);
          const mostPopular = activeVariations.length > 2;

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

    filtered = filtered.filter(service =>
      service.cheapestPrice && service.cheapestPrice >= priceRange[0] &&
      service.cheapestPrice <= priceRange[1]
    );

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
          filtered = filtered.filter(service => service.category === activeTab);
      }
    }

    setFilteredServices(filtered);
  }, [searchQuery, priceRange, activeTab, services]);

  const handleServiceClick = (service: MarketplaceService) => {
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
      <div className="container mx-auto p-4 sm:p-6">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-sm text-gray-600">Loading services...</p>
          </div>
        </div>
      </div>
    );
  }

  const categoryStats = getCategoryStats();
  const totalVariations = services.reduce((sum, s) => sum + (s.variations?.length || 0), 0);
  const minPrice = services.length > 0 ? Math.min(...services.map(s => s.cheapestPrice || 0)) : 0;

  return (
    <div className="min-h-screen bg-gray-50/50">
      <div className="container mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6 max-w-7xl">
        {/* Mobile Header */}
        <div className="mb-4 sm:mb-6">
          <div className="flex items-start justify-between gap-3 mb-3 sm:mb-4">
            <div className="flex-1 min-w-0">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2">
                <Zap className="h-5 w-5 sm:h-6 sm:w-6 text-primary flex-shrink-0" />
                <span className="truncate">Services</span>
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1 line-clamp-2">
                Purchase exam PINs, airtime, data, and utility bills instantly
              </p>
            </div>
            
            {/* Mobile Action Buttons */}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={fetchServices}
                disabled={loading}
                className="hidden sm:flex"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={fetchServices}
                disabled={loading}
                className="sm:hidden"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>

          {/* Search Bar - Full Width on Mobile */}
          <div className="flex gap-2 mb-3">
            <div className="flex-1">
              <ServiceSearch
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search services..."
              />
            </div>
            
            {/* Mobile Filter Button */}
            <Sheet open={showFilters} onOpenChange={setShowFilters}>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="lg:hidden">
                  <Filter className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[280px] sm:w-[320px]">
                <SheetHeader>
                  <SheetTitle>Filters</SheetTitle>
                  <SheetDescription>
                    Refine your service search
                  </SheetDescription>
                </SheetHeader>
                <div className="mt-6">
                  <ServiceFilters
                    priceRange={priceRange}
                    onPriceRangeChange={setPriceRange}
                    maxPrice={Math.max(...services.map(s => s.cheapestPrice || 0), 100000)}
                    minPrice={minPrice}
                  />
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {/* Quick Actions - Horizontal Scroll on Mobile */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <Button
              onClick={() => router.push('/dashboard/services/my-purchases')}
              size="sm"
              variant="outline"
              className="whitespace-nowrap flex-shrink-0"
            >
              <Package className="h-4 w-4 mr-2" />
              My Purchases
            </Button>
            <Button
              onClick={() => router.push('/help/faq')}
              size="sm"
              variant="outline"
              className="whitespace-nowrap flex-shrink-0"
            >
              View FAQ
            </Button>
            <Button
              onClick={() => router.push('/support')}
              size="sm"
              variant="outline"
              className="whitespace-nowrap flex-shrink-0"
            >
              <Users className="h-4 w-4 mr-2" />
              Support
            </Button>
          </div>
        </div>

        {/* Category Tabs - Horizontal Scroll */}
        <div className="mb-4 sm:mb-6 -mx-3 sm:mx-0">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <div className="overflow-x-auto scrollbar-hide px-3 sm:px-0">
              <TabsList className="inline-flex w-auto min-w-full sm:min-w-0">
                <TabsTrigger value="all" className="text-xs sm:text-sm whitespace-nowrap">
                  All
                  <Badge variant="secondary" className="ml-1.5 text-[10px] sm:text-xs px-1.5">
                    {services.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="popular" className="text-xs sm:text-sm whitespace-nowrap">
                  <Star className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                  Popular
                  <Badge variant="secondary" className="ml-1.5 text-[10px] sm:text-xs px-1.5">
                    {services.filter(s => s.mostPopular).length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="education" className="text-xs sm:text-sm whitespace-nowrap">
                  <BookOpen className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                  Education
                  <Badge variant="secondary" className="ml-1.5 text-[10px] sm:text-xs px-1.5">
                    {services.filter(s => 
                      ['JAMB', 'WAEC', 'NECO', 'NABTEB'].includes(s.code)
                    ).length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="telecom" className="text-xs sm:text-sm whitespace-nowrap">
                  <Smartphone className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                  Telecom
                  <Badge variant="secondary" className="ml-1.5 text-[10px] sm:text-xs px-1.5">
                    {services.filter(s => 
                      ['AIRTIME', 'DATA'].includes(s.code)
                    ).length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="utilities" className="text-xs sm:text-sm whitespace-nowrap">
                  <Home className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                  Utilities
                  <Badge variant="secondary" className="ml-1.5 text-[10px] sm:text-xs px-1.5">
                    {services.filter(s => 
                      ['ELECTRICITY', 'TV'].includes(s.code)
                    ).length}
                  </Badge>
                </TabsTrigger>
              </TabsList>
            </div>
          </Tabs>
        </div>

        {/* Quick Stats - Responsive Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
          <Card className="border-gray-200">
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] sm:text-xs text-gray-500 truncate">Services</p>
                  <p className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">
                    {services.length}
                  </p>
                </div>
                <div className="p-1.5 sm:p-2 bg-blue-100 rounded-lg flex-shrink-0">
                  <Package className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-gray-200">
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] sm:text-xs text-gray-500 truncate">Options</p>
                  <p className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">
                    {totalVariations}
                  </p>
                </div>
                <div className="p-1.5 sm:p-2 bg-green-100 rounded-lg flex-shrink-0">
                  <List className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-gray-200">
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] sm:text-xs text-gray-500 truncate">From</p>
                  <p className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900 truncate">
                    ₦{minPrice.toLocaleString()}
                  </p>
                </div>
                <div className="p-1.5 sm:p-2 bg-yellow-100 rounded-lg flex-shrink-0">
                  <Wallet className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-gray-200">
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] sm:text-xs text-gray-500 truncate">Instant</p>
                  <p className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">
                    {services.filter(s => s.isActive).length}
                  </p>
                </div>
                <div className="p-1.5 sm:p-2 bg-purple-100 rounded-lg flex-shrink-0">
                  <Zap className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="flex flex-col lg:flex-row gap-4 sm:gap-6">
          {/* Desktop Filters Sidebar */}
          <div className="hidden lg:block lg:w-64 xl:w-72 flex-shrink-0">
            <div className="sticky top-4">
              <ServiceFilters
                priceRange={priceRange}
                onPriceRangeChange={setPriceRange}
                maxPrice={Math.max(...services.map(s => s.cheapestPrice || 0), 100000)}
                minPrice={minPrice}
              />
            </div>
          </div>

          {/* Services Grid/List */}
          <div className="flex-1 min-w-0">
            {/* View Controls */}
            <div className="flex items-center justify-between mb-4 sm:mb-6 gap-3">
              <div className="text-xs sm:text-sm text-gray-600 min-w-0 flex-1">
                <span className="hidden sm:inline">Showing </span>
                <span className="font-medium">{filteredServices.length}</span>
                <span className="hidden sm:inline"> of {services.length}</span>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                  className="px-2 sm:px-3"
                >
                  <Grid3X3 className="h-4 w-4" />
                  <span className="ml-2 hidden sm:inline">Grid</span>
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                  className="px-2 sm:px-3"
                >
                  <List className="h-4 w-4" />
                  <span className="ml-2 hidden sm:inline">List</span>
                </Button>
              </div>
            </div>

            {/* Services Display */}
            {filteredServices.length === 0 ? (
              <Card className="border-dashed border-2">
                <CardContent className="py-12 sm:py-16 text-center px-4">
                  <Search className="h-12 w-12 sm:h-16 sm:w-16 mx-auto text-gray-300 mb-4" />
                  <h3 className="text-base sm:text-lg font-medium mb-2">No services found</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                    No services match your criteria. Try adjusting your filters.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSearchQuery('');
                        setPriceRange([0, 100000]);
                        setActiveTab('all');
                      }}
                    >
                      Clear Filters
                    </Button>
                    <Button size="sm" onClick={fetchServices}>
                      Refresh Services
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className={viewMode === 'grid' 
                ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4" 
                : "space-y-3 sm:space-y-4"
              }>
                {filteredServices.map((service) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    onClick={() => handleServiceClick(service)}
                    viewMode={viewMode}
                  />
                ))}
              </div>
            )}

            {/* Popular Services Section */}
            {services.filter(s => s.mostPopular).length > 0 && filteredServices.length > 0 && (
              <div className="mt-6 sm:mt-8">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base sm:text-lg font-semibold flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                    Most Popular
                  </h3>
                  <Badge variant="outline" className="text-xs">
                    {services.filter(s => s.mostPopular).length}
                  </Badge>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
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
              <div className="mt-6 sm:mt-8">
                <h3 className="text-base sm:text-lg font-semibold mb-4 flex items-center gap-2">
                  <Filter className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                  Browse by Category
                </h3>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {Object.entries(categoryStats).map(([category, count]) => {
                    const IconComponent = getCategoryIcon(category);
                    
                    return (
                      <Card
                        key={category}
                        className={`cursor-pointer hover:shadow-md transition-all border-2 ${
                          activeTab === category ? 'border-primary bg-primary/5' : 'border-gray-200'
                        }`}
                        onClick={() => setActiveTab(category)}
                      >
                        <CardContent className="p-3 sm:p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="font-medium capitalize text-sm sm:text-base truncate">
                                {category}
                              </p>
                              <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                                {count} service{count !== 1 ? 's' : ''}
                              </p>
                            </div>
                            <div className={`p-2 rounded-lg flex-shrink-0 ${
                              activeTab === category ? 'bg-primary/10' : 'bg-gray-100'
                            }`}>
                              <IconComponent className={`h-4 w-4 sm:h-5 sm:w-5 ${
                                activeTab === category ? 'text-primary' : 'text-gray-600'
                              }`} />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Help Section */}
        <Card className="mt-6 sm:mt-8 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
          <CardContent className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex-1">
                <h3 className="text-base sm:text-lg font-semibold mb-2 flex items-center gap-2">
                  <Users className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                  Need help?
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                  Our support team is available 24/7 to help you select the right service.
                </p>
              </div>
              <div className="flex gap-2 sm:gap-3 w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push('/help/faq')}
                  className="flex-1 sm:flex-none"
                >
                  FAQ
                </Button>
                <Button 
                  size="sm"
                  onClick={() => router.push('/support')}
                  className="flex-1 sm:flex-none"
                >
                  <Users className="h-4 w-4 mr-2" />
                  Contact
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}