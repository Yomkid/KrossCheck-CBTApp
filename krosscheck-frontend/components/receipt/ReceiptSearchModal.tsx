'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Loader2, Receipt } from 'lucide-react';
import { toast } from 'sonner';
import { servicesService } from '@/lib/services/services.service';

export function ReceiptSearchModal({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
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
      const receipt = await servicesService.getPublicReceipt(reference.trim());
      
      if (receipt) {
        toast.success('Purchase found!');
        setOpen(false);
        // router.push(`/services/success/${reference.trim()}`);
        router.push(`/jamb/receipt/${reference.trim()}`);
      }
    } catch (error: any) {
      if (error.response?.status === 404) {
        toast.error('Purchase not found');
      } else {
        toast.error('Search failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5" />
            Find Your Receipt
          </DialogTitle>
          <DialogDescription>
            Enter your reference number to view your purchase
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSearch} className="space-y-4">
          <Input
            placeholder="JAMB-1769345164075-39993800"
            value={reference}
            onChange={(e) => setReference(e.target.value.toUpperCase())}
            className="font-mono"
            disabled={loading}
          />
          
          <Button
            type="submit"
            className="w-full"
            disabled={loading || !reference.trim()}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Searching...
              </>
            ) : (
              <>
                <Search className="mr-2 h-4 w-4" />
                Search
              </>
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}