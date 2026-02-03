// app/dashboard/simulator/new/page.tsx - Step 1 Page
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Crown } from 'lucide-react';
import Image from 'next/image';
import { Sector, SectorType } from '@/types/sector';
import { getAccessibleSectors } from '@/lib/services/sectors';

// Fix: Use subscriptionService instance instead of individual function
import { subscriptionService } from '@/lib/services/subscriptions';

// Fallback images for sectors
const DEFAULT_SECTOR_IMAGES = {
  [SectorType.PREMIUM]: '/images/sectors/premium-default.jpg',
  [SectorType.ORGANIZATION]: '/images/sectors/org-default.jpg',
  [SectorType.GENERAL]: '/images/sectors/general-default.jpg',
};

export default function SelectSectorPage() {
  const router = useRouter();
  const { toast } = useToast();
  
  // State for sectors
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasSubscription, setHasSubscription] = useState(false);
  const [userSubscriptions, setUserSubscriptions] = useState<any[]>([]);

  // Load initial data
  useEffect(() => {
    loadSectors();
    checkUserSubscriptions();
  }, []);

  const loadSectors = async () => {
    try {
      setLoading(true);
      
      // Get accessible sectors for the user
      const sectorsData = await getAccessibleSectors();
      
      // Filter active sectors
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
      // Fix: Use the subscriptionService instance method
      const subscriptions = await subscriptionService.getUserPersonalSubscriptions();
      setUserSubscriptions(subscriptions);
      
      // User has subscription if any subscription is active
      const hasActiveSubscription = subscriptions.some(
        (sub: any) => sub.status === 'ACTIVE' || sub.status === 'active'
      );
      setHasSubscription(hasActiveSubscription);
      
    } catch (error) {
      console.error('Error checking subscriptions:', error);
    }
  };

  const getSectorImageUrl = (sector: Sector) => {
    // If sector has imageUrl, use it
    if (sector.imageUrl) {
      // Check if it's a full URL or relative path
      if (sector.imageUrl.startsWith('http')) {
        return sector.imageUrl;
      }
      // If it's a relative path, prepend with your API base URL
      return `http://localhost:5000${sector.imageUrl.startsWith('/') ? '' : '/'}${sector.imageUrl}`;
    }
    
    // Fallback based on sector type
    return DEFAULT_SECTOR_IMAGES[sector.type] || DEFAULT_SECTOR_IMAGES[SectorType.GENERAL];
  };

  const isSectorSubscribed = (sector: Sector) => {
    if (!sector.isPremium) return true; // Free sectors are always "subscribed"
    
    // Check if user has a subscription for this sector
    return userSubscriptions.some(sub => {
      const subSectorId = sub.sectorId || sub.sector?.id;
      const subStatus = sub.status || sub.subscriptionStatus;
      return subSectorId === sector.id && (subStatus === 'ACTIVE' || subStatus === 'active');
    });
  };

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
      // Redirect to subscription page with return URL
      router.push(`/subscription?returnUrl=/dashboard/simulator/new/${sector.id}&sectorId=${sector.id}`);
      return;
    }
    
    // Navigate to sector details page
    router.push(`/dashboard/simulator/new/${sector.id}`);
  };

  const handleSubscribeAll = () => {
    router.push('/subscription?source=simulator');
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-12 w-12 animate-spin text-gray-500" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Select Your Sector</h1>
        <p className="text-gray-600 mt-2">Choose the examination sector you want to practice</p>
      </div>

      {/* Subscription Status Banner */}
      {sectors.some(s => s.isPremium) && (
        <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex-1">
              <h3 className="font-semibold text-blue-800">Premium Access</h3>
              <p className="text-blue-700 text-sm">
                {hasSubscription 
                  ? `You have access to ${sectors.filter(s => s.isPremium && isSectorSubscribed(s)).length} premium sectors`
                  : "Subscribe to access all premium sectors"
                }
              </p>
            </div>
            {!hasSubscription && (
              <Button 
                onClick={handleSubscribeAll}
                className="bg-blue-600 hover:bg-blue-700 whitespace-nowrap"
              >
                <Crown className="h-4 w-4 mr-2" />
                Subscribe to All Premium
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Sector Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {sectors.map((sector) => {
          const isSubscribed = isSectorSubscribed(sector);
          const imageUrl = getSectorImageUrl(sector);
          
          return (
            <Card
              key={sector.id}
              className={`overflow-hidden cursor-pointer transition-all duration-300 hover:shadow-lg hover:-translate-y-1 border ${
                sector.isPremium && !isSubscribed
                  ? 'border-yellow-300 hover:border-yellow-400' 
                  : sector.isPremium
                  ? 'border-blue-300 hover:border-blue-400'
                  : 'border-gray-200 hover:border-gray-300'
              } ${!sector.isActive ? 'opacity-60' : ''}`}
              onClick={() => handleSectorSelect(sector)}
            >
              <div className="flex h-48">
                {/* Image Section - Left */}
                <div className="w-2/5 relative">
                  {/* Use img tag instead of Next Image for dynamic localhost URLs */}
                  <div className="relative w-full h-full">
                    <img
                      src={imageUrl}
                      alt={sector.name}
                      className="object-cover w-full h-full"
                      onError={(e) => {
                        // Fallback to default image if error
                        const target = e.target as HTMLImageElement;
                        target.src = DEFAULT_SECTOR_IMAGES[sector.type] || DEFAULT_SECTOR_IMAGES[SectorType.GENERAL];
                      }}
                    />
                  </div>
                  
                  {/* Overlay for premium sectors */}
                  {sector.isPremium && (
                    <div className="absolute top-2 right-2">
                      <Badge className="bg-yellow-500/90 text-white border-0">
                        <Crown className="h-3 w-3 mr-1" />
                        Premium
                      </Badge>
                    </div>
                  )}
                </div>

                {/* Content Section - Right */}
                <div className="w-3/5 p-4 flex flex-col">
                  <div>
                    <CardTitle className="text-lg line-clamp-1">{sector.name}</CardTitle>
                    <CardDescription className="text-sm mt-1 line-clamp-2">
                      {sector.description || `Practice for ${sector.code} exams`}
                    </CardDescription>
                    
                    <div className="mt-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          {sector.code}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {sector.type}
                        </Badge>
                      </div>
                      
                      <div className="text-xs text-gray-500 flex items-center justify-between">
                        <span>
                          {sector.examCount || 0} exams
                        </span>
                        {sector.subscriberCount !== undefined && (
                          <span>
                            {sector.subscriberCount} subscribers
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Status Badge at bottom */}
                  <div className="mt-auto pt-3">
                    {!sector.isActive ? (
                      <Badge variant="outline" className="text-gray-500 border-gray-300">
                        Inactive
                      </Badge>
                    ) : sector.isPremium && !isSubscribed ? (
                      <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">
                        <Crown className="h-3 w-3 mr-1" />
                        Subscribe Required
                      </Badge>
                    ) : sector.isPremium ? (
                      <Badge className="bg-green-100 text-green-800 hover:bg-green-200">
                        ✓ Subscribed
                      </Badge>
                    ) : (
                      <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-200">
                        Free Access
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Empty State */}
      {sectors.length === 0 && !loading && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">No sectors available</div>
          <Button onClick={loadSectors} variant="outline">
            Retry
          </Button>
        </div>
      )}
    </div>
  );
}