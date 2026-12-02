'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Search, Loader2, Receipt, AlertCircle, FileSearch, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { servicesService } from '@/lib/services/services.service';
import { Navbar } from '@/components/landing/Navbar';

export default function ReceiptLookupPage() {
  const router = useRouter();
  const [reference, setReference] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!reference.trim()) {
      toast.error('Please enter a reference number');
      return;
    }

    setLoading(true);

    try {
      // Try to fetch the receipt
      const receipt = await servicesService.getPublicReceipt(reference.trim());
      
      if (receipt) {
        toast.success('Purchase found! Redirecting...');
        setTimeout(() => {
          router.push(`/services/success/${reference.trim()}`);
        }, 500);
      }
    } catch (error: any) {
      console.error('Search failed:', error);
      
      if (error.response?.status === 404) {
        toast.error('Purchase not found. Please check your reference number.');
      } else {
        toast.error('Failed to find purchase. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <Navbar />
      
      <div className="container mx-auto px-4 py-16 max-w-2xl">
        <Button
          variant="ghost"
          onClick={() => router.push('/jamb')}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Home
        </Button>

        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 mb-4">
            <FileSearch className="h-8 w-8 text-blue-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Find Your Receipt
          </h1>
          <p className="text-gray-600">
            Enter your reference number to view your purchase details and PIN
          </p>
        </div>

        <Card className="border-2 border-blue-100 shadow-xl">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50">
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-blue-600" />
              Receipt Lookup
            </CardTitle>
            <CardDescription>
              Your reference number was sent to your email after purchase
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSearch} className="space-y-6">
              <div>
                <label htmlFor="reference" className="text-sm font-semibold mb-2 block">
                  Reference Number <span className="text-red-500">*</span>
                </label>
                <Input
                  id="reference"
                  type="text"
                  placeholder="Enter your reference number"
                  value={reference}
                  onChange={(e) => setReference(e.target.value.toUpperCase())}
                  className="font-mono h-14 text-base"
                  disabled={loading}
                />
                <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  Example: JAMB-1769345164075-39993800
                </p>
              </div>

              <Button
                type="submit"
                className="w-full h-14 text-base font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                disabled={loading || !reference.trim()}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Searching...
                  </>
                ) : (
                  <>
                    <Search className="mr-2 h-5 w-5" />
                    Find My Receipt
                  </>
                )}
              </Button>
            </form>

            {/* Help Section */}
            <div className="mt-8 pt-6 border-t">
              <h3 className="text-sm font-semibold mb-3">Where to find your reference number:</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 font-bold">•</span>
                  <span>Check the email sent after purchase</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 font-bold">•</span>
                  <span>Look for SMS notification to your phone</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 font-bold">•</span>
                  <span>Check your payment confirmation page</span>
                </li>
              </ul>
            </div>

            {/* Contact Support */}
            <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-sm text-amber-800">
                <strong>Can't find your reference?</strong> Contact our support team for assistance.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => router.push('/support')}
              >
                Contact Support
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Alternative Options */}
        <div className="mt-8 text-center">
          <p className="text-sm text-gray-600 mb-4">Already have an account?</p>
          <div className="flex gap-3 justify-center">
            <Button
              variant="outline"
              onClick={() => {
  const currentPath =
    window.location.pathname + window.location.search

  router.push(
    `/login?redirect=${encodeURIComponent(currentPath)}`
  )
}}
  `/login?redirect=${encodeURIComponent(currentPath)}`
)}
            >
              Login to View Purchases
            </Button>
            <Button
              onClick={() => router.push('/jamb/checkout')}
            >
              Make New Purchase
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}