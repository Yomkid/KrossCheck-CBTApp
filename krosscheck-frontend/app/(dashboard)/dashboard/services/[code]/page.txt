// src/app/(dashboard)/services/[code]/page.tsx - CORRECTED VERSION
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  servicesService 
} from '@/lib/services/services.service';
import type { 
  PublicServiceProduct, 
  PublicServiceVariation,
  MarketplaceService,
  ApiServiceProduct
} from '@/lib/types/services';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/system/separator';
import { 
  ArrowLeft, 
  ShoppingCart, 
  CheckCircle,
  Zap, 
  Shield,
  Clock,
  AlertCircle,
  Loader2,
  Info,
  Tag,
  Package,
  Users,
  Wallet,
  CreditCard
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function ServiceDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const code = params.code as string;
  
  const [service, setService] = useState<MarketplaceService | null>(null);
  const [loading, setLoading] = useState(true);
  const [marketplaceServices, setMarketplaceServices] = useState<MarketplaceService[]>([]);

  useEffect(() => {
    fetchServiceDetails();
  }, [code]);

  const fetchServiceDetails = async () => {
    try {
      setLoading(true);
      
      // First, fetch all marketplace services
      const allServices = await servicesService.getMarketplaceServices();
      
      // Transform to MarketplaceService with UI properties
      const transformedServices: MarketplaceService[] = allServices.map(service => ({
        ...service,
        icon: servicesService.getServiceIcon(service.code),
        category: servicesService.getServiceCategory(service.code),
        cheapestPrice: Math.min(...(service.variations?.map(v => v.sellingPrice) || [0])),
        metadata: {
          deliveryTime: 'Instant',
          supportHours: '24/7',
          reliability: '99.9%'
        }
      }));
      
      setMarketplaceServices(transformedServices);
      
      // Find the specific service by code
      const foundService = transformedServices.find(s => s.code === code);
      
      if (!foundService) {
        toast.error('Service not found');
        router.push('/dashboard/services');
        return;
      }

      if (!foundService.isActive) {
        toast.error('This service is currently unavailable');
        router.push('/dashboard/services');
        return;
      }

      // Ensure variations are active and properly formatted
      const activeVariations = (foundService.variations || []).filter(v => v.isActive);
      
      if (activeVariations.length === 0) {
        toast.error('No pricing options available for this service');
        router.push('/dashboard/services');
        return;
      }

      setService(foundService);
      
    } catch (error: any) {
      console.error('Failed to fetch service:', error);
      toast.error(error.message || 'Failed to load service details');
      router.push('/dashboard/services');
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = (variation: PublicServiceVariation) => {
    if (!service) return;
    
    // Navigate to purchase page with service ID and variation code
    router.push(`/dashboard/services/purchase/${service.id}?variation=${variation.variationCode}`);
  };

  const getServiceDescription = () => {
    if (!service) return '';
    
    switch (service.code) {
      case 'JAMB':
        return 'Purchase JAMB UTME/DE PIN with profile verification. Instant delivery after payment.';
      case 'WAEC':
        return 'Purchase WAEC Direct PIN for result checking. Multiple PINs can be purchased at once.';
      case 'NECO':
        return 'Purchase NECO Token for result checking and verification.';
      case 'NABTEB':
        return 'Purchase NABTEB PIN for result checking and verification.';
      case 'AIRTIME':
        return 'Recharge airtime for all Nigerian networks instantly.';
      case 'DATA':
        return 'Purchase data bundles for all Nigerian networks.';
      case 'ELECTRICITY':
        return 'Pay electricity bills for all distribution companies.';
      case 'TV':
        return 'Subscribe to cable TV services.';
      default:
        return service.description || 'Purchase this service instantly with secure payment.';
    }
  };

  const getServiceFeatures = () => {
    if (!service) return [];
    
    const baseFeatures = [
      { icon: Zap, text: 'Instant Delivery', desc: 'PIN delivered immediately' },
      { icon: Shield, text: '100% Secure', desc: 'Bank-level security' },
      { icon: Clock, text: '24/7 Support', desc: 'Available round the clock' },
    ];

    if (service.code === 'JAMB') {
      baseFeatures.unshift(
        { icon: CheckCircle, text: 'Profile Verification', desc: 'JAMB profile required' }
      );
    }

    if (['WAEC', 'NECO', 'NABTEB'].includes(service.code)) {
      baseFeatures.unshift(
        { icon: Package, text: 'Multiple PINs', desc: 'Purchase multiple at once' }
      );
    }

    return baseFeatures;
  };

  const getImportantInfo = () => {
    if (!service) return [];
    
    const info = [
      'All purchases are delivered instantly after successful payment',
      'Contact support if you need assistance',
      'All transactions are 100% secure',
    ];

    if (service.code === 'JAMB') {
      info.unshift('JAMB Profile ID is required for PIN purchase');
      info.unshift('Make sure your Profile ID is correct before purchase');
    }

    if (['WAEC', 'NECO', 'NABTEB'].includes(service.code)) {
      info.unshift('You can purchase multiple PINs in one transaction');
    }

    if (['AIRTIME', 'DATA'].includes(service.code)) {
      info.unshift('Available for all Nigerian networks');
      info.unshift('Recharge instantly to any phone number');
    }

    return info;
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading service details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <AlertCircle className="h-12 w-12 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium mb-2">Service not found</h3>
          <Button onClick={() => router.push('/dashboard/services')}>
            Browse Services
          </Button>
        </div>
      </div>
    );
  }

  const serviceIcon = service.icon;
  const category = service.category;
  const activeVariations = service.variations?.filter(v => v.isActive) || [];
  const features = getServiceFeatures();
  const importantInfo = getImportantInfo();
  const minPrice = Math.min(...activeVariations.map(v => v.sellingPrice));
  const maxPrice = Math.max(...activeVariations.map(v => v.sellingPrice));
  const isSinglePrice = minPrice === maxPrice;

  // Check if service supports multiple quantity
  const supportsMultipleQuantity = ['WAEC', 'NECO', 'NABTEB'].includes(service.code);
  const isJAMB = service.code === 'JAMB';

  return (
    <div className="container mx-auto p-4 md:p-6">
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => router.push('/dashboard/services')}
        className="mb-6 flex items-center gap-2"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Services
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-3xl">{serviceIcon}</span>
                    <div>
                      <CardTitle className="text-2xl">{service.name}</CardTitle>
                      <CardDescription className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs capitalize">
                          {category}
                        </Badge>
                        <span>Code: {service.code}</span>
                        {isJAMB && (
                          <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-800">
                            Profile ID Required
                          </Badge>
                        )}
                        {supportsMultipleQuantity && (
                          <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">
                            Multiple PINs
                          </Badge>
                        )}
                      </CardDescription>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <Badge variant={service.isActive ? 'default' : 'destructive'}>
                    {service.isActive ? 'Available' : 'Unavailable'}
                  </Badge>
                  <p className="text-xs text-gray-500 mt-1">
                    {activeVariations.length} option{activeVariations.length !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-6">
              {/* Description */}
              <div>
                <h3 className="text-lg font-medium mb-2">Description</h3>
                <p className="text-gray-600">{getServiceDescription()}</p>
              </div>

              {/* Service Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
                <div className="text-center">
                  <div className="text-sm text-gray-500 mb-1">Category</div>
                  <div className="font-medium capitalize">{category}</div>
                </div>
                <div className="text-center">
                  <div className="text-sm text-gray-500 mb-1">Price Range</div>
                  <div className="font-medium">
                    {isSinglePrice 
                      ? `₦${minPrice.toLocaleString()}`
                      : `₦${minPrice.toLocaleString()} - ₦${maxPrice.toLocaleString()}`
                    }
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-sm text-gray-500 mb-1">Options</div>
                  <div className="font-medium">{activeVariations.length}</div>
                </div>
                <div className="text-center">
                  <div className="text-sm text-gray-500 mb-1">Delivery</div>
                  <div className="font-medium text-green-600">Instant</div>
                </div>
              </div>

              {/* Available Options */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-medium">Available Options</h3>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">
                      {activeVariations.length} {activeVariations.length === 1 ? 'option' : 'options'}
                    </Badge>
                    {isSinglePrice && (
                      <Badge variant="secondary" className="bg-green-100 text-green-800">
                        Fixed Price
                      </Badge>
                    )}
                  </div>
                </div>
                
                <div className="space-y-4">
                  {activeVariations.map((variation, index) => (
                    <Card 
                      key={variation.id || index} 
                      className="hover:shadow-md transition-shadow overflow-hidden border hover:border-primary/50"
                    >
                      <CardContent className="p-6">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          {/* Left side - Info */}
                          <div className="flex-1">
                            <div className="flex items-start justify-between mb-3">
                              <div>
                                <h4 className="font-medium text-lg mb-1">{variation.name}</h4>
                                <div className="flex items-center gap-2 mb-2">
                                  <Badge variant="outline" className="text-xs">
                                    Code: {variation.variationCode}
                                  </Badge>
                                  {variation.fixedPrice && (
                                    <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">
                                      Fixed Price
                                    </Badge>
                                  )}
                                  {isJAMB && (
                                    <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-800">
                                      Profile Required
                                    </Badge>
                                  )}
                                </div>
                              </div>
                              <div className="text-right md:hidden">
                                <div className="text-2xl font-bold">
                                  ₦{variation.sellingPrice.toLocaleString()}
                                </div>
                                <div className="text-xs text-gray-500">per PIN</div>
                              </div>
                            </div>
                            
                            {/* Features */}
                            <div className="flex flex-wrap gap-3">
                              <div className="flex items-center gap-1 text-sm text-gray-600">
                                <Zap className="h-3 w-3 text-green-500" />
                                <span>Instant Delivery</span>
                              </div>
                              <div className="flex items-center gap-1 text-sm text-gray-600">
                                <Shield className="h-3 w-3 text-blue-500" />
                                <span>100% Secure</span>
                              </div>
                              <div className="flex items-center gap-1 text-sm text-gray-600">
                                <Clock className="h-3 w-3 text-orange-500" />
                                <span>24/7 Support</span>
                              </div>
                              {supportsMultipleQuantity && (
                                <div className="flex items-center gap-1 text-sm text-gray-600">
                                  <Package className="h-3 w-3 text-green-500" />
                                  <span>Multiple PINs</span>
                                </div>
                              )}
                            </div>
                          </div>
                          
                          {/* Right side - Price & Action */}
                          <div className="flex flex-col items-end gap-3">
                            <div className="hidden md:block text-right">
                              <div className="text-2xl font-bold">
                                ₦{variation.sellingPrice.toLocaleString()}
                              </div>
                              <div className="text-xs text-gray-500 mt-1">per PIN</div>
                            </div>
                            
                            <Button 
                              onClick={() => handlePurchase(variation)}
                              className="w-full md:w-auto min-w-[140px]"
                              size="lg"
                            >
                              <ShoppingCart className="h-4 w-4 mr-2" />
                              Purchase Now
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Important Information */}
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-medium text-blue-800 mb-2 flex items-center gap-2">
                  <Info className="h-4 w-4" />
                  Important Information
                </h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  {importantInfo.map((info, index) => (
                    <li key={index}>• {info}</li>
                  ))}
                </ul>
              </div>

              {/* Payment Methods */}
              <div className="p-4 bg-gray-50 rounded-lg border">
                <h4 className="font-medium mb-3">Accepted Payment Methods</h4>
                <div className="flex flex-wrap gap-4">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-blue-100 rounded">
                      <Wallet className="h-4 w-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Wallet Balance</p>
                      <p className="text-xs text-gray-500">For registered users</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-green-100 rounded">
                      <CreditCard className="h-4 w-4 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Card Payment</p>
                      <p className="text-xs text-gray-500">Visa, Mastercard, Verve</p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Service Features */}
          <Card>
            <CardHeader>
              <CardTitle>Service Features</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {features.map((feature, index) => (
                <div key={index} className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <feature.icon className="h-4 w-4 text-gray-600" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">{feature.text}</p>
                    <p className="text-xs text-gray-500">{feature.desc}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Pricing Comparison */}
          {activeVariations.length > 1 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Tag className="h-4 w-4" />
                  Price Comparison
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {activeVariations.map((variation, index) => (
                    <div 
                      key={variation.id || index} 
                      className="flex items-center justify-between p-2 hover:bg-gray-50 rounded cursor-pointer"
                      onClick={() => handlePurchase(variation)}
                    >
                      <div className="flex-1">
                        <p className="font-medium text-sm">{variation.name}</p>
                        <p className="text-xs text-gray-500">{variation.variationCode}</p>
                      </div>
                      <div className="font-bold">
                        ₦{variation.sellingPrice.toLocaleString()}
                      </div>
                    </div>
                  ))}
                  <Separator />
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Price Range</span>
                    <span className="font-medium">
                      ₦{minPrice.toLocaleString()} - ₦{maxPrice.toLocaleString()}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Related Services */}
          {marketplaceServices.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Related Services</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {marketplaceServices
                    .filter(s => s.code !== code && s.category === category)
                    .slice(0, 3)
                    .map((relatedService) => (
                      <div 
                        key={relatedService.id}
                        className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer"
                        onClick={() => router.push(`/dashboard/services/${relatedService.code}`)}
                      >
                        <div className="text-lg">
                          {relatedService.icon}
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-sm">{relatedService.name}</p>
                          <p className="text-xs text-gray-500">
                            ₦{Math.min(...(relatedService.variations?.map(v => v.sellingPrice) || [0])).toLocaleString()}+
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Need Help */}
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <h4 className="font-medium mb-2">Need Help?</h4>
                <p className="text-sm text-gray-600 mb-4">
                  Our support team is available 24/7
                </p>
                <div className="space-y-2">
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={() => router.push('/help/faq')}
                  >
                    View FAQ
                  </Button>
                  <Button 
                    className="w-full"
                    onClick={() => router.push('/support')}
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Contact Support
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}