// src/app/(dashboard)/services/my-purchases/page.tsx - ENHANCED & RESPONSIVE
'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { servicesService } from '@/lib/services/services.service';
import type { VendedPin } from '@/lib/types/services';
import { 
  Download,
  Filter,
  Search,
  RefreshCw,
  FileText,
  CheckCircle,
  Clock,
  XCircle,
  Receipt,
  Loader2,
  AlertCircle,
  Eye,
  EyeOff,
  Copy,
  Package,
  User,
  Calendar,
  Hash,
  Shield
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/system/separator';

function MyPurchasesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [purchases, setPurchases] = useState<VendedPin[]>([]);
  const [filteredPurchases, setFilteredPurchases] = useState<VendedPin[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [dateRange, setDateRange] = useState<string>('30days');
  const [showPin, setShowPin] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const success = searchParams.get('success');
    const ref = searchParams.get('ref');
    
    if (success === 'true' && ref) {
      toast.success('Purchase completed successfully!');
    }
  }, [searchParams]);

  useEffect(() => {
    fetchPurchases();
  }, []);

  useEffect(() => {
    filterPurchases();
  }, [activeTab, search, dateRange, purchases]);

  const fetchPurchases = async () => {
    try {
      setLoading(true);
      const data = await servicesService.getMyPurchases();
      console.log('📦 Purchases data:', data);
      setPurchases(data);
      setFilteredPurchases(data);
    } catch (error) {
      console.error('Failed to fetch purchases:', error);
      toast.error('Failed to load purchase history');
    } finally {
      setLoading(false);
    }
  };

  const filterPurchases = () => {
    let filtered = purchases;

    if (activeTab !== 'all') {
      filtered = filtered.filter(purchase => purchase.status === activeTab.toUpperCase());
    }

    if (search) {
      const query = search.toLowerCase();
      filtered = filtered.filter(purchase =>
        purchase.reference.toLowerCase().includes(query) ||
        purchase.service.toLowerCase().includes(query) ||
        purchase.variation.toLowerCase().includes(query) ||
        purchase.phone.toLowerCase().includes(query) ||
        purchase.email?.toLowerCase().includes(query) ||
        purchase.customerName?.toLowerCase().includes(query) ||
        purchase.profileCode?.toLowerCase().includes(query)
      );
    }

    if (dateRange !== 'all') {
      const days = parseInt(dateRange);
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      
      filtered = filtered.filter(purchase => 
        new Date(purchase.createdAt) >= cutoffDate
      );
    }

    setFilteredPurchases(filtered);
  };

  const handleExport = () => {
    toast.info('Export feature coming soon...');
  };

  const handleDownloadReceipt = async (reference: string) => {
    try {
      const pin = await servicesService.getPinByReference(reference);
      servicesService.downloadReceipt(pin);
      toast.success('Receipt downloaded successfully');
    } catch (error) {
      console.error('Failed to download receipt:', error);
      toast.error('Failed to download receipt');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'VENDED': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'PAID': return <Clock className="h-4 w-4 text-blue-500" />;
      case 'PENDING': return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'FAILED': return <XCircle className="h-4 w-4 text-red-500" />;
      default: return null;
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'MMM dd, yyyy HH:mm');
    } catch (e) {
      return dateString;
    }
  };

  // ✅ FIX: Proper number formatting
  const formatCurrency = (amount: number | string): string => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(num)) return '₦0';
    return `₦${num.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  };

  // ✅ FIX: Better masking for PINs
  const maskInfo = (value: string, visibleChars: number = 4): string => {
    if (!value) return '';
    if (value.length <= visibleChars * 2) return value;
    
    const start = value.substring(0, visibleChars);
    const end = value.substring(value.length - visibleChars);
    const middleLength = Math.min(value.length - (visibleChars * 2), 20); // Cap the middle
    const middle = '*'.repeat(middleLength);
    
    return `${start}${middle}${end}`;
  };

  const togglePinVisibility = (reference: string) => {
    setShowPin(prev => ({
      ...prev,
      [reference]: !prev[reference]
    }));
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const getServiceIcon = (code: string): string => {
    const icons: Record<string, string> = {
      'JAMB': '🎓',
      'WAEC': '📚',
      'NECO': '📖',
      'NABTEB': '📝',
      'AIRTIME': '📱',
      'DATA': '📶',
      'ELECTRICITY': '💡',
      'TV': '📺',
    };
    return icons[code] || '🛒';
  };

  const getStatusInfo = (status: string) => {
    const info = servicesService.getStatusInfo(status);
    return {
      ...info,
      bgColor: status === 'VENDED' ? 'bg-green-50' : 
               status === 'PAID' ? 'bg-blue-50' : 
               status === 'PENDING' ? 'bg-yellow-50' : 
               'bg-red-50',
      borderColor: status === 'VENDED' ? 'border-green-200' : 
                   status === 'PAID' ? 'border-blue-200' : 
                   status === 'PENDING' ? 'border-yellow-200' : 
                   'border-red-200',
      textColor: status === 'VENDED' ? 'text-green-700' : 
                 status === 'PAID' ? 'text-blue-700' : 
                 status === 'PENDING' ? 'text-yellow-700' : 
                 'text-red-700',
    };
  };

  // ✅ FIX: Calculate total spent properly
  const totalSpent = filteredPurchases
    .filter(p => p.status === 'VENDED')
    .reduce((sum, p) => {
      const amount = typeof p.amount === 'string' ? parseFloat(p.amount) : p.amount;
      return sum + (isNaN(amount) ? 0 : amount);
    }, 0);

  if (loading && purchases.length === 0) {
    return (
      <div className="container mx-auto p-4 md:p-6">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-gray-600">Loading purchase history...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-6 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">My Purchases</h1>
          <p className="text-muted-foreground mt-1 text-sm md:text-base">
            View and manage your service purchase history
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            className="flex-1 sm:flex-none"
          >
            <Download className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">Export</span>
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={fetchPurchases}
            disabled={loading}
            className="flex-1 sm:flex-none"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          
          <Button 
            size="sm"
            onClick={() => router.push('/dashboard/services')}
            className="flex-1 sm:flex-none"
          >
            <Package className="h-4 w-4 mr-2" />
            Buy More
          </Button>
        </div>
      </div>

      {/* Tabs - Mobile Optimized */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
        <TabsList className="grid grid-cols-5 w-full">
          <TabsTrigger value="all" className="text-xs sm:text-sm">
            <span className="hidden sm:inline">All</span>
            <span className="sm:hidden">All</span>
          </TabsTrigger>
          <TabsTrigger value="PENDING" className="text-xs sm:text-sm">
            <Clock className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-1" />
            <span className="hidden sm:inline">Pending</span>
          </TabsTrigger>
          <TabsTrigger value="PAID" className="text-xs sm:text-sm">
            <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-1" />
            <span className="hidden sm:inline">Paid</span>
          </TabsTrigger>
          <TabsTrigger value="VENDED" className="text-xs sm:text-sm">
            <Shield className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-1" />
            <span className="hidden sm:inline">Delivered</span>
          </TabsTrigger>
          <TabsTrigger value="FAILED" className="text-xs sm:text-sm">
            <XCircle className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-1" />
            <span className="hidden sm:inline">Failed</span>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Filters - Mobile Optimized */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-col gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search purchases..."
                className="pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {/* Date & Service Filters */}
            <div className="flex gap-3">
              <Select value={dateRange} onValueChange={setDateRange}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Date Range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7days">Last 7 days</SelectItem>
                  <SelectItem value="30days">Last 30 days</SelectItem>
                  <SelectItem value="90days">Last 90 days</SelectItem>
                  <SelectItem value="all">All time</SelectItem>
                </SelectContent>
              </Select>

              <Select>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="All Services" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Services</SelectItem>
                  <SelectItem value="JAMB">JAMB</SelectItem>
                  <SelectItem value="WAEC">WAEC</SelectItem>
                  <SelectItem value="NECO">NECO</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Purchase List */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <CardTitle className="text-lg md:text-xl">
              Purchase History ({filteredPurchases.length})
            </CardTitle>
            <div className="text-sm text-gray-600">
              <span className="font-medium">Total Spent:</span>{' '}
              <span className="font-bold text-primary">{formatCurrency(totalSpent)}</span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : filteredPurchases.length === 0 ? (
            <div className="text-center py-12">
              <AlertCircle className="h-12 w-12 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium mb-2">No purchases found</h3>
              <p className="text-gray-600 mb-4 text-sm">
                {search ? 'Try a different search term' : 'You haven\'t made any purchases yet'}
              </p>
              {search ? (
                <Button variant="outline" onClick={() => setSearch('')} size="sm">
                  Clear Search
                </Button>
              ) : (
                <Button onClick={() => router.push('/dashboard/services')} size="sm">
                  <Package className="h-4 w-4 mr-2" />
                  Browse Services
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredPurchases.map((purchase) => {
                const statusInfo = getStatusInfo(purchase.status);
                const isPinVisible = showPin[purchase.reference];
                // ✅ FIX: Parse amount properly
                const amount = typeof purchase.amount === 'string' ? parseFloat(purchase.amount) : purchase.amount;
                
                return (
                  <Card key={purchase.id} className="overflow-hidden">
                    <CardContent className="p-4 md:p-6">
                      {/* Header - Mobile Optimized */}
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <span className="text-2xl flex-shrink-0">
                            {getServiceIcon(purchase.service)}
                          </span>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-base md:text-lg truncate">
                              {purchase.ServiceProduct?.name || purchase.service}
                            </h3>
                            <p className="text-xs md:text-sm text-gray-500 truncate">
                              {purchase.ServiceVariation?.name || purchase.variation}
                            </p>
                          </div>
                        </div>
                        
                        <Badge 
                          variant="outline"
                          className={cn(
                            statusInfo.bgColor,
                            statusInfo.borderColor,
                            statusInfo.textColor,
                            "capitalize flex-shrink-0 text-xs"
                          )}
                        >
                          {statusInfo.label}
                        </Badge>
                      </div>

                      {/* Info Grid - Responsive */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                        <div>
                          <p className="text-xs text-gray-500 flex items-center gap-1 mb-1">
                            <Hash className="h-3 w-3" />
                            Reference
                          </p>
                          <p className="font-mono text-xs md:text-sm font-medium truncate">
                            {purchase.reference}
                          </p>
                        </div>
                        
                        {/* ✅ FIX: Show customer name properly */}
                        <div>
                          <p className="text-xs text-gray-500 flex items-center gap-1 mb-1">
                            <User className="h-3 w-3" />
                            Customer
                          </p>
                          <p className="text-xs md:text-sm font-medium truncate">
                            {purchase.customerName || purchase.phone || 'N/A'}
                          </p>
                        </div>
                        
                        {/* ✅ FIX: Show quantity properly */}
                        <div>
                          <p className="text-xs text-gray-500 flex items-center gap-1 mb-1">
                            <Package className="h-3 w-3" />
                            Quantity
                          </p>
                          <p className="text-xs md:text-sm font-medium">
                            {purchase.quantity || 1} PIN{(purchase.quantity || 1) > 1 ? 's' : ''}
                          </p>
                        </div>
                        
                        <div>
                          <p className="text-xs text-gray-500 flex items-center gap-1 mb-1">
                            <Calendar className="h-3 w-3" />
                            Date
                          </p>
                          <p className="text-xs md:text-sm font-medium">
                            {formatDate(purchase.createdAt)}
                          </p>
                        </div>
                      </div>

                      <Separator className="my-4" />

                      {/* PIN Display - Only if vended */}
                      {purchase.status === 'VENDED' && purchase.pin && (
                        <div className="mb-4 p-3 md:p-4 bg-gradient-to-br from-green-50 to-blue-50 rounded-lg border border-green-200">
                          <div className="flex items-center justify-between mb-3">
                            <p className="text-sm font-medium text-green-800 flex items-center gap-2">
                              <Shield className="h-4 w-4" />
                              PIN Details
                            </p>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => togglePinVisibility(purchase.reference)}
                              className="h-7"
                            >
                              {isPinVisible ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                          
                          <div className="space-y-2">
                            <div className="flex items-center justify-between p-2 bg-white rounded">
                              <div className="flex-1 min-w-0">
                                <p className="text-xs text-gray-600 mb-1">PIN</p>
                                <p className="font-mono text-sm md:text-base font-bold break-all">
                                  {isPinVisible ? purchase.pin : maskInfo(purchase.pin, 4)}
                                </p>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => copyToClipboard(purchase.pin || '', 'PIN')}
                                className="ml-2 flex-shrink-0"
                              >
                                <Copy className="h-4 w-4" />
                              </Button>
                            </div>
                            
                            {purchase.serialNumber && (
                              <div className="flex items-center justify-between p-2 bg-white rounded">
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs text-gray-600 mb-1">Serial Number</p>
                                  <p className="font-mono text-sm font-medium break-all">
                                    {purchase.serialNumber}
                                  </p>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => copyToClipboard(purchase.serialNumber || '', 'Serial Number')}
                                  className="ml-2 flex-shrink-0"
                                >
                                  <Copy className="h-4 w-4" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Profile Code - If JAMB */}
                      {purchase.profileCode && (
                        <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                          <p className="text-xs text-blue-600 mb-1">JAMB Profile Code</p>
                          <p className="font-mono text-sm font-medium">{purchase.profileCode}</p>
                        </div>
                      )}

                      {/* Bottom Section - Amount & Actions */}
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-4 border-t">
                        <div>
                          {/* ✅ FIX: Format amount properly */}
                          <p className="text-2xl md:text-3xl font-bold text-primary">
                            {formatCurrency(amount)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {purchase.quantity || 1} PIN{(purchase.quantity || 1) > 1 ? 's' : ''}
                          </p>
                        </div>
                        
                        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => router.push(`/dashboard/services/receipt/${purchase.reference}`)}
                            className="flex-1 sm:flex-none"
                          >
                            <Receipt className="h-4 w-4 mr-1" />
                            <span className="text-xs">Receipt</span>
                          </Button>
                          
                          {purchase.status === 'VENDED' && purchase.pin && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => copyToClipboard(purchase.pin || '', 'PIN')}
                              className="flex-1 sm:flex-none"
                            >
                              <Copy className="h-4 w-4 mr-1" />
                              <span className="text-xs">Copy PIN</span>
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Statistics - Mobile Optimized */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mt-6">
        <Card>
          <CardContent className="pt-4 md:pt-6 p-4">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-500 mb-1">Total</p>
                <p className="text-xl md:text-2xl font-bold truncate">
                  {purchases.length}
                </p>
              </div>
              <div className="p-2 bg-blue-100 rounded-full flex-shrink-0">
                <FileText className="h-4 w-4 md:h-5 md:w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 md:pt-6 p-4">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-500 mb-1">Successful</p>
                <p className="text-xl md:text-2xl font-bold text-green-600 truncate">
                  {purchases.filter(p => p.status === 'VENDED').length}
                </p>
              </div>
              <div className="p-2 bg-green-100 rounded-full flex-shrink-0">
                <CheckCircle className="h-4 w-4 md:h-5 md:w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 md:pt-6 p-4">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-500 mb-1">Total Spent</p>
                <p className="text-base md:text-xl font-bold truncate">
                  {formatCurrency(totalSpent)}
                </p>
              </div>
              <div className="p-2 bg-purple-100 rounded-full flex-shrink-0">
                <Receipt className="h-4 w-4 md:h-5 md:w-5 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 md:pt-6 p-4">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-500 mb-1">Failed</p>
                <p className="text-xl md:text-2xl font-bold text-red-600 truncate">
                  {purchases.filter(p => p.status === 'FAILED').length}
                </p>
              </div>
              <div className="p-2 bg-red-100 rounded-full flex-shrink-0">
                <XCircle className="h-4 w-4 md:h-5 md:w-5 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function MyPurchasesPage() {
  return (
    <Suspense fallback={
      <div className="container mx-auto p-4 md:p-6">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-gray-600">Loading purchase history...</p>
          </div>
        </div>
      </div>
    }>
      <MyPurchasesContent />
    </Suspense>
  );
}