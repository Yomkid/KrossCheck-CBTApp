// lib/hooks/useAdminDashboard.ts
import { useState, useEffect } from 'react';
import { adminWalletService, DashboardOverview } from '@/lib/services/admin-wallet.service';

export function useAdminDashboard() {
  const [dashboard, setDashboard] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminWalletService.getDashboard();
      setDashboard(data);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  return { dashboard, loading, error, reload: loadDashboard };
}