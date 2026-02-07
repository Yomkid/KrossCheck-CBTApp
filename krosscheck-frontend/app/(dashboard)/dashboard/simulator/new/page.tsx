// app/dashboard/simulator/new/page.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Loader2, 
  Crown, 
  Search, 
  X, 
  Filter,
  BookOpen,
  Lock,
  CheckCircle2,
  TrendingUp,
  Sparkles
} from 'lucide-react';
import { Sector, SectorType } from '@/types/sector';
import { getAccessibleSectors } from '@/lib/services/sectors';
import { subscriptionService } from '@/lib/services/subscriptions';
import { SectorCard } from '@/components/simulator/SectorCard';

const DEFAULT_SECTOR_IMAGES = {
  [SectorType.PREMIUM]: '/images/sectors/premium-default.jpg',
  [SectorType.ORGANIZATION]: '/images/sectors/org-default.jpg',
  [SectorType.GENERAL]: '/images/sectors/general-default.jpg',
};

type FilterType = 'all' | 'free' | 'premium' | 'subscribed';

export default function SelectSectorPage() {
  const router = useRouter();
  const { toast } = useToast();
  
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [loading, setLoading] = useState(true);
  const [userSubscriptions, setUserSubscriptions] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');

  useEffect(() => {
    loadSectors();
    checkUserSubscriptions();
  }, []);

  const loadSectors = async () => {
    try {
      setLoading(true);
      const sectorsData = await getAccessibleSectors();
      const activeSectors = sectorsData.filter((s: Sector) => s.isActive);
      setSectors(activeSectors);
    } catch (error: any) {
      toast({
        title: "Error loading sectors",
        description: error.response?.data?.message || 'Failed to load sectors',
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const checkUserSubscriptions = async () => {
    try {
      const subscriptions = await subscriptionService.getUserPersonalSubscriptions();
      setUserSubscriptions(subscriptions);
    } catch (error) {
      console.error('Error checking subscriptions:', error);
    }
  };

  const getSectorImageUrl = (sector: Sector) => {
    if (sector.imageUrl) {
      if (sector.imageUrl.startsWith('http')) {
        return sector.imageUrl;
      }
      return `http://localhost:5000${sector.imageUrl.startsWith('/') ? '' : '/'}${sector.imageUrl}`;
    }
    return DEFAULT_SECTOR_IMAGES[sector.type] || DEFAULT_SECTOR_IMAGES[SectorType.GENERAL];
  };

  const isSectorSubscribed = (sector: Sector) => {
    if (!sector.isPremium) return true;
    return userSubscriptions.some(sub => {
      const subSectorId = sub.sectorId || sub.sector?.id;
      const subStatus = sub.status || sub.subscriptionStatus;
      return subSectorId === sector.id && (subStatus === 'ACTIVE' || subStatus === 'active');
    });
  };

  // Live search and filter
  const filteredSectors = useMemo(() => {
    let result = sectors;

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(sector =>
        sector.name.toLowerCase().includes(query) ||
        sector.code.toLowerCase().includes(query) ||
        sector.description?.toLowerCase().includes(query)
      );
    }

    // Apply category filter
    switch (activeFilter) {
      case 'free':
        result = result.filter(s => !s.isPremium);
        break;
      case 'premium':
        result = result.filter(s => s.isPremium);
        break;
      case 'subscribed':
        result = result.filter(s => isSectorSubscribed(s));
        break;
    }

    return result;
  }, [sectors, searchQuery, activeFilter, userSubscriptions]);

  const stats = useMemo(() => {
    const total = sectors.length;
    const premium = sectors.filter(s => s.isPremium).length;
    const subscribed = sectors.filter(s => isSectorSubscribed(s)).length;
    const free = sectors.filter(s => !s.isPremium).length;

    return { total, premium, subscribed, free };
  }, [sectors, userSubscriptions]);

  const handleSectorSelect = (sector: Sector) => {
    if (!sector.isActive) {
      toast({
        title: "Sector Inactive",
        description: "This sector is currently unavailable",
        variant: "destructive"
      });
      return;
    }

    if (sector.isPremium && !isSectorSubscribed(sector)) {
      router.push(`/subscription?returnUrl=/dashboard/simulator/new/${sector.id}&sectorId=${sector.id}`);
      return;
    }
    
    router.push(`/dashboard/simulator/new/${sector.id}`);
  };

  const handleSubscribeAll = () => {
    router.push('/subscription?source=simulator');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto" />
          <p className="text-gray-600 font-medium">Loading sectors...</p>
        </div>
      </div>
    );
  }

  const hasSubscription = stats.subscribed > stats.free;

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section - Minimal with Black Background */}
      <div className="bg-gradient-to-br from-black via-gray-900 to-black border-b">
        <div className="container mx-auto px-4 py-8 md:py-12">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Top Section */}
            <div className="text-center space-y-4">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full border border-white/20">
                <Sparkles className="h-4 w-4 text-blue-400" />
                <span className="text-sm font-medium text-white">
                  Choose Your Path to Success
                </span>
              </div>

              {/* Title */}
              <h1 className="text-3xl md:text-5xl font-bold text-white">
                Select Your Sector
              </h1>
              <p className="text-gray-300 text-base md:text-lg max-w-2xl mx-auto">
                Choose the examination sector you want to master with realistic practice sessions
              </p>
            </div>

            {/* Search Box - Prominent in Hero */}
            <div className="max-w-2xl mx-auto">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  placeholder="Search sectors by name, code, or description..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-12 pr-12 h-14 bg-white border-2 border-white/20 focus:border-blue-500 text-base shadow-2xl"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <X className="h-5 w-5" />
                  </button>
                )}
              </div>
              
              {/* Search hint */}
              {!searchQuery && (
                <p className="text-center text-gray-400 text-sm mt-2">
                  Try searching "JAMB", "WAEC", or any exam sector
                </p>
              )}
            </div>

            {/* Quick Stats */}
            <div className="flex flex-wrap justify-center gap-4 md:gap-6">
              <div className="flex items-center gap-2 text-white">
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div className="text-left">
                  <p className="text-2xl font-bold">{stats.total}</p>
                  <p className="text-xs text-gray-400">Total Sectors</p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-white">
                <div className="w-10 h-10 bg-red-600 rounded-lg flex items-center justify-center">
                  <Crown className="h-5 w-5" />
                </div>
                <div className="text-left">
                  <p className="text-2xl font-bold">{stats.premium}</p>
                  <p className="text-xs text-gray-400">Premium</p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-white">
                <div className="w-10 h-10 bg-green-600 rounded-lg flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div className="text-left">
                  <p className="text-2xl font-bold">{stats.subscribed}</p>
                  <p className="text-xs text-gray-400">Accessible</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 space-y-6">
        {/* Premium Banner */}
        {stats.premium > 0 && !hasSubscription && (
          <Card className="border-2 border-red-200 bg-red-50/50">
            <div className="p-4 md:p-6">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-red-600 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Crown className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 mb-1">Unlock Premium Access</h3>
                    <p className="text-sm text-gray-700">
                      Subscribe to access all {stats.premium} premium sectors and boost your exam preparation
                    </p>
                  </div>
                </div>
                <Button 
                  onClick={handleSubscribeAll}
                  className="bg-red-600 hover:bg-red-700 text-white whitespace-nowrap"
                >
                  <Crown className="h-4 w-4 mr-2" />
                  Subscribe Now
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* Search and Filter Bar */}
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Filter className="h-4 w-4" />
              <span className="font-medium">Filter:</span>
            </div>
            
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'all', label: 'All Sectors', count: stats.total },
                { key: 'free', label: 'Free', count: stats.free },
                { key: 'premium', label: 'Premium', count: stats.premium },
                { key: 'subscribed', label: 'My Access', count: stats.subscribed },
              ].map((filter) => (
                <button
                  key={filter.key}
                  onClick={() => setActiveFilter(filter.key as FilterType)}
                  className={`
                    px-4 py-2 rounded-lg text-sm font-medium transition-all
                    ${activeFilter === filter.key
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }
                  `}
                >
                  {filter.label}
                  <Badge className="ml-2 bg-white/20 text-inherit border-0">
                    {filter.count}
                  </Badge>
                </button>
              ))}
            </div>
          </div>

          {/* Active Search/Filter Indicator */}
          {(searchQuery || activeFilter !== 'all') && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-600">
                Showing {filteredSectors.length} of {sectors.length} sectors
              </span>
              {(searchQuery || activeFilter !== 'all') && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setActiveFilter('all');
                  }}
                  className="text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                >
                  <X className="h-4 w-4" />
                  Clear filters
                </button>
              )}
            </div>
          )}
        </div>

        {/* Sectors Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
          {filteredSectors.map((sector) => (
            <SectorCard
              key={sector.id}
              sector={sector}
              isSubscribed={isSectorSubscribed(sector)}
              imageUrl={getSectorImageUrl(sector)}
              onClick={() => handleSectorSelect(sector)}
            />
          ))}
        </div>

        {/* Empty State */}
        {filteredSectors.length === 0 && (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="h-10 w-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              No sectors found
            </h3>
            <p className="text-gray-600 mb-6">
              {searchQuery 
                ? `No results for "${searchQuery}". Try a different search term.`
                : 'No sectors match your current filter.'
              }
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setSearchQuery('');
                setActiveFilter('all');
              }}
            >
              Clear all filters
            </Button>
          </div>
        )}

        {/* Loading State for Initial Load */}
        {sectors.length === 0 && !loading && (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <BookOpen className="h-10 w-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              No sectors available
            </h3>
            <p className="text-gray-600 mb-6">
              There are no sectors available at the moment.
            </p>
            <Button onClick={loadSectors} variant="outline">
              Retry
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}