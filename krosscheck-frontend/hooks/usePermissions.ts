// src/hooks/usePermissions.ts
import { useEffect, useState, useCallback } from 'react';
import { permissionService, Permission } from '@/lib/services/permissions.service';

export function usePermissions(orgId?: string) {
  const [loading, setLoading] = useState(true);
  const [permissions, setPermissions] = useState<{ system: Permission[]; org: Permission[] }>({
    system: [],
    org: [],
  });
  const fetch = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    try {
      const data = await permissionService.list(orgId);
      setPermissions({ system: data.system || [], org: data.org || [] });
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { loading, permissions, refresh: fetch };
}
