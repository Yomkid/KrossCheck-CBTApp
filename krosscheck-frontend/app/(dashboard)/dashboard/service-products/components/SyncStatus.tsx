// src/components/service-products/SyncStatus.tsx
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { serviceProductsService } from '@/lib/services/service-products.service';
import { ServiceProduct } from '@/lib/services/service-products.service';
import { RefreshCw, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import { toast } from 'sonner';

interface SyncStatusProps {
  product: ServiceProduct;
  onSyncComplete?: () => void;
}

export function SyncStatus({ product, onSyncComplete }: SyncStatusProps) {
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const handleSync = async () => {
    setSyncing(true);
    setSyncStatus('idle');
    
    try {
      const result = await serviceProductsService.syncAggregatorPrices(product.code);
      
      if (result.synced) {
        setSyncStatus('success');
        setLastSync(new Date().toLocaleTimeString());
        toast.success(`Synced ${result.updatedVariations} variations`);
        onSyncComplete?.();
      } else {
        setSyncStatus('error');
        toast.error('Sync completed but no prices were updated');
      }
    } catch (error) {
      console.error('Sync failed:', error);
      setSyncStatus('error');
      toast.error('Failed to sync prices');
    } finally {
      setSyncing(false);
      
      // Reset status after 3 seconds
      setTimeout(() => {
        setSyncStatus('idle');
      }, 3000);
    }
  };

  const getStatusIcon = () => {
    if (syncing) return <RefreshCw className="h-4 w-4 animate-spin" />;
    if (syncStatus === 'success') return <CheckCircle className="h-4 w-4 text-green-500" />;
    if (syncStatus === 'error') return <AlertCircle className="h-4 w-4 text-red-500" />;
    return <Clock className="h-4 w-4 text-gray-400" />;
  };

  const getStatusText = () => {
    if (syncing) return 'Syncing...';
    if (syncStatus === 'success') return 'Synced';
    if (syncStatus === 'error') return 'Sync Failed';
    return 'Ready to sync';
  };

  return (
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-2">
        {getStatusIcon()}
        <span className="text-sm">{getStatusText()}</span>
        {lastSync && (
          <span className="text-xs text-gray-500">
            • Last: {lastSync}
          </span>
        )}
      </div>
      
      <Button
        size="sm"
        variant="outline"
        onClick={handleSync}
        disabled={syncing || !product.isActive}
        className="flex items-center gap-2"
      >
        <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} />
        Sync with {product.activeAggregator}
      </Button>
      
      <Badge variant="outline">
        {product.activeAggregator}
      </Badge>
    </div>
  );
}