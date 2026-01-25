// src/app/(dashboard)/services/success/[reference]/page.tsx - FIXED WITH PUBLIC ENDPOINT
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/system/separator';
import { servicesService } from '@/lib/services/services.service';
import { useAuth } from '@/contexts/AuthContext';
import type { VendedPin } from '@/lib/types/services';
import { 
  CheckCircle, 
  Copy, 
  Download, 
  Share2, 
  User, 
  Mail, 
  Phone, 
  Package,
  ArrowLeft,
  Printer,
  Shield,
  Check,
  AlertCircle,
  Calendar,
  Hash,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { generateReceiptPDF } from '@/lib/utils/pdf-generator';
import { Navbar } from '@/components/landing/Navbar';

interface PinData {
  pin: string;
  serial?: string;
  index: number;
}

interface PurchaseSuccessData {
  success: boolean;
  reference: string;
  service: string;
  serviceName: string;
  variation: string;
  variationName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  amountPaid: number;
  pins: PinData[];
  profileCode?: string;
  customerName?: string;
  phone?: string;
  email?: string;
  createdAt?: string;
  aggregatorReference?: string;
  vendedPinIds?: string[];
  message?: string;
}

export default function PurchaseSuccessPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const reference = params.reference as string;

  const [loading, setLoading] = useState(true);
  const [purchaseData, setPurchaseData] = useState<PurchaseSuccessData | null>(null);
  const [copiedPin, setCopiedPin] = useState<string | null>(null);

  useEffect(() => {
    fetchPurchaseData();
  }, [reference]);

  const fetchPurchaseData = async () => {
    try {
      setLoading(true);
      
      // 1️⃣ Try localStorage first (wallet purchases - instant data)
      const savedData = localStorage.getItem(`purchase_success_${reference}`);
      if (savedData) {
        try {
          const data = JSON.parse(savedData);
          console.log('📦 Loaded from localStorage:', data);
          setPurchaseData(data);
          localStorage.removeItem(`purchase_success_${reference}`);
          return;
        } catch (error) {
          console.error('Failed to parse saved data:', error);
        }
      }

      // 2️⃣ Try PUBLIC endpoint (works for everyone - guests & logged-in users)
      try {
        console.log('📦 Fetching from public endpoint:', reference);
        const publicData = await servicesService.getPublicReceipt(reference);
        console.log('✅ Public endpoint response:', publicData);
        
        // Parse amount (backend returns string)
        const amount = parseFloat(publicData.amount);
        const quantity = publicData.quantity || 1;
        const unitPrice = amount / quantity;

        // ✅ Clean the PIN (remove "Pin : " prefix from VTPASS)
        const cleanPin = publicData.pin 
          ? publicData.pin.replace(/^Pin\s*:\s*/i, '').trim()
          : '';

        const processedData: PurchaseSuccessData = {
          success: true,
          reference: publicData.reference,
          service: publicData.service,
          serviceName: publicData.serviceName,
          variation: publicData.variation,
          variationName: publicData.variationName,
          quantity: quantity,
          unitPrice: unitPrice,
          totalPrice: amount,
          amountPaid: amount,
          pins: cleanPin ? [{
            pin: cleanPin,
            serial: publicData.serialNumber,
            index: 1
          }] : [],
          profileCode: publicData.profileCode,
          customerName: publicData.customerName || 'Valued Customer',
          phone: publicData.phone,
          email: publicData.email,
          createdAt: publicData.createdAt,
          aggregatorReference: publicData.aggregatorReference,
          message: 'Purchase completed successfully'
        };
        
        console.log('✅ Processed data:', processedData);
        setPurchaseData(processedData);
        return;
        
      } catch (publicError: any) {
        console.log('❌ Public endpoint failed:', publicError.message);
        
        // If guest and public failed, show error
        if (!user) {
          throw new Error('Purchase not found. Please check your email for the receipt.');
        }
      }

      // 3️⃣ Fallback: Try authenticated endpoint (logged-in users only)
      if (user) {
        console.log('📦 Trying authenticated endpoint...');
        const pinDetails: VendedPin = await servicesService.getPinByReference(reference);
        console.log('✅ Authenticated endpoint response:', pinDetails);
        
        const amount = typeof pinDetails.amount === 'string' 
          ? parseFloat(pinDetails.amount) 
          : pinDetails.amount;
        
        const quantity = pinDetails.quantity || 1;
        const unitPrice = amount / quantity;

        const data: PurchaseSuccessData = {
          success: true,
          reference: pinDetails.reference,
          service: pinDetails.service,
          serviceName: pinDetails.ServiceProduct?.name || pinDetails.service,
          variation: pinDetails.variation,
          variationName: pinDetails.ServiceVariation?.name || pinDetails.variation,
          quantity: quantity,
          unitPrice: unitPrice,
          totalPrice: amount,
          amountPaid: amount,
          pins: [{
            pin: pinDetails.pin || '',
            serial: pinDetails.serialNumber,
            index: 1
          }],
          profileCode: pinDetails.profileCode,
          customerName: pinDetails.customerName,
          phone: pinDetails.phone,
          email: pinDetails.email,
          createdAt: pinDetails.createdAt,
          message: 'Purchase completed successfully'
        };
        
        console.log('✅ Processed authenticated data:', data);
        setPurchaseData(data);
        return;
      }

    } catch (error: any) {
      console.error('❌ Failed to fetch purchase data:', error);
      toast.error(error.message || 'Failed to load purchase details');
      
      setTimeout(() => {
        router.push(user ? '/dashboard/services/my-purchases' : '/jamb');
      }, 3000);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number): string => {
    if (isNaN(amount)) return '₦0';
    return `₦${amount.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  };

  const formatDate = (dateString?: string): string => {
    if (!dateString) return format(new Date(), 'MMM dd, yyyy HH:mm');
    try {
      return format(new Date(dateString), 'MMM dd, yyyy HH:mm');
    } catch (e) {
      return dateString;
    }
  };

  const copyToClipboard = (text: string, pin?: string) => {
    navigator.clipboard.writeText(text).then(() => {
      if (pin) {
        setCopiedPin(pin);
        setTimeout(() => setCopiedPin(null), 2000);
      }
      toast.success('Copied to clipboard!');
    }).catch(() => {
      toast.error('Failed to copy');
    });
  };

  const downloadReceipt = () => {
    if (!purchaseData) return;
    
    try {
      generateReceiptPDF({
        reference: purchaseData.reference,
        serviceName: purchaseData.serviceName,
        variationName: purchaseData.variationName,
        quantity: purchaseData.quantity,
        unitPrice: purchaseData.unitPrice,
        totalPrice: purchaseData.totalPrice,
        pins: purchaseData.pins,
        customerName: purchaseData.customerName,
        phone: purchaseData.phone,
        email: purchaseData.email,
        profileCode: purchaseData.profileCode,
        createdAt: purchaseData.createdAt,
      });
      
      toast.success('Receipt downloaded!');
    } catch (error) {
      console.error('Failed to generate PDF:', error);
      toast.error('Failed to generate PDF receipt');
    }
  };

  const sharePurchase = () => {
    if (!purchaseData) return;
    
    const shareText = `I just purchased ${purchaseData.quantity} ${purchaseData.serviceName} PIN${purchaseData.quantity > 1 ? 's' : ''} on KrossCheck!`;
    
    if (navigator.share) {
      navigator.share({
        title: 'Purchase Successful',
        text: shareText,
        url: window.location.href,
      }).catch(() => {
        copyToClipboard(shareText);
      });
    } else {
      copyToClipboard(shareText);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-4 md:p-6">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-gray-600">Loading purchase details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!purchaseData) {
    return (
      <div className="container mx-auto p-4 md:p-6">
        <div className="text-center py-12">
          <AlertCircle className="h-16 w-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-xl font-bold mb-2">Purchase Not Found</h3>
          <p className="text-gray-600 mb-6">
            Unable to find purchase details for reference: {reference}
          </p>
          <Button onClick={() => router.push(user ? '/dashboard/services/my-purchases' : '/jamb')}>
            {user ? 'View Purchase History' : 'Back to Home'}
          </Button>
        </div>
      </div>
    );
  }

  const getServiceIcon = (code: string): string => {
    const icons: Record<string, string> = {
      'JAMB': '🎓',
      'WAEC': '📚',
      'NECO': '📖',
      'NABTEB': '📝',
    };
    return icons[code] || '🛒';
  };

  return (
    <div className="container mx-auto p-4 md:p-6 max-w-6xl">
      <Navbar />
      
      {/* Header */}
      <div className="flex flex-col gap-4 mb-6">
        <Button
          variant="ghost"
          onClick={() => router.push(user ? '/dashboard/services/my-purchases' : '/jamb')}
          className="flex items-center gap-2 self-start"
          size="sm"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="hidden sm:inline">{user ? 'Back to Purchases' : 'Back to Home'}</span>
          <span className="sm:hidden">Back</span>
        </Button>
        
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2 mb-2">
              <CheckCircle className="h-6 w-6 md:h-8 md:w-8 text-green-500 flex-shrink-0" />
              <span>Purchase Successful!</span>
            </h1>
            <p className="text-sm md:text-base text-muted-foreground">
              Your {purchaseData.serviceName} PIN{purchaseData.quantity > 1 ? 's have' : ' has'} been generated
            </p>
          </div>
          
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 self-start sm:self-auto">
            <Check className="h-3 w-3 mr-1" />
            COMPLETED
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        {/* Left Column - Main Content */}
        <div className="lg:col-span-2 space-y-4 md:space-y-6">
          {/* Success Message */}
          <Card className="border-green-200 bg-gradient-to-br from-green-50 to-emerald-50">
            <CardContent className="pt-4 md:pt-6">
              <div className="flex items-start gap-3 md:gap-4">
                <div className="p-2 bg-green-100 rounded-full flex-shrink-0">
                  <CheckCircle className="h-5 w-5 md:h-6 md:w-6 text-green-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-base md:text-lg mb-2">
                    Your purchase is complete!
                  </h3>
                  <p className="text-sm md:text-base text-gray-700">
                    {purchaseData.message || `Your ${purchaseData.serviceName} PIN${purchaseData.quantity > 1 ? 's have' : ' has'} been generated successfully.`}
                  </p>
                  {(purchaseData.email || purchaseData.phone) && (
                    <p className="text-xs md:text-sm text-gray-600 mt-2">
                      {purchaseData.email && purchaseData.phone 
                        ? `The PIN${purchaseData.quantity > 1 ? 's have' : ' has'} been sent to ${purchaseData.email} and ${purchaseData.phone}.`
                        : purchaseData.email
                          ? `The PIN${purchaseData.quantity > 1 ? 's have' : ' has'} been sent to ${purchaseData.email}.`
                          : `The PIN${purchaseData.quantity > 1 ? 's have' : ' has'} been sent to ${purchaseData.phone}.`
                      }
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* PINs Display */}
          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
                    <Shield className="h-5 w-5 text-primary" />
                    Your PIN{purchaseData.quantity > 1 ? 's' : ''}
                  </CardTitle>
                  <CardDescription className="text-xs md:text-sm mt-1">
                    {purchaseData.quantity > 1 
                      ? `You have ${purchaseData.quantity} PINs below` 
                      : 'Your PIN is displayed below'}
                  </CardDescription>
                </div>
                <span className="text-2xl">{getServiceIcon(purchaseData.service)}</span>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 md:space-y-4">
              {purchaseData.pins.map((pin, index) => (
                <div key={index} className="p-3 md:p-4 border-2 rounded-lg bg-gradient-to-br from-gray-50 to-blue-50 border-blue-100">
                  {purchaseData.quantity > 1 && (
                    <div className="flex items-center gap-2 mb-3">
                      <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-xs">
                        PIN {index + 1} of {purchaseData.quantity}
                      </Badge>
                    </div>
                  )}
                  
                  <div className="space-y-3">
                    {/* PIN */}
                    <div>
                      <label className="text-xs md:text-sm font-medium text-gray-600 mb-2 block">
                        PIN
                      </label>
                      <div className="flex items-center gap-2">
                        <div className="font-mono text-base md:text-xl font-bold tracking-wider bg-white p-2 md:p-3 rounded border-2 border-primary/20 flex-1 break-all">
                          {pin.pin}
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => copyToClipboard(pin.pin, pin.pin)}
                          className="flex items-center gap-1 md:gap-2 flex-shrink-0"
                        >
                          {copiedPin === pin.pin ? (
                            <>
                              <Check className="h-4 w-4 text-green-500" />
                              <span className="hidden sm:inline text-xs">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-4 w-4" />
                              <span className="hidden sm:inline text-xs">Copy</span>
                            </>
                          )}
                        </Button>
                      </div>
                    </div>

                    {/* Serial Number */}
                    {pin.serial && (
                      <div>
                        <label className="text-xs md:text-sm font-medium text-gray-600 mb-2 block">
                          Serial Number
                        </label>
                        <div className="flex items-center gap-2">
                          <div className="font-mono text-sm md:text-base bg-white p-2 md:p-3 rounded border flex-1 break-all">
                            {pin.serial}
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => copyToClipboard(pin.serial!)}
                            className="flex items-center gap-1 md:gap-2 flex-shrink-0"
                          >
                            <Copy className="h-4 w-4" />
                            <span className="hidden sm:inline text-xs">Copy</span>
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {/* Important Info */}
              <div className="p-3 md:p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <h4 className="font-medium text-amber-800 mb-2 flex items-center gap-2 text-sm md:text-base">
                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                  Important Information
                </h4>
                <ul className="text-xs md:text-sm text-amber-700 space-y-1">
                  <li>• Keep your PIN{purchaseData.quantity > 1 ? 's' : ''} secure and do not share</li>
                  <li>• PIN{purchaseData.quantity > 1 ? 's are' : ' is'} valid for use immediately</li>
                  <li>• Each PIN can only be used once</li>
                  {purchaseData.email && (
                    <li>• Backup sent to {purchaseData.email}</li>
                  )}
                  {purchaseData.profileCode && (
                    <li>• JAMB Profile Code: {purchaseData.profileCode}</li>
                  )}
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <Card>
            <CardContent className="pt-4 md:pt-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 md:gap-3">
                <Button
                  variant="outline"
                  className="flex items-center justify-center gap-2 text-xs md:text-sm"
                  onClick={downloadReceipt}
                >
                  <Download className="h-4 w-4" />
                  Download
                </Button>
                <Button
                  variant="outline"
                  className="flex items-center justify-center gap-2 text-xs md:text-sm"
                  onClick={() => window.print()}
                >
                  <Printer className="h-4 w-4" />
                  Print
                </Button>
                <Button
                  variant="outline"
                  className="flex items-center justify-center gap-2 text-xs md:text-sm"
                  onClick={sharePurchase}
                >
                  <Share2 className="h-4 w-4" />
                  Share
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Summary & Info */}
        <div className="space-y-4 md:space-y-6">
          {/* Order Summary */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base md:text-lg">Order Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 flex items-center gap-1">
                    <Hash className="h-3 w-3" />
                    Reference
                  </span>
                  <span className="font-mono text-xs truncate ml-2">{purchaseData.reference}</span>
                </div>
                
                <Separator />
                
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Service</span>
                  <span className="font-medium text-right truncate ml-2">{purchaseData.serviceName}</span>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Variation</span>
                  <span className="text-right truncate ml-2">{purchaseData.variationName}</span>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 flex items-center gap-1">
                    <Package className="h-3 w-3" />
                    Quantity
                  </span>
                  <span className="font-medium">
                    {purchaseData.quantity} PIN{purchaseData.quantity > 1 ? 's' : ''}
                  </span>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Unit Price</span>
                  <span>{formatCurrency(purchaseData.unitPrice)}</span>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    Date
                  </span>
                  <span className="text-xs">{formatDate(purchaseData.createdAt)}</span>
                </div>
                
                <Separator />
                
                <div className="flex justify-between text-base md:text-lg font-bold">
                  <span>Total Paid</span>
                  <span className="text-primary">{formatCurrency(purchaseData.totalPrice)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Customer Information */}
          <Card className="border-blue-200 bg-blue-50">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm md:text-base flex items-center gap-2">
                <User className="h-4 w-4" />
                Customer Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {purchaseData.customerName && (
                <div className="flex items-center gap-2 p-2 bg-white rounded">
                  <User className="h-4 w-4 text-gray-400 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500">Name</p>
                    <p className="text-sm font-medium truncate">{purchaseData.customerName}</p>
                  </div>
                </div>
              )}
              
              {purchaseData.phone && (
                <div className="flex items-center gap-2 p-2 bg-white rounded">
                  <Phone className="h-4 w-4 text-gray-400 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500">Phone</p>
                    <p className="text-sm font-medium">{purchaseData.phone}</p>
                  </div>
                </div>
              )}
              
              {purchaseData.email && (
                <div className="flex items-center gap-2 p-2 bg-white rounded">
                  <Mail className="h-4 w-4 text-gray-400 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500">Email</p>
                    <p className="text-sm font-medium truncate">{purchaseData.email}</p>
                  </div>
                </div>
              )}
              
              {purchaseData.profileCode && (
                <div className="flex items-center gap-2 p-2 bg-white rounded">
                  <Shield className="h-4 w-4 text-gray-400 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500">JAMB Profile Code</p>
                    <p className="text-sm font-mono font-medium break-all">{purchaseData.profileCode}</p>
                  </div>
                </div>
              )}

              {!purchaseData.customerName && !purchaseData.phone && !purchaseData.email && !purchaseData.profileCode && (
                <div className="text-center py-4">
                  <p className="text-sm text-gray-500">No customer information available</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* What's Next */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm md:text-base">What's Next?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-start gap-2 p-2 bg-green-50 rounded">
                <div className="p-1 bg-green-100 rounded flex-shrink-0">
                  <CheckCircle className="h-3 w-3 text-green-600" />
                </div>
                <span className="text-xs md:text-sm">Use your PIN on the official portal</span>
              </div>
              <div className="flex items-start gap-2 p-2 bg-blue-50 rounded">
                <div className="p-1 bg-blue-100 rounded flex-shrink-0">
                  <Mail className="h-3 w-3 text-blue-600" />
                </div>
                <span className="text-xs md:text-sm">Check your email for backup copy</span>
              </div>
              <div className="flex items-start gap-2 p-2 bg-purple-50 rounded">
                <div className="p-1 bg-purple-100 rounded flex-shrink-0">
                  <Phone className="h-3 w-3 text-purple-600" />
                </div>
                <span className="text-xs md:text-sm">Save the PIN{purchaseData.quantity > 1 ? 's' : ''} securely</span>
              </div>
            </CardContent>
          </Card>

          {/* Need Help */}
          <Card>
            <CardContent className="pt-4 md:pt-6">
              <div className="text-center">
                <h4 className="font-medium mb-2 text-sm md:text-base">Need Help?</h4>
                <p className="text-xs md:text-sm text-gray-600 mb-4">
                  Contact our support team for assistance
                </p>
                <Button
                  variant="outline"
                  className="w-full text-xs md:text-sm"
                  onClick={() => router.push('/support')}
                >
                  Contact Support
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Buy More */}
          <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-blue-50">
            <CardContent className="pt-4 md:pt-6">
              <div className="text-center">
                <Package className="h-8 w-8 mx-auto mb-2 text-primary" />
                <h4 className="font-medium mb-2 text-sm md:text-base">Need More PINs?</h4>
                <p className="text-xs md:text-sm text-gray-600 mb-4">
                  Purchase additional services quickly
                </p>
                <Button
                  className="w-full text-xs md:text-sm"
                  onClick={() => router.push('/jamb/checkout')}
                >
                  <Package className="h-4 w-4 mr-2" />
                  Browse Services
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}