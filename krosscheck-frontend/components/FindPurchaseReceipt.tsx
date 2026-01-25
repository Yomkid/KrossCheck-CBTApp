'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Search, Loader2, Receipt, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { servicesService } from '@/lib/services/services.service';

export function FindPurchaseSearch() {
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
    <Card className="border-2 border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <Receipt className="h-5 w-5 text-blue-600" />
          Find My Purchase
        </CardTitle>
        <CardDescription>
          Enter your reference number to view your receipt and PIN
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSearch} className="space-y-4">
          <div>
            <label htmlFor="reference" className="text-sm font-medium mb-2 block">
              Reference Number
            </label>
            <Input
              id="reference"
              type="text"
              placeholder="e.g., JAMB-1769345164075-39993800"
              value={reference}
              onChange={(e) => setReference(e.target.value.toUpperCase())}
              className="font-mono h-12"
              disabled={loading}
            />
            <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              You can find this in your email or payment confirmation
            </p>
          </div>

          <Button
            type="submit"
            className="w-full h-12 text-base font-semibold bg-gradient-to-r from-blue-600 to-indigo-600"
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

        {/* Example reference for demo */}
        <div className="mt-4 p-3 bg-white/60 rounded-lg border border-blue-200">
          <p className="text-xs text-gray-600 mb-1">Example reference format:</p>
          <code className="text-xs font-mono text-blue-600">JAMB-1769345164075-39993800</code>
        </div>
      </CardContent>
    </Card>
  );
}